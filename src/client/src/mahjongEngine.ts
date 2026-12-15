// 日麻館 rules engine (2026-12-15): Japanese riichi mahjong,
// general rules （一般規則）, pure functions, no UI, no room
// currency. Tile kinds are 0..33: man 0-8, pin 9-17, sou 18-26,
// winds 27-30 （東南西北）, dragons 31-33 （白發中）. No red fives
// （赤寶牌なし). Kuitan ari, kiriage mangan, atamahane (single
// ron), double yakuman for kokushi 13-wait / suuankou tanki /
// daisuushi / junsei chuuren. Covered by mahjongEngine.test.ts.

export type MeldType = "chi" | "pon" | "minkan" | "ankan" | "kakan";

export interface Meld {
  type: MeldType;
  /** Tile kinds: chi = 3 sorted kinds, pon = 3 of a kind, kan = 4. */
  tiles: number[];
  /** Player index the called tile came from (undefined for ankan). */
  from?: number;
  /** The called tile kind (for display orientation). */
  calledTile?: number;
}

export const WIND_NAMES = ["東", "南", "西", "北"];
const NUM_KANJI = ["一", "二", "三", "四", "五", "六", "七", "八", "九"];
const HONOR_NAMES = ["東", "南", "西", "北", "白", "發", "中"];

export function tileName(t: number): string {
  if (t < 9) return `${NUM_KANJI[t]}萬`;
  if (t < 18) return `${NUM_KANJI[t - 9]}筒`;
  if (t < 27) return `${NUM_KANJI[t - 18]}索`;
  return HONOR_NAMES[t - 27] ?? "?";
}

export function isHonor(t: number): boolean {
  return t >= 27;
}
export function isTerminal(t: number): boolean {
  return t < 27 && (t % 9 === 0 || t % 9 === 8);
}
export function isTerminalOrHonor(t: number): boolean {
  return isHonor(t) || isTerminal(t);
}
export function isSimple(t: number): boolean {
  return !isTerminalOrHonor(t);
}
export function isDragon(t: number): boolean {
  return t >= 31;
}
export function isWind(t: number): boolean {
  return t >= 27 && t <= 30;
}
/** Green tiles for ryuuiisou: 2/3/4/6/8 sou + hatsu. */
export function isGreen(t: number): boolean {
  return t === 32 || [19, 20, 21, 23, 25].includes(t);
}

export function countsOf(tiles: number[]): number[] {
  const c = new Array<number>(34).fill(0);
  for (const t of tiles) c[t] = (c[t] ?? 0) + 1;
  return c;
}

export function tilesOfCounts(counts: number[]): number[] {
  const out: number[] = [];
  for (let t = 0; t < 34; t++) {
    for (let i = 0; i < (counts[t] ?? 0); i++) out.push(t);
  }
  return out;
}

/** Dora kind shown by an indicator tile. */
export function doraFromIndicator(ind: number): number {
  if (ind < 27) {
    const base = Math.floor(ind / 9) * 9;
    return base + ((ind - base + 1) % 9);
  }
  if (ind < 31) return 27 + ((ind - 27 + 1) % 4);
  return 31 + ((ind - 31 + 1) % 3);
}

export function isMenzen(melds: Meld[]): boolean {
  return melds.every((m) => m.type === "ankan");
}

// ---------------------------------------------------------------------
// Shanten
// ---------------------------------------------------------------------

const shantenCache = new Map<string, number>();

