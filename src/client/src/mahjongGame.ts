// 日麻館 game flow (2026-12-15): tonpuu-sen （東風戰） state
// machine for the four band members. Seat 0 is always the human;
// since 2026-12-15 The player picks which member to play, so seats map
// to characters through state.characters (seat -> character index
// into PLAYER_NAMES, rotated so everyone's relative seat order is
// preserved: 喜多 -> 虹夏 -> 涼 -> 一里 around the table). Rules
// only ever see seat indices. Pure state transitions; the UI
// drives AI steps with timers. No room currency involved.
//
// Rules notes: atamahane (only the nearest ron wins), abortive
// draws implemented （九種九牌/四風連打/四家立直/四槓散了）,
// nagashi mangan, exhaustive-draw noten payments, honba/kyotaku,
// tobi (score < 0 ends), East-4 dealer repeat capped at 4 honba
// so a match always terminates, final settlement with oka +
// uma +20/+10/-10/-20, leftover kyotaku to first place.

import {
  countsOf,
  doraFromIndicator,
  evaluateWin,
  isMenzen,
  isSimple,
  isTenpai,
  isTerminalOrHonor,
  shanten,
  tileName,
  ukeire,
  waitTiles,
  type Meld,
  type WinContext,
  type WinResult,
} from "./mahjongEngine";

export const PLAYER_NAMES = ["喜多郁代", "伊地知虹夏", "山田涼", "後藤一里"];
export const PLAYER_SHORT = ["喜多", "虹夏", "涼", "一里"];

export interface RiverTile {
  tile: number;
  tsumogiri: boolean;
  riichi: boolean;
  called: boolean;
}

export interface PlayerState {
  hand: number[];
  melds: Meld[];
  river: RiverTile[];
  score: number;
  riichi: boolean;
  doubleRiichi: boolean;
  ippatsu: boolean;
  tempFuriten: boolean;
  riichiFuriten: boolean;
  discardCount: number;
  drawCount: number;
}

export type CallOption =
  | { type: "ron" }
  | { type: "pon" }
  | { type: "minkan" }
  | { type: "chi"; tiles: [number, number] };

export interface PendingCall {
  kind: "discard" | "kakan";
  from: number;
  tile: number;
  options: CallOption[];
  aiRon: number | null;
  aiPon: { player: number; kan: boolean } | null;
  aiChi: boolean;
}

export interface HandResult {
  type: "ron" | "tsumo" | "draw" | "abortive" | "nagashi";
  winner: number | null;
  discarder: number | null;
  winTile: number | null;
  win: WinResult | null;
  winningHand: { concealed: number[]; melds: Meld[] } | null;
  deltas: number[];
  tenpai: boolean[] | null;
  reason: string;
  nextDealer: number;
  nextHonba: number;
  kyotakuNext: number;
  matchOver: boolean;
}

export interface FinalEntry {
  player: number;
  score: number;
  points: number;
}

export type Phase = "discard" | "call" | "handEnd" | "matchEnd";

export interface GameState {
  players: PlayerState[];
  // Seat -> character index into PLAYER_NAMES. Seat 0 (human) is
  // the member the player chose; the rest follow in band order.
  characters: number[];
  dealer: number;
  round: number; // 1..4 (East 1..4)
  honba: number;
  kyotaku: number;
  wall: number[];
  deadWall: number[];
  rinshanDrawn: number;
  doraIndicators: number[];
  uraIndicators: number[];
  turn: number;
  phase: Phase;
  drawnTile: number | null;
  rinshanDraw: boolean;
  pending: PendingCall | null;
  result: HandResult | null;
  final: FinalEntry[] | null;
  message: string;
  callsMade: boolean;
  suufonPossible: boolean;
  firstDiscards: number[];
  kuikaeProhibited: number[];
  kanDoraPending: boolean;
  seedState: number;
}

function nextRandom(state: GameState): number {
  // mulberry32
  state.seedState = (state.seedState + 0x6d2b79f5) | 0;
  let t = state.seedState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function freshPlayer(score: number): PlayerState {
  return {
    hand: [],
    melds: [],
    river: [],
    score,
    riichi: false,
    doubleRiichi: false,
    ippatsu: false,
    tempFuriten: false,
    riichiFuriten: false,
    discardCount: 0,
    drawCount: 0,
  };
}

export function seatWindOf(state: GameState, player: number): number {
  return 27 + ((player - state.dealer + 4) % 4);
}

/** Character index (into PLAYER_NAMES) sitting at a seat. */
export function characterOf(state: GameState, seat: number): number {
  return state.characters[seat] ?? seat;
}

/** Short display name of the character at a seat. */
export function shortNameOf(state: GameState, seat: number): string {
  return PLAYER_SHORT[characterOf(state, seat)] ?? "";
}

export function totalKans(state: GameState): number {
  return state.players.reduce(
    (sum, p) => sum + p.melds.filter((m) => m.tiles.length === 4).length,
    0,
  );
}

function startHand(state: GameState): void {
  const scores = state.players.map((p) => p.score);
  state.players = scores.map(freshPlayer);
  const tiles: number[] = [];
  for (let t = 0; t < 34; t++) for (let i = 0; i < 4; i++) tiles.push(t);
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(nextRandom(state) * (i + 1));
    const tmp = tiles[i] ?? 0;
    tiles[i] = tiles[j] ?? 0;
    tiles[j] = tmp;
  }
  state.deadWall = tiles.slice(122);
  state.wall = tiles.slice(0, 122);
  state.rinshanDrawn = 0;
  state.doraIndicators = [state.deadWall[4] ?? 0];
  state.uraIndicators = [state.deadWall[5] ?? 0];
  for (let p = 0; p < 4; p++) {
    const player = state.players[p];
    if (!player) continue;
    for (let i = 0; i < 13; i++) player.hand.push(state.wall.pop() ?? 0);
    player.hand.sort((a, b) => a - b);
  }
  state.pending = null;
  state.result = null;
  state.callsMade = false;
  state.suufonPossible = true;
  state.firstDiscards = [];
  state.kuikaeProhibited = [];
  state.kanDoraPending = false;
  state.phase = "discard";
  state.turn = state.dealer;
  state.message = `東${state.round}局`;
  drawTile(state, state.dealer, false);
}

