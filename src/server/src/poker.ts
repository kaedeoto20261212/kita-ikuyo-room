// 黑傑克＋撿紅點 (2027-01-02 玩家指示): two playing-card coin
// games linked to the room's coins, server-authoritative like the
// 老虎機/刮刮樂 (casino.ts) — the deck, the dealer's hole card and
// the AI's hand never reach the client, an in-progress hand/game
// persists in pet_state.poker_state so leaving mid-game resumes
// instead of rerolling, and settlement pays exactly once because
// settling clears the active hand/game.
//
// Cards are ids 0-51: suit = floor(id / 13) (0♠ 1♥ 2♦ 3♣),
// rank = id % 13 + 1 (1=A … 11=J 12=Q 13=K). The client renders
// faces from the id alone.
//
// 黑傑克 (21點): fresh single deck every hand (no card counting),
// dealer stands on all 17s （莊家17停， soft 17 included), player
// blackjack pays 3:2 （賠1.5倍）, double down on any first two
// cards （雙倍下注： one more card only), no split / surrender /
// insurance. Bets 10/20/50/100 coins. Simulated 2027-01-02 with
// the shipped deal/act functions (400k hands): basic strategy
// (no split) RTP ≈99.5% (real-blackjack house edge ≈0.5%, still
// negative long-run, no coin farming); a naive hit-until-17
// player ≈94.4%. See poker.test.ts / DATA-PLAN.md.
//
// 撿紅點 (Taiwan rules, vs a random 結束樂團 member AI —
// 喜多/一里/虹夏/涼， picked per game 2027-01-02): 52 cards,
// each side 12 hand
// cards, 4 face-up on the table, 24 in the stock. On your turn
// play one hand card: it captures a table card when the two sum
// to 10 (A=1 … 9), or when both are the same face rank
// (10配10、J配J、Q配Q、K配K); with no match the card stays on
// the table. Then flip the top stock card: if it matches a table
// card it captures too (the highest-紅點 match is taken
// automatically), otherwise it joins the table. 紅點 scoring:
// 紅點 scoring:
// red A = 20, red K/Q/J/10 = 10, red 9-2 = face value, black
// cards 0 (208 red points in the deck). The player moves first.
// Settlement (2027-01-02 玩家指示， replaces the original coin
// bet): no entry fee and no bet — winning (more red points)
// pays +50 coins, losing or drawing pays 0 and deducts
// nothing; every finished game adds the opponent's affection
// (+5 points, +15 on a win; applied in actions.ts). A game
// started under the old betting rules carries its deducted bet
// as legacyBet and gets it refunded at settlement. See
// DATA-PLAN.md.

export const POKER_BETS = [10, 20, 50, 100] as const;

export const cardSuit = (id: number) => Math.floor(id / 13); // 0♠1♥2♦3♣
export const cardRank = (id: number) => (id % 13) + 1; // 1=A..13=K
export const isRed = (id: number) => cardSuit(id) === 1 || cardSuit(id) === 2;

function shuffledDeck(): number[] {
  const deck = Array.from({ length: 52 }, (_, i) => i);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  return deck;
}

// ---- 黑傑克 -------------------------------------------------------

export interface BjHand {
  bet: number;
  totalBet: number; // bet, or 2×bet after doubling
  player: number[];
  dealer: number[]; // [up, hole, ...draws]; hole hidden until settled
  deck: number[];
  doubled: boolean;
}

export type BjOutcome =
  | "blackjack" // player 21 on the deal, pays 3:2
  | "win"
  | "dealerBust"
  | "push"
  | "lose"
  | "bust";

export interface BjSettle {
  outcome: BjOutcome;
  bet: number;
  totalBet: number;
  doubled: boolean;
  player: number[];
  dealer: number[];
  playerTotal: number;
  dealerTotal: number;
  payout: number; // coins returned (stake included)
  net: number; // payout - totalBet
}

export function bjValue(cards: number[]): { total: number; soft: boolean } {
  let total = 0;
  let aces = 0;
  for (const id of cards) {
    const r = cardRank(id);
    if (r === 1) { aces++; total += 11; }
    else total += Math.min(r, 10);
  }
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  return { total, soft: aces > 0 };
}