function shantenStandard(counts: number[], meldCount: number): number {
  const key = `${meldCount}|${counts.join(",")}`;
  const hit = shantenCache.get(key);
  if (hit !== undefined) return hit;
  const c = counts.slice();
  let best = 8;
  const dfs = (i0: number, mentsu: number, taatsu: number, pair: number) => {
    let i = i0;
    while (i < 34 && (c[i] ?? 0) === 0) i++;
    if (i >= 34) {
      const m = mentsu + meldCount;
      let t = taatsu;
      if (m + t > 4) t = 4 - m;
      const s = 8 - 2 * m - t - pair;
      if (s < best) best = s;
      return;
    }
    const ci = c[i] ?? 0;
    if (ci >= 3) {
      c[i] = ci - 3;
      dfs(i, mentsu + 1, taatsu, pair);
      c[i] = ci;
    }
    if (i < 27 && i % 9 <= 6 && (c[i + 1] ?? 0) > 0 && (c[i + 2] ?? 0) > 0) {
      c[i] = ci - 1; c[i + 1] = (c[i + 1] ?? 0) - 1; c[i + 2] = (c[i + 2] ?? 0) - 1;
      dfs(i, mentsu + 1, taatsu, pair);
      c[i] = ci; c[i + 1] = (c[i + 1] ?? 0) + 1; c[i + 2] = (c[i + 2] ?? 0) + 1;
    }
    if (ci >= 2) {
      if (pair === 0) {
        c[i] = ci - 2;
        dfs(i, mentsu, taatsu, 1);
        c[i] = ci;
      }
      c[i] = ci - 2;
      dfs(i, mentsu, taatsu + 1, pair);
      c[i] = ci;
    }
    if (i < 27 && i % 9 <= 7 && (c[i + 1] ?? 0) > 0) {
      c[i] = ci - 1; c[i + 1] = (c[i + 1] ?? 0) - 1;
      dfs(i, mentsu, taatsu + 1, pair);
      c[i] = ci; c[i + 1] = (c[i + 1] ?? 0) + 1;
    }
    if (i < 27 && i % 9 <= 6 && (c[i + 2] ?? 0) > 0) {
      c[i] = ci - 1; c[i + 2] = (c[i + 2] ?? 0) - 1;
      dfs(i, mentsu, taatsu + 1, pair);
      c[i] = ci; c[i + 2] = (c[i + 2] ?? 0) + 1;
    }
    c[i] = ci - 1;
    dfs(i, mentsu, taatsu, pair);
    c[i] = ci;
  };
  dfs(0, 0, 0, 0);
  if (shantenCache.size > 300000) shantenCache.clear();
  shantenCache.set(key, best);
  return best;
}

const ORPHANS = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];

function shantenChiitoi(counts: number[]): number {
  let pairs = 0;
  let distinct = 0;
  for (let t = 0; t < 34; t++) {
    const n = counts[t] ?? 0;
    if (n > 0) distinct++;
    if (n >= 2) pairs++;
  }
  return 6 - pairs + Math.max(0, 7 - distinct);
}

function shantenKokushi(counts: number[]): number {
  let distinct = 0;
  let pair = 0;
  for (const t of ORPHANS) {
    const n = counts[t] ?? 0;
    if (n > 0) distinct++;
    if (n >= 2) pair = 1;
  }
  return 13 - distinct - pair;
}

/**
 * Shanten of a concealed hand (13 tiles, or 14 after a draw where
 * -1 means a winning shape). meldCount = number of melds (kan
 * counts as one meld).
 */
export function shanten(counts: number[], meldCount: number): number {
  let s = shantenStandard(counts, meldCount);
  if (meldCount === 0) {
    s = Math.min(s, shantenChiitoi(counts), shantenKokushi(counts));
  }
  return s;
}

/** Tile kinds that could possibly interact with this hand. */
function candidateKinds(counts: number[], meldCount: number): number[] {
  const set = new Set<number>();
  for (let t = 0; t < 34; t++) {
    if ((counts[t] ?? 0) === 0) continue;
    set.add(t);
    if (t < 27) {
      const base = Math.floor(t / 9) * 9;
      for (const d of [-2, -1, 1, 2]) {
        const n = t + d;
        if (n >= base && n < base + 9) set.add(n);
      }
    }
  }
  if (meldCount === 0) for (const t of ORPHANS) set.add(t);
  return [...set].sort((a, b) => a - b);
}

/**
 * Ukeire of a 13-tile hand: kinds that reduce shanten, with the
 * number of copies still unseen (visibleCounts = all tiles the
 * player can see, including their own hand and rivers/melds).
 */
export function ukeire(
  counts: number[],
  meldCount: number,
  visibleCounts: number[],
): { tiles: number[]; total: number } {
  const cur = shanten(counts, meldCount);
  const tiles: number[] = [];
  let total = 0;
  for (const t of candidateKinds(counts, meldCount)) {
    const remaining = 4 - (visibleCounts[t] ?? 0);
    if (remaining <= 0) continue;
    counts[t] = (counts[t] ?? 0) + 1;
    const s = shanten(counts, meldCount);
    counts[t] = (counts[t] ?? 0) - 1;
    if (s < cur) {
      tiles.push(t);
      total += remaining;
    }
  }
  return { tiles, total };
}