export function startMatch(seed?: number, humanCharacter = 0): GameState {
  const human = ((humanCharacter % 4) + 4) % 4;
  const state: GameState = {
    players: [25000, 25000, 25000, 25000].map(freshPlayer),
    characters: [0, 1, 2, 3].map((seat) => (human + seat) % 4),
    dealer: 0,
    round: 1,
    honba: 0,
    kyotaku: 0,
    wall: [],
    deadWall: [],
    rinshanDrawn: 0,
    doraIndicators: [],
    uraIndicators: [],
    turn: 0,
    phase: "discard",
    drawnTile: null,
    rinshanDraw: false,
    pending: null,
    result: null,
    final: null,
    message: "",
    callsMade: false,
    suufonPossible: true,
    firstDiscards: [],
    kuikaeProhibited: [],
    kanDoraPending: false,
    seedState: seed ?? Math.floor(Math.random() * 2 ** 31),
  };
  startHand(state);
  return state;
}

function drawTile(state: GameState, player: number, rinshan: boolean): void {
  const p = state.players[player];
  if (!p) return;
  p.tempFuriten = false;
  p.drawCount++;
  if (rinshan) {
    state.drawnTile = state.deadWall[state.rinshanDrawn] ?? 0;
    state.rinshanDrawn++;
    state.wall.pop(); // one live tile moves to the dead wall
  } else {
    state.drawnTile = state.wall.pop() ?? 0;
  }
  state.rinshanDraw = rinshan;
  state.turn = player;
  state.phase = "discard";
  state.kuikaeProhibited = [];
}

function concealedCounts(state: GameState, player: number, extra?: number): number[] {
  const p = state.players[player];
  const tiles = p ? [...p.hand] : [];
  if (extra !== undefined) tiles.push(extra);
  return countsOf(tiles);
}

function winContext(
  state: GameState,
  player: number,
  opts: { tsumo: boolean; chankan?: boolean; houtei?: boolean },
): WinContext {
  const p = state.players[player];
  const isDealer = player === state.dealer;
  return {
    seatWind: seatWindOf(state, player),
    roundWind: 27,
    riichi: p?.riichi ?? false,
    doubleRiichi: p?.doubleRiichi ?? false,
    ippatsu: p?.ippatsu ?? false,
    tsumo: opts.tsumo,
    rinshan: opts.tsumo && state.rinshanDraw,
    chankan: opts.chankan ?? false,
    haitei: opts.tsumo && !state.rinshanDraw && state.wall.length === 0,
    houtei: opts.houtei ?? false,
    tenhou:
      opts.tsumo && isDealer && (p?.drawCount ?? 0) === 1 && !state.callsMade,
    chiihou:
      opts.tsumo && !isDealer && (p?.drawCount ?? 0) === 1 && !state.callsMade,
    doraIndicators: state.doraIndicators,
    uraIndicators: state.uraIndicators,
  };
}

/** Furiten by own river (waits include a tile in own discards). */
export function discardFuriten(state: GameState, player: number): boolean {
  const p = state.players[player];
  if (!p) return false;
  const waits = waitTiles(countsOf(p.hand), p.melds.length);
  if (waits.length === 0) return false;
  const riverKinds = new Set(p.river.map((r) => r.tile));
  return waits.some((w) => riverKinds.has(w));
}

export function isFuriten(state: GameState, player: number): boolean {
  const p = state.players[player];
  if (!p) return false;
  return p.tempFuriten || p.riichiFuriten || discardFuriten(state, player);
}

function ronEvaluation(
  state: GameState,
  player: number,
  tile: number,
  opts: { chankan?: boolean; houtei?: boolean },
): WinResult | null {
  if (isFuriten(state, player)) return null;
  const p = state.players[player];
  if (!p) return null;
  return evaluateWin(
    concealedCounts(state, player, tile),
    p.melds,
    tile,
    winContext(state, player, { tsumo: false, ...opts }),
  );
}

function visibleCounts(state: GameState, forPlayer: number): number[] {
  const counts = new Array<number>(34).fill(0);
  const add = (t: number) => {
    counts[t] = (counts[t] ?? 0) + 1;
  };
  state.players.forEach((p, idx) => {
    for (const r of p.river) add(r.tile);
    for (const m of p.melds) {
      // Called tile is already counted in the discarder's river.
      let skippedCalled = false;
      for (const t of m.tiles) {
        if (!skippedCalled && m.from !== undefined && t === m.calledTile) {
          skippedCalled = true;
          continue;
        }
        add(t);
      }
    }
    if (idx === forPlayer) for (const t of p.hand) add(t);
  });
  for (const ind of state.doraIndicators) add(ind);
  return counts;
}

function doraKinds(state: GameState): Set<number> {
  return new Set(state.doraIndicators.map(doraFromIndicator));
}

// ---------------------------------------------------------------------
// Settlement
// ---------------------------------------------------------------------

function finishHand(
  state: GameState,
  result: Omit<HandResult, "nextDealer" | "nextHonba" | "kyotakuNext" | "matchOver" | "deltas">,
  deltas: number[],
  dealerRepeats: boolean,
  honbaNext: number,
  kyotakuNext: number,
): void {
  state.players.forEach((p, i) => {
    p.score += deltas[i] ?? 0;
  });
  const nextDealer = dealerRepeats ? state.dealer : (state.dealer + 1) % 4;
  let matchOver = false;
  if (state.players.some((p) => p.score < 0)) matchOver = true;
  if (state.round === 4) {
    if (!dealerRepeats) matchOver = true;
    else {
      const dealerScore = state.players[state.dealer]?.score ?? 0;
      const isTop = state.players.every((p) => dealerScore >= p.score);
      if (dealerScore >= 30000 && isTop) matchOver = true;
      if (honbaNext >= 4) matchOver = true; // cap East-4 repeats
    }
  }
  state.result = {
    ...result,
    deltas,
    nextDealer,
    nextHonba: honbaNext,
    kyotakuNext,
    matchOver,
  };
  state.phase = "handEnd";
  state.pending = null;
  state.drawnTile = null;
}