const isBlackjack = (cards: number[]) =>
  cards.length === 2 && bjValue(cards).total === 21;

function settleBj(hand: BjHand, outcome: BjOutcome, payout: number): BjSettle {
  return {
    outcome,
    bet: hand.bet,
    totalBet: hand.totalBet,
    doubled: hand.doubled,
    player: [...hand.player],
    dealer: [...hand.dealer],
    playerTotal: bjValue(hand.player).total,
    dealerTotal: bjValue(hand.dealer).total,
    payout,
    net: payout - hand.totalBet,
  };
}

// Dealer draws to 17, stands on all 17s; then compare totals.
function dealerPlayAndSettle(hand: BjHand): BjSettle {
  while (bjValue(hand.dealer).total < 17) {
    const next = hand.deck.pop();
    if (next === undefined) break;
    hand.dealer.push(next);
  }
  const p = bjValue(hand.player).total;
  const d = bjValue(hand.dealer).total;
  if (d > 21) return settleBj(hand, "dealerBust", hand.totalBet * 2);
  if (p > d) return settleBj(hand, "win", hand.totalBet * 2);
  if (p === d) return settleBj(hand, "push", hand.totalBet);
  return settleBj(hand, "lose", 0);
}

// Deal a hand. A player or dealer blackjack settles immediately
// (both blackjack = push); otherwise the hand stays active.
export function dealBlackjack(bet: number): { hand: BjHand | null; settled: BjSettle | null } {
  const deck = shuffledDeck();
  const hand: BjHand = {
    bet,
    totalBet: bet,
    player: [deck.pop()!, deck.pop()!],
    dealer: [deck.pop()!, deck.pop()!],
    deck,
    doubled: false,
  };
  const pBj = isBlackjack(hand.player);
  const dBj = isBlackjack(hand.dealer);
  if (pBj && dBj) return { hand: null, settled: settleBj(hand, "push", bet) };
  if (pBj) return { hand: null, settled: settleBj(hand, "blackjack", bet + Math.floor(bet * 1.5)) };
  if (dBj) return { hand: null, settled: settleBj(hand, "lose", 0) };
  return { hand, settled: null };
}

export type BjMove = "hit" | "stand" | "double";

// Apply one player move. Double is only legal as the first
// decision (two cards); the caller charges the extra bet first.
// Hitting to exactly 21 stands automatically.
export function actBlackjack(
  hand: BjHand,
  move: BjMove,
): { hand: BjHand | null; settled: BjSettle | null } {
  if (move === "double") {
    if (hand.player.length !== 2 || hand.doubled) {
      throw new Error("只有前兩張牌的時候可以雙倍下注喔！");
    }
    hand.doubled = true;
    hand.totalBet = hand.bet * 2;
    const next = hand.deck.pop();
    if (next !== undefined) hand.player.push(next);
    if (bjValue(hand.player).total > 21) {
      return { hand: null, settled: settleBj(hand, "bust", 0) };
    }
    return { hand: null, settled: dealerPlayAndSettle(hand) };
  }
  if (move === "hit") {
    const next = hand.deck.pop();
    if (next !== undefined) hand.player.push(next);
    const total = bjValue(hand.player).total;
    if (total > 21) return { hand: null, settled: settleBj(hand, "bust", 0) };
    if (total === 21) return { hand: null, settled: dealerPlayAndSettle(hand) };
    return { hand, settled: null };
  }
  return { hand: null, settled: dealerPlayAndSettle(hand) };
}

// Client view of an active hand: the hole card and deck stay
// server-side; only the dealer's up card is shown.
export function bjHandForRoom(hand: BjHand) {
  const v = bjValue(hand.player);
  return {
    bet: hand.bet,
    totalBet: hand.totalBet,
    player: [...hand.player],
    dealerUp: hand.dealer[0] ?? -1,
    playerTotal: v.total,
    soft: v.soft,
    canDouble: hand.player.length === 2 && !hand.doubled,
  };
}