/** Winning-shape wait kinds of a 13-tile hand (yaku not checked). */
export function waitTiles(counts: number[], meldCount: number): number[] {
  if (shanten(counts, meldCount) !== 0) return [];
  const out: number[] = [];
  for (const t of candidateKinds(counts, meldCount)) {
    if ((counts[t] ?? 0) >= 4) continue;
    counts[t] = (counts[t] ?? 0) + 1;
    if (shanten(counts, meldCount) === -1) out.push(t);
    counts[t] = (counts[t] ?? 0) - 1;
  }
  return out;
}

export function isTenpai(counts: number[], meldCount: number): boolean {
  return shanten(counts, meldCount) === 0;
}

// ---------------------------------------------------------------------
// Win evaluation: yaku, fu, points
// ---------------------------------------------------------------------

export interface WinContext {
  /** Seat wind kind 27..30. */
  seatWind: number;
  /** Round wind kind (27 = East for tonpuu-sen). */
  roundWind: number;
  riichi: boolean;
  doubleRiichi: boolean;
  ippatsu: boolean;
  tsumo: boolean;
  rinshan: boolean;
  chankan: boolean;
  haitei: boolean;
  houtei: boolean;
  tenhou: boolean;
  chiihou: boolean;
  /** Revealed dora indicator kinds. */
  doraIndicators: number[];
  /** Ura dora indicator kinds (counted only when riichi). */
  uraIndicators: number[];
}

export interface YakuEntry {
  name: string;
  han: number;
  yakuman?: boolean;
}

export interface WinResult {
  yaku: YakuEntry[];
  /** Total han including dora (0 when yakuman). */
  han: number;
  fu: number;
  /** Yakuman multiple (0 = not yakuman). */
  yakuman: number;
  dora: number;
  uraDora: number;
  /** Base payments excluding honba/kyotaku. */
  ronPoints: number;
  /** Tsumo: dealer pays this, non-dealers pay tsumoOther. */
  tsumoDealerPays: number;
  tsumoOtherPays: number;
  /** Total gained from other players, excluding honba/kyotaku. */
  totalPoints: number;
  limitName: string | null;
}

interface SetInfo {
  type: "seq" | "trip" | "quad";
  /** Lowest kind for seq, the kind for trip/quad. */
  tile: number;
  concealed: boolean;
}

type WaitType = "tanki" | "ryanmen" | "kanchan" | "penchan" | "shanpon";

interface Candidate {
  form: "standard" | "chiitoi" | "kokushi";
  pair: number;
  sets: SetInfo[];
  wait: WaitType;
}

function meldSets(melds: Meld[]): SetInfo[] {
  return melds.map((m) => {
    if (m.type === "chi") {
      return { type: "seq" as const, tile: Math.min(...m.tiles), concealed: false };
    }
    if (m.type === "pon") {
      return { type: "trip" as const, tile: m.tiles[0] ?? 0, concealed: false };
    }
    return {
      type: "quad" as const,
      tile: m.tiles[0] ?? 0,
      concealed: m.type === "ankan",
    };
  });
}

/** All standard-form decompositions of concealed counts (14-3*melds tiles). */
function decompositions(counts: number[], melds: Meld[]): { pair: number; sets: SetInfo[] }[] {
  const need = 4 - melds.length;
  const out: { pair: number; sets: SetInfo[] }[] = [];
  const c = counts.slice();
  const extract = (sets: SetInfo[], pair: number) => {
    let i = 0;
    while (i < 34 && (c[i] ?? 0) === 0) i++;
    if (i >= 34) {
      if (sets.length === need) out.push({ pair, sets: [...sets] });
      return;
    }
    if (sets.length >= need) return;
    const ci = c[i] ?? 0;
    if (ci >= 3) {
      c[i] = ci - 3;
      sets.push({ type: "trip", tile: i, concealed: true });
      extract(sets, pair);
      sets.pop();
      c[i] = ci;
    }
    if (i < 27 && i % 9 <= 6 && (c[i + 1] ?? 0) > 0 && (c[i + 2] ?? 0) > 0) {
      c[i] = ci - 1; c[i + 1] = (c[i + 1] ?? 0) - 1; c[i + 2] = (c[i + 2] ?? 0) - 1;
      sets.push({ type: "seq", tile: i, concealed: true });
      extract(sets, pair);
      sets.pop();
      c[i] = ci; c[i + 1] = (c[i + 1] ?? 0) + 1; c[i + 2] = (c[i + 2] ?? 0) + 1;
    }
  };
  for (let p = 0; p < 34; p++) {
    if ((c[p] ?? 0) >= 2) {
      c[p] = (c[p] ?? 0) - 2;
      extract([], p);
      c[p] = (c[p] ?? 0) + 2;
    }
  }
  return out;
}