function settleRon(
  state: GameState,
  winner: number,
  discarder: number,
  tile: number,
  win: WinResult,
): void {
  const deltas = [0, 0, 0, 0];
  const payment = win.ronPoints + 300 * state.honba;
  deltas[discarder] = -payment;
  deltas[winner] = payment + state.kyotaku * 1000;
  const p = state.players[winner];
  finishHand(
    state,
    {
      type: "ron",
      winner,
      discarder,
      winTile: tile,
      win,
      winningHand: {
        concealed: [...(p?.hand ?? []), tile].sort((a, b) => a - b),
        melds: p?.melds ?? [],
      },
      tenpai: null,
      reason: "",
    },
    deltas,
    winner === state.dealer,
    winner === state.dealer ? state.honba + 1 : 0,
    0,
  );
  state.message = `${shortNameOf(state, winner)} 榮和！`;
}

function settleTsumo(state: GameState, winner: number, tile: number, win: WinResult): void {
  const deltas = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) {
    if (i === winner) continue;
    const base = i === state.dealer ? win.tsumoDealerPays : win.tsumoOtherPays;
    deltas[i] = -(base + 100 * state.honba);
  }
  deltas[winner] = -deltas.reduce((a, b) => a + b, 0) + state.kyotaku * 1000;
  const p = state.players[winner];
  finishHand(
    state,
    {
      type: "tsumo",
      winner,
      discarder: null,
      winTile: tile,
      win,
      winningHand: {
        concealed: [...(p?.hand ?? []), tile].sort((a, b) => a - b),
        melds: p?.melds ?? [],
      },
      tenpai: null,
      reason: "",
    },
    deltas,
    winner === state.dealer,
    winner === state.dealer ? state.honba + 1 : 0,
    0,
  );
  state.message = `${shortNameOf(state, winner)} 自摸！`;
}

function settleExhaustiveDraw(state: GameState): void {
  const tenpai = state.players.map((p) =>
    isTenpai(countsOf(p.hand), p.melds.length),
  );
  // Nagashi mangan: all discards terminal/honor, none called.
  const nagashi = state.players
    .map((p, i) => ({ p, i }))
    .filter(
      ({ p }) =>
        p.river.length > 0 &&
        p.river.every((r) => isTerminalOrHonor(r.tile) && !r.called),
    )
    .map(({ i }) => i);
  const deltas = [0, 0, 0, 0];
  if (nagashi.length > 0) {
    for (const w of nagashi) {
      for (let i = 0; i < 4; i++) {
        if (i === w) continue;
        const pay = w === state.dealer ? 4000 : i === state.dealer ? 4000 : 2000;
        deltas[i] = (deltas[i] ?? 0) - pay;
        deltas[w] = (deltas[w] ?? 0) + pay;
      }
    }
    finishHand(
      state,
      {
        type: "nagashi",
        winner: nagashi[0] ?? null,
        discarder: null,
        winTile: null,
        win: null,
        winningHand: null,
        tenpai,
        reason: "流局滿貫",
      },
      deltas,
      tenpai[state.dealer] ?? false,
      state.honba + 1,
      state.kyotaku,
    );
    state.message = "流局滿貫！";
    return;
  }
  const tenpaiCount = tenpai.filter(Boolean).length;
  if (tenpaiCount === 1 || tenpaiCount === 3) {
    state.players.forEach((_, i) => {
      deltas[i] = tenpai[i]
        ? 3000 / tenpaiCount
        : -3000 / (4 - tenpaiCount);
    });
  } else if (tenpaiCount === 2) {
    state.players.forEach((_, i) => {
      deltas[i] = tenpai[i] ? 1500 : -1500;
    });
  }
  finishHand(
    state,
    {
      type: "draw",
      winner: null,
      discarder: null,
      winTile: null,
      win: null,
      winningHand: null,
      tenpai,
      reason: "荒牌流局",
    },
    deltas,
    tenpai[state.dealer] ?? false,
    state.honba + 1,
    state.kyotaku,
  );
  state.message = "流局";
}

function settleAbortive(state: GameState, reason: string): void {
  finishHand(
    state,
    {
      type: "abortive",
      winner: null,
      discarder: null,
      winTile: null,
      win: null,
      winningHand: null,
      tenpai: null,
      reason,
    },
    [0, 0, 0, 0],
    true,
    state.honba + 1,
    state.kyotaku,
  );
  state.message = reason;
}

export function nextHand(stateIn: GameState): GameState {
  const state = structuredClone(stateIn);
  const result = state.result;
  if (!result) return state;
  if (result.matchOver) {
    // Leftover kyotaku goes to first place.
    const order = [0, 1, 2, 3].sort((a, b) => {
      const diff = (state.players[b]?.score ?? 0) - (state.players[a]?.score ?? 0);
      return diff !== 0 ? diff : a - b;
    });
    const top = order[0] ?? 0;
    const topPlayer = state.players[top];
    if (topPlayer) topPlayer.score += result.kyotakuNext * 1000;
    state.kyotaku = 0;
    const uma = [20, 10, -10, -20];
    state.final = order.map((player, rank) => ({
      player,
      score: state.players[player]?.score ?? 0,
      points:
        ((state.players[player]?.score ?? 0) - 30000) / 1000 +
        (uma[rank] ?? 0) +
        (rank === 0 ? 20 : 0),
    }));
    state.phase = "matchEnd";
    state.result = null;
    state.message = "終局";
    return state;
  }
  const rotated = result.nextDealer !== state.dealer;
  state.dealer = result.nextDealer;
  if (rotated) state.round += 1;
  state.honba = result.nextHonba;
  state.kyotaku = result.kyotakuNext;
  state.final = null;
  startHand(state);
  return state;
}

// ---------------------------------------------------------------------
// Calls and discard resolution
// ---------------------------------------------------------------------

function chiPatterns(hand: number[], tile: number): [number, number][] {
  if (tile >= 27) return [];
  const counts = countsOf(hand);
  const out: [number, number][] = [];
  const pos = tile % 9;
  const tries: [number, number][] = [];
  if (pos >= 2) tries.push([tile - 2, tile - 1]);
  if (pos >= 1 && pos <= 7) tries.push([tile - 1, tile + 1]);
  if (pos <= 6) tries.push([tile + 1, tile + 2]);
  for (const [a, b] of tries) {
    if ((counts[a] ?? 0) > 0 && (counts[b] ?? 0) > 0) out.push([a, b]);
  }
  return out;
}

function removeFromHand(p: PlayerState, tile: number): void {
  const idx = p.hand.indexOf(tile);
  if (idx >= 0) p.hand.splice(idx, 1);
}