export const BJ_LINES_BLACKJACK = [
  "黑傑克！！一發21點，賠1.5倍，閃閃發亮✨",
  "哇，開局就是21點！這手氣演唱會等級啦🎉",
];
export const BJ_LINES_WIN = [
  "贏啦！點數抓得剛剛好🎵",
  "漂亮！莊家也只能認輸了✨",
];
export const BJ_LINES_PUSH = [
  "平手，押注退回來。再來一局嗎？",
  "一樣大！好險好險，沒輸沒贏🎵",
];
export const BJ_LINES_LOSE = [
  "嗚，差一點點……下一局會站在我們這邊的！",
  "莊家今天手氣不錯，休息一下再來🎵",
];

// ---- 撿紅點 -------------------------------------------------------

export type RpOpponent = "kita" | "bocchi" | "nijika" | "ryo";

export const RP_OPPONENTS: readonly RpOpponent[] = ["kita", "bocchi", "nijika", "ryo"];

export const RP_OPPONENT_NAMES: Record<
  RpOpponent, "喜多郁代" | "後藤一里" | "伊地知虹夏" | "山田涼"
> = {
  kita: "喜多郁代", bocchi: "後藤一里", nijika: "伊地知虹夏", ryo: "山田涼",
};
export const RP_OPPONENT_SHORT: Record<RpOpponent, string> = {
  kita: "喜多", bocchi: "一里", nijika: "虹夏", ryo: "涼",
};

export function randomRpOpponent(): RpOpponent {
  return RP_OPPONENTS[Math.floor(Math.random() * RP_OPPONENTS.length)] ?? "kita";
}

// 撿紅點結算 (2027-01-02): win pays coins, every game pays the
// opponent's affection, a win pays more.
export const RP_WIN_COINS = 50;
export const RP_AFFECTION_PLAY = 5;
export const RP_AFFECTION_WIN = 15;

export interface RpGame {
  opponent: RpOpponent;
  // Bet deducted under the pre-2027-01-02 betting rules, refunded
  // at settlement; 0 for games started under the current rules.
  legacyBet: number;
  playerHand: number[];
  aiHand: number[];
  table: number[];
  stock: number[];
  playerCaptured: number[];
  aiCaptured: number[];
}

export interface RpEvent {
  who: "player" | "ai";
  kind: "capture" | "discard" | "flipCapture" | "flipDiscard";
  cards: number[]; // [played/flipped, captured table card] or [card]
  points: number; // 紅點 gained by this event
}

export interface RpSettle {
  opponent: RpOpponent;
  outcome: "win" | "draw" | "lose";
  playerPoints: number;
  aiPoints: number;
  diff: number;
  coinReward: number; // +50 on a win, else 0 (never negative)
  legacyRefund: number; // old-rules bet returned, usually 0
  affectionGain: number; // base points for the opponent
}

// 紅點 value of one card: red A 20, red K/Q/J/10 10, red 9-2 face.
export function redPoints(id: number): number {
  if (!isRed(id)) return 0;
  const r = cardRank(id);
  if (r === 1) return 20;
  if (r >= 10) return 10;
  return r;
}

export const capturedPoints = (cards: number[]) =>
  cards.reduce((sum, id) => sum + redPoints(id), 0);

// Two cards capture each other: ranks sum to 10 (A=1..9), or the
// same face rank (10/J/Q/K pair with themselves only).
export function rpMatch(a: number, b: number): boolean {
  const ra = cardRank(a);
  const rb = cardRank(b);
  if (ra >= 10 || rb >= 10) return ra === rb;
  return ra + rb === 10;
}

export function dealRedPoint(opponent: RpOpponent = randomRpOpponent()): RpGame {
  const deck = shuffledDeck();
  const take = (n: number) => deck.splice(0, n);
  return {
    opponent,
    legacyBet: 0,
    playerHand: take(12),
    aiHand: take(12),
    table: take(4),
    stock: deck, // 24 left, one flip per turn, exactly empties
    playerCaptured: [],
    aiCaptured: [],
  };
}