function isChiitoiShape(counts: number[], melds: Meld[]): boolean {
  if (melds.length > 0) return false;
  let pairs = 0;
  for (let t = 0; t < 34; t++) {
    const n = counts[t] ?? 0;
    if (n === 2) pairs++;
    else if (n !== 0) return false;
  }
  return pairs === 7;
}

function isKokushiShape(counts: number[], melds: Meld[]): boolean {
  if (melds.length > 0) return false;
  let total = 0;
  for (let t = 0; t < 34; t++) {
    const n = counts[t] ?? 0;
    total += n;
    if (n > 0 && !ORPHANS.includes(t)) return false;
  }
  if (total !== 14) return false;
  return ORPHANS.every((t) => (counts[t] ?? 0) >= 1);
}

export function isWinningShape(counts: number[], melds: Meld[]): boolean {
  return (
    isKokushiShape(counts, melds) ||
    isChiitoiShape(counts, melds) ||
    decompositions(counts, melds).length > 0
  );
}

function setTiles(s: SetInfo): number[] {
  if (s.type === "seq") return [s.tile, s.tile + 1, s.tile + 2];
  if (s.type === "trip") return [s.tile, s.tile, s.tile];
  return [s.tile, s.tile, s.tile, s.tile];
}

function ceil100(n: number): number {
  return Math.ceil(n / 100) * 100;
}

export function limitNameFor(han: number, fu: number, yakuman: number): string | null {
  if (yakuman >= 2) return `${yakuman}倍役滿`;
  if (yakuman === 1) return "役滿";
  if (han >= 13) return "役滿";
  if (han >= 11) return "三倍滿";
  if (han >= 8) return "倍滿";
  if (han >= 6) return "跳滿";
  if (han >= 5) return "滿貫";
  if (han === 4 && fu >= 30) return "滿貫"; // kiriage
  if (han === 3 && fu >= 60) return "滿貫"; // kiriage
  return null;
}

/**
 * Points for han/fu. Kiriage mangan applies (4 han 30 fu and
 * 3 han 60 fu count as mangan). Returns base payments.
 */
export function calcPoints(
  han: number,
  fu: number,
  yakuman: number,
  isDealer: boolean,
  tsumo: boolean,
): { ronPoints: number; tsumoDealerPays: number; tsumoOtherPays: number; totalPoints: number } {
  let base: number;
  if (yakuman > 0 || han >= 13) base = 8000 * Math.max(1, yakuman);
  else if (han >= 11) base = 6000;
  else if (han >= 8) base = 4000;
  else if (han >= 6) base = 3000;
  else if (han >= 5) base = 2000;
  else if (han === 4 && fu >= 30) base = 2000; // kiriage at 30 fu
  else if (han === 3 && fu >= 60) base = 2000; // kiriage at 60 fu
  else base = Math.min(2000, fu * 2 ** (2 + han));

  if (!tsumo) {
    const ronPoints = ceil100(base * (isDealer ? 6 : 4));
    return { ronPoints, tsumoDealerPays: 0, tsumoOtherPays: 0, totalPoints: ronPoints };
  }
  if (isDealer) {
    const each = ceil100(base * 2);
    return { ronPoints: 0, tsumoDealerPays: each, tsumoOtherPays: each, totalPoints: each * 3 };
  }
  const dealerPays = ceil100(base * 2);
  const otherPays = ceil100(base);
  return {
    ronPoints: 0,
    tsumoDealerPays: dealerPays,
    tsumoOtherPays: otherPays,
    totalPoints: dealerPays + otherPays * 2,
  };
}

interface ScoredCandidate {
  yaku: YakuEntry[];
  hanNoDora: number;
  yakuman: number;
  fu: number;
}