function flipKanDora(state: GameState): void {
  const idx = state.doraIndicators.length;
  // Indicator slots in the dead wall: 4, 6, 8, 10, 12 (ura +1).
  const slot = 4 + idx * 2;
  if (slot < 14) {
    state.doraIndicators.push(state.deadWall[slot] ?? 0);
    state.uraIndicators.push(state.deadWall[slot + 1] ?? 0);
  }
}

function applyCall(
  state: GameState,
  caller: number,
  type: "chi" | "pon" | "minkan",
  discarder: number,
  tile: number,
  chiTiles?: [number, number],
): void {
  const p = state.players[caller];
  const d = state.players[discarder];
  if (!p || !d) return;
  const riverTile = d.river[d.river.length - 1];
  if (riverTile && riverTile.tile === tile) riverTile.called = true;
  state.callsMade = true;
  state.suufonPossible = false;
  state.players.forEach((x) => {
    x.ippatsu = false;
  });
  if (type === "chi" && chiTiles) {
    removeFromHand(p, chiTiles[0]);
    removeFromHand(p, chiTiles[1]);
    const tiles = [chiTiles[0], chiTiles[1], tile].sort((a, b) => a - b);
    p.melds.push({ type: "chi", tiles, from: discarder, calledTile: tile });
    const start = tiles[0] ?? 0;
    const prohibited = [tile];
    if (tile === start && start % 9 <= 5) prohibited.push(start + 3);
    if (tile === start + 2 && start % 9 >= 1) prohibited.push(start - 1);
    state.kuikaeProhibited = prohibited;
    state.turn = caller;
    state.drawnTile = null;
    state.rinshanDraw = false;
    state.phase = "discard";
    state.message = `${shortNameOf(state, caller)} 吃！`;
  } else if (type === "pon") {
    removeFromHand(p, tile);
    removeFromHand(p, tile);
    p.melds.push({ type: "pon", tiles: [tile, tile, tile], from: discarder, calledTile: tile });
    state.kuikaeProhibited = [tile];
    state.turn = caller;
    state.drawnTile = null;
    state.rinshanDraw = false;
    state.phase = "discard";
    state.message = `${shortNameOf(state, caller)} 碰！`;
  } else {
    removeFromHand(p, tile);
    removeFromHand(p, tile);
    removeFromHand(p, tile);
    p.melds.push({
      type: "minkan",
      tiles: [tile, tile, tile, tile],
      from: discarder,
      calledTile: tile,
    });
    state.message = `${shortNameOf(state, caller)} 槓！`;
    flipKanDora(state);
    drawTile(state, caller, true);
  }
  state.pending = null;
}

function abortiveAfterPass(state: GameState): string | null {
  // Suufon renda: first four discards are the same wind, no calls.
  if (
    state.suufonPossible &&
    state.firstDiscards.length === 4 &&
    state.firstDiscards.every((t) => t === state.firstDiscards[0]) &&
    (state.firstDiscards[0] ?? 0) >= 27 &&
    (state.firstDiscards[0] ?? 0) <= 30
  ) {
    return "四風連打";
  }
  if (state.players.every((p) => p.riichi)) return "四家立直";
  const kanPlayers = state.players.filter((p) =>
    p.melds.some((m) => m.tiles.length === 4),
  ).length;
  if (totalKans(state) === 4 && kanPlayers >= 2) return "四槓散了";
  return null;
}

function passToNextDraw(state: GameState, discarder: number): void {
  const abortive = abortiveAfterPass(state);
  if (abortive) {
    settleAbortive(state, abortive);
    return;
  }
  if (state.wall.length === 0) {
    settleExhaustiveDraw(state);
    return;
  }
  drawTile(state, (discarder + 1) % 4, false);
}

/**
 * Resolve a discard after the human's call decision (choice null =
 * pass / no human option). Priority: ron (atamahane) > pon/kan >
 * chi.
 */
function resolveCalls(
  state: GameState,
  pending: PendingCall,
  choice: CallOption | null,
): void {
  const { from: discarder, tile } = pending;
  // Passing a ron opportunity: furiten.
  const humanCouldRon = pending.options.some((o) => o.type === "ron");
  if (humanCouldRon && choice?.type !== "ron") {
    const human = state.players[0];
    if (human) {
      if (human.riichi) human.riichiFuriten = true;
      else human.tempFuriten = true;
    }
  }
  // Ron, nearest to the discarder wins (atamahane).
  const ronCandidates: number[] = [];
  if (choice?.type === "ron") ronCandidates.push(0);
  if (pending.aiRon !== null) ronCandidates.push(pending.aiRon);
  if (ronCandidates.length > 0) {
    ronCandidates.sort(
      (a, b) => ((a - discarder + 4) % 4) - ((b - discarder + 4) % 4),
    );
    const winner = ronCandidates[0] ?? 0;
    const win = ronEvaluation(state, winner, tile, {
      chankan: pending.kind === "kakan",
      houtei: pending.kind === "discard" && state.wall.length === 0,
    });
    if (win) {
      settleRon(state, winner, discarder, tile, win);
      return;
    }
  }
  if (pending.kind === "kakan") {
    // No chankan: the kakan completes.
    completeKakan(state, discarder, tile);
    return;
  }
  if (choice?.type === "pon" || choice?.type === "minkan") {
    applyCall(state, 0, choice.type, discarder, tile);
    return;
  }
  if (pending.aiPon) {
    applyCall(
      state,
      pending.aiPon.player,
      pending.aiPon.kan ? "minkan" : "pon",
      discarder,
      tile,
    );
    return;
  }
  if (choice?.type === "chi") {
    applyCall(state, 0, "chi", discarder, tile, choice.tiles);
    return;
  }
  if (pending.aiChi) {
    const caller = (discarder + 1) % 4;
    const patterns = chiPatterns(state.players[caller]?.hand ?? [], tile);
    const best = bestChiPattern(state, caller, tile, patterns);
    if (best) {
      applyCall(state, caller, "chi", discarder, tile, best);
      return;
    }
  }
  state.pending = null;
  passToNextDraw(state, discarder);
}