// Flip the top stock card for `who`: captures the highest-紅點
// matching table card automatically, else joins the table.
function flipStock(game: RpGame, who: "player" | "ai", events: RpEvent[]) {
  const flipped = game.stock.pop();
  if (flipped === undefined) return;
  const matches = game.table.filter((t) => rpMatch(flipped, t));
  if (matches.length === 0) {
    game.table.push(flipped);
    events.push({ who, kind: "flipDiscard", cards: [flipped], points: 0 });
    return;
  }
  const target = matches.reduce((best, t) =>
    redPoints(t) > redPoints(best) ? t : best, matches[0]!);
  game.table = game.table.filter((t) => t !== target);
  const pile = who === "player" ? game.playerCaptured : game.aiCaptured;
  pile.push(flipped, target);
  events.push({
    who, kind: "flipCapture", cards: [flipped, target],
    points: redPoints(flipped) + redPoints(target),
  });
}

// Play one hand card for `who` (target = table card to capture,
// null = discard onto the table), then flip. Caller validates.
function playCard(
  game: RpGame,
  who: "player" | "ai",
  card: number,
  target: number | null,
  events: RpEvent[],
) {
  const hand = who === "player" ? game.playerHand : game.aiHand;
  const idx = hand.indexOf(card);
  if (idx >= 0) hand.splice(idx, 1);
  if (target !== null) {
    game.table = game.table.filter((t) => t !== target);
    const pile = who === "player" ? game.playerCaptured : game.aiCaptured;
    pile.push(card, target);
    events.push({
      who, kind: "capture", cards: [card, target],
      points: redPoints(card) + redPoints(target),
    });
  } else {
    game.table.push(card);
    events.push({ who, kind: "discard", cards: [card], points: 0 });
  }
  flipStock(game, who, events);
}

// 對手 AI: greedy 紅點 capture with denial — capturing a red
// table card also removes what the player could take next turn,
// discarding a red card risks feeding the player, and face cards
// (match only their own rank) are worth spending while they can
// capture. Small jitter breaks ties so she is not perfectly
// predictable. Exported for the balance simulation.
export function chooseRpMove(
  hand: number[],
  table: number[],
  jitter = 1.5,
): { card: number; target: number | null } {
  let best: { card: number; target: number | null } | null = null;
  let bestScore = -Infinity;
  for (const card of hand) {
    const matches = table.filter((t) => rpMatch(card, t));
    const noise = Math.random() * jitter;
    if (matches.length > 0) {
      for (const target of matches) {
        const score =
          redPoints(card) + redPoints(target) * 1.35 +
          (cardRank(card) >= 10 ? 2 : 0) + noise;
        if (score > bestScore) { bestScore = score; best = { card, target }; }
      }
    } else {
      // Discard: prefer black low cards; a red card on the table
      // is a gift if the player holds its match.
      const score =
        -redPoints(card) * 0.85 -
        (cardRank(card) >= 10 ? 1.5 : 0) +
        noise;
      if (score > bestScore) { bestScore = score; best = { card, target: null }; }
    }
  }
  return best ?? { card: hand[0]!, target: null };
}

// Settlement (2027-01-02): more red points wins +50 coins;
// losing/drawing pays 0 and deducts nothing. Every game adds
// the opponent's affection, a win adds more.
export function settleRedPoint(game: RpGame): RpSettle {
  const playerPoints = capturedPoints(game.playerCaptured);
  const aiPoints = capturedPoints(game.aiCaptured);
  const diff = playerPoints - aiPoints;
  const outcome = diff > 0 ? "win" : diff === 0 ? "draw" : "lose";
  return {
    opponent: game.opponent,
    outcome,
    playerPoints, aiPoints, diff,
    coinReward: outcome === "win" ? RP_WIN_COINS : 0,
    legacyRefund: Math.max(0, game.legacyBet || 0),
    affectionGain: outcome === "win" ? RP_AFFECTION_WIN : RP_AFFECTION_PLAY,
  };
}