function scoreCandidate(
  cand: Candidate,
  counts: number[],
  melds: Meld[],
  winTile: number,
  ctx: WinContext,
  allCounts: number[],
): ScoredCandidate | null {
  const menzen = isMenzen(melds);
  const yaku: YakuEntry[] = [];
  let yakuman = 0;
  const add = (name: string, han: number) => yaku.push({ name, han });
  const addYakuman = (name: string, mult: number) => {
    yaku.push({ name, han: 0, yakuman: true });
    yakuman += mult;
  };

  const allTiles = tilesOfCounts(allCounts);
  const sets = cand.sets;
  const seqs = sets.filter((s) => s.type === "seq");
  const trips = sets.filter((s) => s.type !== "seq");
  const concealedTrips = trips.filter((s) => s.concealed);
  const kans = sets.filter((s) => s.type === "quad");

  // --- Yakuman shape checks first ---
  if (ctx.tenhou) addYakuman("天和", 1);
  if (ctx.chiihou) addYakuman("地和", 1);

  if (cand.form === "kokushi") {
    const thirteenWait = (counts[winTile] ?? 0) === 2;
    addYakuman(thirteenWait ? "國士無雙十三面" : "國士無雙", thirteenWait ? 2 : 1);
  }

  const allHonors = allTiles.every(isHonor);
  const allTerminals = allTiles.every(isTerminal);
  const allTerminalOrHonor = allTiles.every(isTerminalOrHonor);
  const allGreen = allTiles.every(isGreen);
  const suitsUsed = new Set(allTiles.filter((t) => t < 27).map((t) => Math.floor(t / 9)));
  const hasHonor = allTiles.some(isHonor);

  if (cand.form === "standard") {
    if (concealedTrips.length === 4) {
      const tanki = cand.wait === "tanki";
      addYakuman(tanki ? "四暗刻單騎" : "四暗刻", tanki ? 2 : 1);
    }
    const dragonTrips = trips.filter((s) => isDragon(s.tile)).length;
    if (dragonTrips === 3) addYakuman("大三元", 1);
    const windTrips = trips.filter((s) => isWind(s.tile)).length;
    if (windTrips === 4) addYakuman("大四喜", 2);
    else if (windTrips === 3 && isWind(cand.pair)) addYakuman("小四喜", 1);
    if (kans.length === 4) addYakuman("四槓子", 1);
    // Chuuren poutou: menzen, one suit, 1112345678999 + one more.
    if (menzen && suitsUsed.size === 1 && !hasHonor) {
      const suit = [...suitsUsed][0] ?? 0;
      const base = suit * 9;
      const pattern = [3, 1, 1, 1, 1, 1, 1, 1, 3];
      const ok = pattern.every((need, i) => (allCounts[base + i] ?? 0) >= need);
      if (ok) {
        const before = allCounts.slice();
        before[winTile] = (before[winTile] ?? 0) - 1;
        const junsei = pattern.every((need, i) => (before[base + i] ?? 0) === need);
        addYakuman(junsei ? "純正九蓮寶燈" : "九蓮寶燈", junsei ? 2 : 1);
      }
    }
  }
  if (allHonors) addYakuman("字一色", 1);
  if (allTerminals) addYakuman("清老頭", 1);
  if (allGreen) addYakuman("綠一色", 1);

  if (yakuman > 0) {
    return { yaku, hanNoDora: 0, yakuman, fu: 0 };
  }

  // --- Context yaku ---
  if (ctx.doubleRiichi) add("雙立直", 2);
  else if (ctx.riichi) add("立直", 1);
  if (ctx.ippatsu && (ctx.riichi || ctx.doubleRiichi)) add("一發", 1);
  if (ctx.tsumo && menzen) add("門清自摸", 1);
  if (ctx.rinshan) add("嶺上開花", 1);
  if (ctx.chankan) add("搶槓", 1);
  if (ctx.haitei) add("海底撈月", 1);
  if (ctx.houtei) add("河底撈魚", 1);

  // --- Shape yaku ---
  if (cand.form === "chiitoi") {
    add("七對子", 2);
    if (allTiles.every(isSimple)) add("斷么九", 1);
    if (allTerminalOrHonor) add("混老頭", 2);
    if (suitsUsed.size === 1 && hasHonor) add("混一色", 3);
    if (suitsUsed.size === 1 && !hasHonor) add("清一色", 6);
    return finish(yaku, 25);
  }

  // Standard form from here.
  const pairIsYakuhai =
    isDragon(cand.pair) || cand.pair === ctx.seatWind || cand.pair === ctx.roundWind;
  const isPinfu =
    menzen && seqs.length === 4 && !pairIsYakuhai && cand.wait === "ryanmen";
  if (isPinfu) add("平和", 1);
  if (allTiles.every(isSimple)) add("斷么九", 1);

  // Yakuhai pon/kan.
  for (const s of trips) {
    if (isDragon(s.tile)) add(`役牌 ${tileName(s.tile)}`, 1);
    else if (s.tile === ctx.seatWind && s.tile === ctx.roundWind) {
      add(`役牌 連風${tileName(s.tile)}`, 2);
    } else if (s.tile === ctx.seatWind) add(`役牌 自風${tileName(s.tile)}`, 1);
    else if (s.tile === ctx.roundWind) add(`役牌 場風${tileName(s.tile)}`, 1);
  }

  // Iipeikou / ryanpeikou (menzen only).
  if (menzen) {
    const seqKeys = seqs.map((s) => s.tile).sort((a, b) => a - b);
    let pairsOfSeq = 0;
    for (let i = 0; i + 1 < seqKeys.length; i++) {
      if (seqKeys[i] === seqKeys[i + 1]) {
        pairsOfSeq++;
        i++;
      }
    }
    if (pairsOfSeq === 2) add("二盃口", 3);
    else if (pairsOfSeq === 1) add("一盃口", 1);
  }

  // Sanshoku doujun / doukou.
  const seqStarts = new Set(seqs.map((s) => s.tile));
  for (let n = 0; n <= 6; n++) {
    if (seqStarts.has(n) && seqStarts.has(n + 9) && seqStarts.has(n + 18)) {
      add("三色同順", menzen ? 2 : 1);
      break;
    }
  }
  const tripTiles = new Set(trips.map((s) => s.tile));
  for (let n = 0; n < 9; n++) {
    if (tripTiles.has(n) && tripTiles.has(n + 9) && tripTiles.has(n + 18)) {
      add("三色同刻", 2);
      break;
    }
  }
  // Ittsuu.
  for (let suit = 0; suit < 3; suit++) {
    const b = suit * 9;
    if (seqStarts.has(b) && seqStarts.has(b + 3) && seqStarts.has(b + 6)) {
      add("一氣通貫", menzen ? 2 : 1);
      break;
    }
  }

  const everySetTerminalOrHonor =
    sets.every((s) => setTiles(s).some(isTerminalOrHonor)) &&
    isTerminalOrHonor(cand.pair);
  if (seqs.length === 0 && allTerminalOrHonor) {
    add("混老頭", 2);
  } else if (everySetTerminalOrHonor && seqs.length > 0) {
    if (hasHonor) add("混全帶么九", menzen ? 2 : 1);
    else add("純全帶么九", menzen ? 3 : 2);
  }

  if (trips.length === 4) add("對對和", 2);
  if (concealedTrips.length === 3) add("三暗刻", 2);
  if (kans.length === 3) add("三槓子", 2);

  const dragonTrips = trips.filter((s) => isDragon(s.tile)).length;
  if (dragonTrips === 2 && isDragon(cand.pair)) add("小三元", 2);

  if (suitsUsed.size === 1 && hasHonor) add("混一色", menzen ? 3 : 2);
  if (suitsUsed.size === 1 && !hasHonor) add("清一色", menzen ? 6 : 5);

  // --- Fu ---
  let fu: number;
  if (isPinfu && ctx.tsumo) {
    fu = 20;
  } else {
    fu = 20;
    if (menzen && !ctx.tsumo) fu += 10;
    if (ctx.tsumo) fu += 2;
    for (const s of trips) {
      const baseFu = isTerminalOrHonor(s.tile) ? 4 : 2;
      fu += baseFu * (s.concealed ? 2 : 1) * (s.type === "quad" ? 4 : 1);
    }
    if (isDragon(cand.pair)) fu += 2;
    if (cand.pair === ctx.seatWind) fu += 2;
    if (cand.pair === ctx.roundWind) fu += 2;
    if (cand.wait === "tanki" || cand.wait === "kanchan" || cand.wait === "penchan") {
      fu += 2;
    }
    fu = Math.ceil(fu / 10) * 10;
    if (fu === 20) fu = 30; // open pinfu-form ron
  }
  return finish(yaku, fu);

  function finish(list: YakuEntry[], fuValue: number): ScoredCandidate | null {
    const hanNoDora = list.reduce((sum, y) => sum + y.han, 0);
    if (hanNoDora === 0) return null; // dora alone is not a yaku
    return { yaku: list, hanNoDora, yakuman: 0, fu: fuValue };
  }
}