function resolveDiscard(state: GameState, discarder: number, tile: number): void {
  const houtei = state.wall.length === 0;
  // Ron candidates.
  let aiRon: number | null = null;
  for (let step = 1; step <= 3; step++) {
    const p = (discarder + step) % 4;
    if (p === 0) continue;
    if (ronEvaluation(state, p, tile, { houtei })) {
      aiRon = p;
      break;
    }
  }
  const options: CallOption[] = [];
  if (discarder !== 0 && ronEvaluation(state, 0, tile, { houtei })) {
    options.push({ type: "ron" });
  }
  // Pon / minkan candidate (only one player can hold 2+ copies).
  let aiPon: PendingCall["aiPon"] = null;
  if (!houtei) {
    for (let p = 0; p < 4; p++) {
      if (p === discarder) continue;
      const player = state.players[p];
      if (!player || player.riichi) continue;
      const count = player.hand.filter((t) => t === tile).length;
      if (count >= 2) {
        const canKan = count >= 3 && totalKans(state) < 4 && state.wall.length >= 1;
        if (p === 0) {
          options.push({ type: "pon" });
          if (canKan) options.push({ type: "minkan" });
        } else if (aiWantsPon(state, p, tile)) {
          aiPon = { player: p, kan: canKan && aiWantsMinkan(state, p, tile) };
        }
      }
    }
  }
  // Chi candidate: next player only.
  let aiChi = false;
  if (!houtei) {
    const caller = (discarder + 1) % 4;
    const player = state.players[caller];
    if (player && !player.riichi) {
      const patterns = chiPatterns(player.hand, tile);
      if (patterns.length > 0) {
        if (caller === 0) {
          for (const tiles of patterns) options.push({ type: "chi", tiles });
        } else if (aiWantsChi(state, caller, tile, patterns)) {
          aiChi = true;
        }
      }
    }
  }
  const pending: PendingCall = {
    kind: "discard",
    from: discarder,
    tile,
    options,
    aiRon,
    aiPon,
    aiChi,
  };
  if (options.length > 0) {
    state.pending = pending;
    state.phase = "call";
    state.message = `${shortNameOf(state, discarder)} 打出 ${tileName(tile)}`;
    return;
  }
  resolveCalls(state, pending, null);
}

function discardTileInternal(
  state: GameState,
  player: number,
  tile: number,
  opts: { riichiDecl?: boolean; fromDrawn?: boolean },
): void {
  const p = state.players[player];
  if (!p) return;
  const tsumogiri = opts.fromDrawn ?? tile === state.drawnTile;
  if (tsumogiri && state.drawnTile !== null) {
    state.drawnTile = null;
  } else {
    removeFromHand(p, tile);
    if (state.drawnTile !== null) {
      p.hand.push(state.drawnTile);
      p.hand.sort((a, b) => a - b);
      state.drawnTile = null;
    }
  }
  state.rinshanDraw = false;
  // Ippatsu window ends when the riichi player discards again.
  if (p.riichi && !opts.riichiDecl) p.ippatsu = false;
  let riichiTile = false;
  if (opts.riichiDecl && !p.riichi) {
    p.score -= 1000;
    state.kyotaku += 1;
    p.doubleRiichi = p.discardCount === 0 && !state.callsMade;
    p.riichi = true;
    p.ippatsu = true;
    riichiTile = true;
    state.message = `${shortNameOf(state, player)} 立直！`;
  }
  p.river.push({ tile, tsumogiri, riichi: riichiTile, called: false });
  p.discardCount++;
  if (state.suufonPossible && state.firstDiscards.length < 4) {
    state.firstDiscards.push(tile);
  }
  state.kuikaeProhibited = [];
  // Kakan dora flips after the discard following the kakan.
  if (state.kanDoraPending) {
    state.kanDoraPending = false;
    flipKanDora(state);
  }
  resolveDiscard(state, player, tile);
}

// ---------------------------------------------------------------------
// Kan
// ---------------------------------------------------------------------

function applyAnkan(state: GameState, player: number, tile: number): void {
  const p = state.players[player];
  if (!p) return;
  const all = [...p.hand];
  if (state.drawnTile !== null) all.push(state.drawnTile);
  const rest = all.filter((t) => t !== tile);
  // Exactly four copies are consumed; a fifth cannot exist.
  p.hand = rest.sort((a, b) => a - b);
  state.drawnTile = null;
  p.melds.push({ type: "ankan", tiles: [tile, tile, tile, tile] });
  state.callsMade = true;
  state.suufonPossible = false;
  state.players.forEach((x, i) => {
    if (i !== player) x.ippatsu = false;
  });
  state.message = `${shortNameOf(state, player)} 暗槓！`;
  flipKanDora(state);
  drawTile(state, player, true);
}

function completeKakan(state: GameState, player: number, tile: number): void {
  const p = state.players[player];
  if (!p) return;
  const meld = p.melds.find((m) => m.type === "pon" && m.tiles[0] === tile);
  if (meld) {
    meld.type = "kakan";
    meld.tiles = [tile, tile, tile, tile];
  }
  state.kanDoraPending = true;
  state.message = `${shortNameOf(state, player)} 加槓！`;
  drawTile(state, player, true);
}

function declareKakan(state: GameState, player: number, tile: number): void {
  const p = state.players[player];
  if (!p) return;
  // Remove the added tile from hand/drawn first; chankan ron uses
  // the winner's hand + this tile.
  if (state.drawnTile === tile) state.drawnTile = null;
  else {
    removeFromHand(p, tile);
    if (state.drawnTile !== null) {
      p.hand.push(state.drawnTile);
      p.hand.sort((a, b) => a - b);
      state.drawnTile = null;
    }
  }
  state.callsMade = true;
  state.suufonPossible = false;
  state.players.forEach((x, i) => {
    if (i !== player) x.ippatsu = false;
  });
  // Chankan ron candidates.
  let aiRon: number | null = null;
  for (let step = 1; step <= 3; step++) {
    const q = (player + step) % 4;
    if (q === 0) continue;
    if (ronEvaluation(state, q, tile, { chankan: true })) {
      aiRon = q;
      break;
    }
  }
  const options: CallOption[] = [];
  if (player !== 0 && ronEvaluation(state, 0, tile, { chankan: true })) {
    options.push({ type: "ron" });
  }
  const pending: PendingCall = {
    kind: "kakan",
    from: player,
    tile,
    options,
    aiRon,
    aiPon: null,
    aiChi: false,
  };
  if (options.length > 0) {
    state.pending = pending;
    state.phase = "call";
    state.message = `${shortNameOf(state, player)} 加槓 ${tileName(tile)}`;
    return;
  }
  resolveCalls(state, pending, null);
}