// One full round: the player's move (+flip), then — unless the
// game just ended — the opponent's move (+flip). Throws on an illegal
// move (card not in hand, target not matching / not on table,
// or a capture was available but no target was chosen... a
// player may still discard a matchable card on purpose, that is
// legal in 撿紅點 strategy, so only the target is validated).
export function playRedPoint(
  game: RpGame,
  card: number,
  target: number | null,
): { game: RpGame | null; events: RpEvent[]; settled: RpSettle | null } {
  if (!game.playerHand.includes(card)) {
    throw new Error("這張牌不在你的手牌裡喔！");
  }
  if (target !== null) {
    if (!game.table.includes(target)) {
      throw new Error("桌面上沒有這張牌喔！");
    }
    if (!rpMatch(card, target)) {
      throw new Error("這兩張湊不起來喔：點數相加要等於10，10/J/Q/K 要配同樣的牌。");
    }
  }
  const events: RpEvent[] = [];
  playCard(game, "player", card, target, events);
  if (game.playerHand.length === 0 && game.aiHand.length === 0) {
    return { game: null, events, settled: settleRedPoint(game) };
  }
  const ai = chooseRpMove(game.aiHand, game.table);
  playCard(game, "ai", ai.card, ai.target, events);
  if (game.playerHand.length === 0 && game.aiHand.length === 0) {
    return { game: null, events, settled: settleRedPoint(game) };
  }
  return { game, events, settled: null };
}

// Client view of an active game: AI hand and stock stay hidden
// (counts only); captured piles are public in 撿紅點.
export function rpGameForRoom(game: RpGame) {
  return {
    opponent: game.opponent,
    playerHand: [...game.playerHand],
    aiHandCount: game.aiHand.length,
    table: [...game.table],
    stockCount: game.stock.length,
    playerCaptured: [...game.playerCaptured],
    aiCaptured: [...game.aiCaptured],
    playerPoints: capturedPoints(game.playerCaptured),
    aiPoints: capturedPoints(game.aiCaptured),
  };
}

// Result lines spoken by the opponent (player win / draw /
// opponent win), in each member's voice.
export const RP_LINES: Record<RpOpponent, { win: string[]; draw: string[]; lose: string[] }> = {
  kita: {
    win: [
      "紅點撿得比我多，{name}贏啦！下次我會更認真撿的🎵",
      "漂亮，紅A都被你撿走了！✨",
    ],
    draw: ["紅點一樣多，平手！再來一局分勝負嗎？"],
    lose: [
      "嘿嘿，這局紅點我撿得比較多🎵 下一局換你！",
      "紅點大豐收！{name}也撿得很棒了，再試一次嘛✨",
    ],
  },
  bocchi: {
    win: [
      "嗚、紅點被撿走好多……{name}好厲害，我、我下次會努力的！",
      "輸、輸了……可是跟{name}打牌，很開心……",
    ],
    draw: ["一、一樣多……平手，太好了，不用分勝負……"],
    lose: [
      "我、我撿得比較多……！難得贏了，好開心……",
      "贏、贏了！？{name}，謝謝你陪我打牌……",
    ],
  },
  nijika: {
    win: [
      "哇，{name}撿得比我多！這局你贏啦，下次換我雪恥！",
      "輸給{name}了～紅A都被你撿走，漂亮！",
    ],
    draw: ["紅點一樣多，平手！再來一局分勝負吧！"],
    lose: [
      "嘿嘿，這局我撿得比較多！{name}再來一局嘛！",
      "我贏啦！{name}也撿得很棒，下一局繼續！",
    ],
  },
  ryo: {
    win: [
      "……輸了。紅點運不錯嘛，{name}。",
      "紅A被撿走了。……下次不會輸。",
    ],
    draw: ["一樣多。……平手，再來一局？"],
    lose: [
      "紅點大豐收。{name}，修行還不夠喔。",
      "我贏了。……再來一局，我等你。",
    ],
  },
};

// ---- persisted state (pet_state.poker_state JSON) -----------------

export interface PokerStats {
  plays: number;
  wins: number;
  wagered: number;
  paid: number;
}

export interface PokerState {
  bj: { hand: BjHand | null; stats: PokerStats; pushes: number; blackjacks: number };
  rp: { game: RpGame | null; stats: PokerStats; draws: number };
}