/**
 * Evaluate a winning hand. `counts` = concealed tiles including
 * the winning tile; melds separate. Returns null when the shape
 * does not win or has no yaku.
 */
export function evaluateWin(
  counts: number[],
  melds: Meld[],
  winTile: number,
  ctx: WinContext,
): WinResult | null {
  const allCounts = counts.slice();
  for (const m of melds) for (const t of m.tiles) allCounts[t] = (allCounts[t] ?? 0) + 1;

  const candidates: Candidate[] = [];
  if (isKokushiShape(counts, melds)) {
    candidates.push({ form: "kokushi", pair: winTile, sets: [], wait: "tanki" });
  }
  if (isChiitoiShape(counts, melds)) {
    candidates.push({ form: "chiitoi", pair: winTile, sets: [], wait: "tanki" });
  }
  const mSets = meldSets(melds);
  const seen = new Set<string>();
  for (const decomp of decompositions(counts, melds)) {
    const concealedSets = decomp.sets;
    const interpretations: { wait: WaitType; sets: SetInfo[] }[] = [];
    if (decomp.pair === winTile) {
      interpretations.push({ wait: "tanki", sets: [...mSets, ...concealedSets] });
    }
    concealedSets.forEach((s, idx) => {
      if (s.type === "seq" && winTile >= s.tile && winTile <= s.tile + 2) {
        const pos = winTile - s.tile;
        let wait: WaitType;
        if (pos === 1) wait = "kanchan";
        else if (pos === 0) wait = s.tile % 9 === 6 ? "penchan" : "ryanmen";
        else wait = s.tile % 9 === 0 ? "penchan" : "ryanmen";
        interpretations.push({ wait, sets: [...mSets, ...concealedSets] });
      } else if (s.type === "trip" && s.tile === winTile) {
        const sets = concealedSets.map((x, j) =>
          j === idx && !ctx.tsumo ? { ...x, concealed: false } : x,
        );
        interpretations.push({ wait: "shanpon", sets: [...mSets, ...sets] });
      }
    });
    for (const interp of interpretations) {
      const key = JSON.stringify([
        decomp.pair,
        interp.wait,
        interp.sets.map((s) => `${s.type}${s.tile}${s.concealed ? "c" : "o"}`).sort(),
      ]);
      if (seen.has(key)) continue;
      seen.add(key);
      candidates.push({
        form: "standard",
        pair: decomp.pair,
        sets: interp.sets,
        wait: interp.wait,
      });
    }
  }

  // Dealer is the East seat in tonpuu-sen.
  const dealer = ctx.seatWind === 27;

  let best: WinResult | null = null;
  for (const cand of candidates) {
    const scored = scoreCandidate(cand, counts, melds, winTile, ctx, allCounts);
    if (!scored) continue;
    let dora = 0;
    let uraDora = 0;
    if (scored.yakuman === 0) {
      for (const ind of ctx.doraIndicators) dora += allCounts[doraFromIndicator(ind)] ?? 0;
      if (ctx.riichi || ctx.doubleRiichi) {
        for (const ind of ctx.uraIndicators) {
          uraDora += allCounts[doraFromIndicator(ind)] ?? 0;
        }
      }
    }
    const han = scored.yakuman > 0 ? 0 : scored.hanNoDora + dora + uraDora;
    const points = calcPoints(han, scored.fu, scored.yakuman, dealer, ctx.tsumo);
    const yakuList = [...scored.yaku];
    if (dora > 0) yakuList.push({ name: "寶牌", han: dora });
    if (uraDora > 0) yakuList.push({ name: "裏寶牌", han: uraDora });
    const result: WinResult = {
      yaku: yakuList,
      han,
      fu: scored.fu,
      yakuman: scored.yakuman,
      dora,
      uraDora,
      ...points,
      limitName: limitNameFor(han, scored.fu, scored.yakuman),
    };
    if (
      !best ||
      result.totalPoints > best.totalPoints ||
      (result.totalPoints === best.totalPoints && result.han > best.han)
    ) {
      best = result;
    }
  }
  return best;
}