/** Ankan in riichi is allowed only when the wait does not change. */
function riichiAnkanAllowed(state: GameState, player: number, tile: number): boolean {
  const p = state.players[player];
  if (!p) return false;
  const before = waitTiles(countsOf(p.hand), p.melds.length);
  const all = [...p.hand];
  if (state.drawnTile !== null) all.push(state.drawnTile);
  const rest = all.filter((t) => t !== tile);
  const after = waitTiles(countsOf(rest), p.melds.length + 1);
  return (
    before.length > 0 &&
    before.length === after.length &&
    before.every((t, i) => t === after[i])
  );
}

export interface PlayerOptions {
  canTsumo: boolean;
  riichiDiscards: number[];
  ankanTiles: number[];
  kakanTiles: number[];
  canKyuushu: boolean;
  tenpaiWaits: number[];
  furiten: boolean;
}

export function playerOptions(state: GameState): PlayerOptions {
  const empty: PlayerOptions = {
    canTsumo: false,
    riichiDiscards: [],
    ankanTiles: [],
    kakanTiles: [],
    canKyuushu: false,
    tenpaiWaits: [],
    furiten: false,
  };
  const p = state.players[0];
  if (!p) return empty;
  const waits = waitTiles(countsOf(p.hand), p.melds.length);
  const furiten = isFuriten(state, 0);
  if (state.phase !== "discard" || state.turn !== 0) {
    return { ...empty, tenpaiWaits: waits, furiten };
  }
  let canTsumo = false;
  if (state.drawnTile !== null) {
    canTsumo =
      evaluateWin(
        concealedCounts(state, 0, state.drawnTile),
        p.melds,
        state.drawnTile,
        winContext(state, 0, { tsumo: true }),
      ) !== null;
  }
  const all = [...p.hand];
  if (state.drawnTile !== null) all.push(state.drawnTile);
  const counts = countsOf(all);
  const riichiDiscards: number[] = [];
  if (
    !p.riichi &&
    isMenzen(p.melds) &&
    p.score >= 1000 &&
    state.wall.length >= 4 &&
    state.drawnTile !== null
  ) {
    for (let t = 0; t < 34; t++) {
      if ((counts[t] ?? 0) === 0) continue;
      counts[t] = (counts[t] ?? 0) - 1;
      if (isTenpai(counts, p.melds.length)) riichiDiscards.push(t);
      counts[t] = (counts[t] ?? 0) + 1;
    }
  }
  const ankanTiles: number[] = [];
  const kakanTiles: number[] = [];
  if (totalKans(state) < 4 && state.wall.length >= 1) {
    for (let t = 0; t < 34; t++) {
      if ((counts[t] ?? 0) === 4) {
        if (!p.riichi || riichiAnkanAllowed(state, 0, t)) ankanTiles.push(t);
      }
    }
    if (!p.riichi) {
      for (const m of p.melds) {
        const t = m.tiles[0] ?? 0;
        if (m.type === "pon" && (counts[t] ?? 0) >= 1) kakanTiles.push(t);
      }
    }
  }
  const orphanKinds = new Set(all.filter(isTerminalOrHonor)).size;
  const canKyuushu =
    p.discardCount === 0 && !state.callsMade && orphanKinds >= 9;
  return {
    canTsumo,
    riichiDiscards,
    ankanTiles,
    kakanTiles,
    canKyuushu,
    tenpaiWaits: waits,
    furiten,
  };
}

// ---------------------------------------------------------------------
// AI
// ---------------------------------------------------------------------

function isYakuhaiTile(state: GameState, player: number, tile: number): boolean {
  return (
    tile >= 31 ||
    tile === seatWindOf(state, player) ||
    tile === 27
  );
}

function bestDiscardShanten(counts: number[], meldCount: number): number {
  let best = 8;
  for (let t = 0; t < 34; t++) {
    if ((counts[t] ?? 0) === 0) continue;
    counts[t] = (counts[t] ?? 0) - 1;
    best = Math.min(best, shanten(counts, meldCount));
    counts[t] = (counts[t] ?? 0) + 1;
  }
  return best;
}

function aiWantsPon(state: GameState, player: number, tile: number): boolean {
  const p = state.players[player];
  if (!p || p.riichi) return false;
  const counts = countsOf(p.hand);
  const before = shanten(counts, p.melds.length);
  // Simulate pon then best discard.
  counts[tile] = (counts[tile] ?? 0) - 2;
  const after = bestDiscardShanten(counts, p.melds.length + 1);
  counts[tile] = (counts[tile] ?? 0) + 2;
  if (isYakuhaiTile(state, player, tile)) {
    // Yakuhai pon: take it unless it badly hurts (e.g. chiitoi tenpai).
    return after <= before + 0 && !(isMenzen(p.melds) && before === 0);
  }
  if (isMenzen(p.melds) && before <= 1) return false; // riichi route
  return after < before;
}

function aiWantsMinkan(state: GameState, player: number, tile: number): boolean {
  const p = state.players[player];
  if (!p) return false;
  if (isYakuhaiTile(state, player, tile)) return true;
  const counts = countsOf(p.hand);
  return shanten(counts, p.melds.length) <= 1;
}

function bestChiPattern(
  state: GameState,
  player: number,
  tile: number,
  patterns: [number, number][],
): [number, number] | null {
  const p = state.players[player];
  if (!p || patterns.length === 0) return null;
  let best: [number, number] | null = null;
  let bestScore = Infinity;
  for (const [a, b] of patterns) {
    const counts = countsOf(p.hand);
    counts[a] = (counts[a] ?? 0) - 1;
    counts[b] = (counts[b] ?? 0) - 1;
    const s = bestDiscardShanten(counts, p.melds.length + 1);
    if (s < bestScore) {
      bestScore = s;
      best = [a, b];
    }
  }
  void tile;
  return best;
}