const emptyStats = (): PokerStats => ({ plays: 0, wins: 0, wagered: 0, paid: 0 });

export const EMPTY_POKER_STATE: PokerState = {
  bj: { hand: null, stats: emptyStats(), pushes: 0, blackjacks: 0 },
  rp: { game: null, stats: emptyStats(), draws: 0 },
};

const isCardList = (v: unknown): v is number[] =>
  Array.isArray(v) && v.every((c) => Number.isInteger(c) && c >= 0 && c < 52);

function parseStats(raw: unknown): PokerStats {
  if (!raw || typeof raw !== "object") return emptyStats();
  const s = raw as Partial<PokerStats>;
  const n = (v: unknown) => Math.max(0, Math.floor(typeof v === "number" ? v : 0));
  return { plays: n(s.plays), wins: n(s.wins), wagered: n(s.wagered), paid: n(s.paid) };
}

function parseBjHand(raw: unknown): BjHand | null {
  if (!raw || typeof raw !== "object") return null;
  const h = raw as Partial<BjHand>;
  if (
    typeof h.bet !== "number" || typeof h.totalBet !== "number" ||
    !isCardList(h.player) || !isCardList(h.dealer) || !isCardList(h.deck) ||
    h.player.length < 2 || h.dealer.length < 2
  ) return null;
  return {
    bet: h.bet, totalBet: h.totalBet,
    player: h.player, dealer: h.dealer, deck: h.deck,
    doubled: h.doubled === true,
  };
}

function parseRpGame(raw: unknown): RpGame | null {
  if (!raw || typeof raw !== "object") return null;
  const g = raw as Partial<RpGame> & { bet?: unknown };
  if (
    !isCardList(g.playerHand) || !isCardList(g.aiHand) ||
    !isCardList(g.table) || !isCardList(g.stock) ||
    !isCardList(g.playerCaptured) || !isCardList(g.aiCaptured)
  ) return null;
  // Games saved under the old betting rules have `bet` (already
  // deducted) and no opponent: they finish against 喜多 and the
  // bet is refunded at settlement via legacyBet.
  const legacyBet = typeof g.legacyBet === "number"
    ? Math.max(0, Math.floor(g.legacyBet))
    : typeof g.bet === "number" ? Math.max(0, Math.floor(g.bet)) : 0;
  return {
    opponent: RP_OPPONENTS.includes(g.opponent as RpOpponent)
      ? (g.opponent as RpOpponent) : "kita",
    legacyBet,
    playerHand: g.playerHand, aiHand: g.aiHand,
    table: g.table, stock: g.stock,
    playerCaptured: g.playerCaptured, aiCaptured: g.aiCaptured,
  };
}

export function parsePokerState(raw: string | null): PokerState {
  if (!raw) return structuredClone(EMPTY_POKER_STATE);
  try {
    const v = JSON.parse(raw) as Partial<PokerState>;
    const bj = (v.bj ?? {}) as Partial<PokerState["bj"]>;
    const rp = (v.rp ?? {}) as Partial<PokerState["rp"]>;
    const n = (x: unknown) => Math.max(0, Math.floor(typeof x === "number" ? x : 0));
    return {
      bj: {
        hand: parseBjHand(bj.hand),
        stats: parseStats(bj.stats),
        pushes: n(bj.pushes),
        blackjacks: n(bj.blackjacks),
      },
      rp: {
        game: parseRpGame(rp.game),
        stats: parseStats(rp.stats),
        draws: n(rp.draws),
      },
    };
  } catch {
    return structuredClone(EMPTY_POKER_STATE);
  }
}

export function pokerForRoom(state: PokerState) {
  return {
    bets: [...POKER_BETS],
    blackjack: {
      ...state.bj.stats,
      pushes: state.bj.pushes,
      blackjacks: state.bj.blackjacks,
      active: state.bj.hand ? bjHandForRoom(state.bj.hand) : null,
    },
    redpoint: {
      ...state.rp.stats,
      draws: state.rp.draws,
      active: state.rp.game ? rpGameForRoom(state.rp.game) : null,
    },
  };
}