function aiWantsChi(
  state: GameState,
  player: number,
  tile: number,
  patterns: [number, number][],
): boolean {
  const p = state.players[player];
  if (!p || p.riichi) return false;
  const counts = countsOf(p.hand);
  const before = shanten(counts, p.melds.length);
  const best = bestChiPattern(state, player, tile, patterns);
  if (!best) return false;
  counts[best[0]] = (counts[best[0]] ?? 0) - 1;
  counts[best[1]] = (counts[best[1]] ?? 0) - 1;
  const after = bestDiscardShanten(counts, p.melds.length + 1);
  if (after >= before) return false;
  if (isMenzen(p.melds) && before <= 1) {
    // Only open for tenpai with an obvious yaku (all simples).
    const rest = p.hand.filter((t) => t !== best[0] && t !== best[1]);
    const allSimple =
      rest.every(isSimple) &&
      p.melds.every((m) => m.tiles.every(isSimple)) &&
      isSimple(tile);
    return after === 0 && allSimple;
  }
  return true;
}

/** Danger of discarding `tile` into a riichi opponent (0 = genbutsu). */
function dangerVs(
  state: GameState,
  tile: number,
  opponent: number,
  visible: number[],
): number {
  const opp = state.players[opponent];
  if (!opp) return 0;
  if (opp.river.some((r) => r.tile === tile)) return 0;
  const dora = doraKinds(state);
  let danger: number;
  if (tile >= 27) {
    const visibleCount = visible[tile] ?? 0;
    danger = Math.max(1, 4 - visibleCount);
    if (isYakuhaiTile(state, opponent, tile)) danger += 1;
  } else {
    const n = tile % 9;
    danger = n === 0 || n === 8 ? 3 : n === 1 || n === 7 ? 4 : n === 2 || n === 6 ? 5 : 6;
    const riverKinds = new Set(opp.river.map((r) => r.tile));
    const base = Math.floor(tile / 9) * 9;
    let suji = 0;
    if (n >= 3 && riverKinds.has(base + n - 3)) suji++;
    if (n <= 5 && riverKinds.has(base + n + 3)) suji++;
    danger -= suji * 2;
    danger = Math.max(1, danger);
  }
  if (dora.has(tile)) danger += 2;
  return danger;
}

function keepValue(
  state: GameState,
  player: number,
  tile: number,
  counts: number[],
): number {
  let v = 0;
  if (doraKinds(state).has(tile)) v += 2.5;
  if ((counts[tile] ?? 0) >= 2) v += 0.8;
  if (isYakuhaiTile(state, player, tile) && (counts[tile] ?? 0) >= 2) v += 2;
  if (tile < 27) {
    const n = tile % 9;
    if (n >= 2 && n <= 6) v += 0.6;
    else if (n === 1 || n === 7) v += 0.3;
  }
  return v;
}

interface DiscardChoice {
  tile: number;
  riichi: boolean;
}

function aiChooseDiscard(state: GameState, player: number): DiscardChoice {
  const p = state.players[player];
  if (!p) return { tile: 0, riichi: false };
  const all = [...p.hand];
  if (state.drawnTile !== null) all.push(state.drawnTile);
  const counts = countsOf(all);
  const meldCount = p.melds.length;
  const visible = visibleCounts(state, player);
  const prohibited = new Set(state.kuikaeProhibited);

  interface Cand {
    tile: number;
    shantenAfter: number;
    ukeireTotal: number;
    danger: number;
    keep: number;
    tenpaiWaits: number[];
  }
  const riichiOpponents = state.players
    .map((x, i) => (x.riichi && i !== player ? i : -1))
    .filter((i) => i >= 0);
  const cands: Cand[] = [];
  for (let t = 0; t < 34; t++) {
    if ((counts[t] ?? 0) === 0 || prohibited.has(t)) continue;
    counts[t] = (counts[t] ?? 0) - 1;
    const s = shanten(counts, meldCount);
    const waits = s === 0 ? waitTiles(counts, meldCount) : [];
    counts[t] = (counts[t] ?? 0) + 1;
    const danger =
      riichiOpponents.length === 0
        ? 0
        : Math.max(...riichiOpponents.map((o) => dangerVs(state, t, o, visible)));
    cands.push({
      tile: t,
      shantenAfter: s,
      ukeireTotal: 0,
      danger,
      keep: keepValue(state, player, t, counts),
      tenpaiWaits: waits,
    });
  }
  const bestShantenAll =
    cands.length > 0 ? Math.min(...cands.map((c) => c.shantenAfter)) : 8;
  for (const cand of cands) {
    if (cand.shantenAfter > bestShantenAll + 1) continue;
    counts[cand.tile] = (counts[cand.tile] ?? 0) - 1;
    cand.ukeireTotal = ukeire(counts, meldCount, visible).total;
    counts[cand.tile] = (counts[cand.tile] ?? 0) + 1;
  }
  if (cands.length === 0) {
    // All discards prohibited (should not happen); discard anything.
    return { tile: all[0] ?? 0, riichi: false };
  }
  const bestShanten = Math.min(...cands.map((c) => c.shantenAfter));

  // Riichi declaration: menzen tenpai with a live wait.
  const canRiichi =
    !p.riichi &&
    isMenzen(p.melds) &&
    p.score >= 1000 &&
    state.wall.length >= 4 &&
    state.drawnTile !== null;
  if (canRiichi && bestShanten === 0) {
    const riverKinds = new Set(p.river.map((r) => r.tile));
    const riichiCands = cands.filter(
      (c) =>
        c.shantenAfter === 0 &&
        c.tenpaiWaits.some((w) => !riverKinds.has(w)),
    );
    if (riichiCands.length > 0) {
      riichiCands.sort(
        (a, b) => b.ukeireTotal - a.ukeireTotal || a.danger - b.danger,
      );
      return { tile: riichiCands[0]?.tile ?? 0, riichi: true };
    }
  }

  let pool = cands.filter((c) => c.shantenAfter === bestShanten);
  if (riichiOpponents.length > 0 && bestShanten >= 2) {
    // Betaori: safest tile first.
    pool = [...cands].sort(
      (a, b) =>
        a.danger - b.danger ||
        a.shantenAfter - b.shantenAfter ||
        b.ukeireTotal - a.ukeireTotal,
    );
    return { tile: pool[0]?.tile ?? 0, riichi: false };
  }
  if (riichiOpponents.length > 0 && bestShanten === 1) {
    pool.sort(
      (a, b) =>
        b.ukeireTotal - a.ukeireTotal - (b.danger - a.danger) * 6 ||
        a.keep - b.keep,
    );
    return { tile: pool[0]?.tile ?? 0, riichi: false };
  }
  pool.sort(
    (a, b) => b.ukeireTotal - a.ukeireTotal || a.keep - b.keep || a.danger - b.danger,
  );
  return { tile: pool[0]?.tile ?? 0, riichi: false };
}

function aiKanChoice(state: GameState, player: number): { type: "ankan" | "kakan"; tile: number } | null {
  const p = state.players[player];
  if (!p || totalKans(state) >= 4 || state.wall.length < 1) return null;
  const all = [...p.hand];
  if (state.drawnTile !== null) all.push(state.drawnTile);
  const counts = countsOf(all);
  const s = shanten(countsOf(p.hand), p.melds.length);
  for (let t = 0; t < 34; t++) {
    if ((counts[t] ?? 0) === 4) {
      if (p.riichi) {
        if (riichiAnkanAllowed(state, player, t)) return { type: "ankan", tile: t };
      } else if (s <= 1 || isYakuhaiTile(state, player, t) || doraKinds(state).has(t)) {
        return { type: "ankan", tile: t };
      }
    }
  }
  if (!p.riichi) {
    for (const m of p.melds) {
      const t = m.tiles[0] ?? 0;
      if (m.type === "pon" && (counts[t] ?? 0) >= 1) {
        if (s <= 1 || isYakuhaiTile(state, player, t)) {
          return { type: "kakan", tile: t };
        }
      }
    }
  }
  return null;
}

function aiTakeTurn(state: GameState, player: number): void {
  const p = state.players[player];
  if (!p) return;
  // Tsumo.
  if (state.drawnTile !== null) {
    const win = evaluateWin(
      concealedCounts(state, player, state.drawnTile),
      p.melds,
      state.drawnTile,
      winContext(state, player, { tsumo: true }),
    );
    if (win) {
      settleTsumo(state, player, state.drawnTile, win);
      return;
    }
  }
  // Kyuushu kyuuhai for AI with a hopeless orphan hand.
  if (p.discardCount === 0 && !state.callsMade && state.drawnTile !== null) {
    const all = [...p.hand, state.drawnTile];
    const orphanKinds = new Set(all.filter(isTerminalOrHonor)).size;
    if (orphanKinds >= 10 || (orphanKinds === 9 && shanten(countsOf(p.hand), 0) >= 5)) {
      settleAbortive(state, "九種九牌");
      return;
    }
  }
  const kan = aiKanChoice(state, player);
  if (kan) {
    if (kan.type === "ankan") applyAnkan(state, player, kan.tile);
    else declareKakan(state, player, kan.tile);
    return;
  }
  if (p.riichi && state.drawnTile !== null) {
    discardTileInternal(state, player, state.drawnTile, { fromDrawn: true });
    return;
  }
  const choice = aiChooseDiscard(state, player);
  discardTileInternal(state, player, choice.tile, { riichiDecl: choice.riichi });
}

/** Advance one AI step (an AI discard turn). UI calls on a timer. */
export function advanceAi(stateIn: GameState): GameState {
  const state = structuredClone(stateIn);
  if (state.phase === "discard" && state.turn !== 0) {
    aiTakeTurn(state, state.turn);
  }
  return state;
}

/**
 * Auto-play the human seat with the AI (simulation tests only).
 * Returns the next state after one human-seat decision.
 */
export function autoPlayHuman(stateIn: GameState): GameState {
  const state = structuredClone(stateIn);
  if (state.phase === "call" && state.pending) {
    const options = state.pending.options;
    const ron = options.find((o) => o.type === "ron");
    if (ron) {
      resolveCalls(state, state.pending, ron);
      return state;
    }
    const tile = state.pending.tile;
    const pon = options.find((o) => o.type === "pon");
    if (pon && state.pending.kind === "discard" && aiWantsPon(state, 0, tile)) {
      resolveCalls(state, state.pending, pon);
      return state;
    }
    const chis = options.filter(
      (o): o is Extract<CallOption, { type: "chi" }> => o.type === "chi",
    );
    if (chis.length > 0 && aiWantsChi(state, 0, tile, chis.map((c) => c.tiles))) {
      const best = bestChiPattern(state, 0, tile, chis.map((c) => c.tiles));
      const chosen = chis.find((c) => c.tiles === best) ?? chis[0];
      if (chosen) resolveCalls(state, state.pending, chosen);
      return state;
    }
    resolveCalls(state, state.pending, null);
    return state;
  }
  if (state.phase === "discard" && state.turn === 0) {
    aiTakeTurn(state, 0);
  }
  return state;
}

// ---------------------------------------------------------------------
// Human actions
// ---------------------------------------------------------------------

export function humanDiscard(
  stateIn: GameState,
  tile: number,
  opts: { riichiDecl?: boolean; fromDrawn?: boolean } = {},
): GameState {
  const state = structuredClone(stateIn);
  if (state.phase !== "discard" || state.turn !== 0) return state;
  if (state.kuikaeProhibited.includes(tile)) return state;
  const p = state.players[0];
  if (!p) return state;
  if (p.riichi && !opts.fromDrawn) return state; // riichi: tsumogiri only
  discardTileInternal(state, 0, tile, opts);
  return state;
}

export function humanTsumo(stateIn: GameState): GameState {
  const state = structuredClone(stateIn);
  const p = state.players[0];
  if (!p || state.phase !== "discard" || state.turn !== 0 || state.drawnTile === null) {
    return state;
  }
  const win = evaluateWin(
    concealedCounts(state, 0, state.drawnTile),
    p.melds,
    state.drawnTile,
    winContext(state, 0, { tsumo: true }),
  );
  if (win) settleTsumo(state, 0, state.drawnTile, win);
  return state;
}

export function humanKan(
  stateIn: GameState,
  type: "ankan" | "kakan",
  tile: number,
): GameState {
  const state = structuredClone(stateIn);
  if (state.phase !== "discard" || state.turn !== 0) return state;
  if (type === "ankan") applyAnkan(state, 0, tile);
  else declareKakan(state, 0, tile);
  return state;
}

export function humanCall(stateIn: GameState, choice: CallOption | null): GameState {
  const state = structuredClone(stateIn);
  if (state.phase !== "call" || !state.pending) return state;
  resolveCalls(state, state.pending, choice);
  return state;
}

export function humanKyuushu(stateIn: GameState): GameState {
  const state = structuredClone(stateIn);
  if (state.phase !== "discard" || state.turn !== 0) return state;
  if (!playerOptions(state).canKyuushu) return state;
  settleAbortive(state, "九種九牌");
  return state;
}
