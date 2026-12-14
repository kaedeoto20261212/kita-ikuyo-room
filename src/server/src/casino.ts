// 結束樂團老虎機＋刮刮樂 — pure-entertainment coin games linked to
// the room's coins. Wins/losses nudge 精神/心情 (handled in
// actions.ts); losing everything is fine, coins never go negative.
// Slot odds were re-tuned by simulation 2026-12-12 night per user
// (49% → 33% → still felt too generous): hit rate ≈3.7% per spin,
// RTP ≈79% — rare but chunky, like a real hall machine. On
// 2026-12-13 the user asked for both machines' overall win rate
// doubled with prize amounts unchanged: slot hit rate ≈3.7% →
// ≈7.4% (extra hits loaded onto the 鼓棒/星星 pair 小役 and the
// guitar scatter, RTP ≈89% — a flat doubling of every win would
// push RTP well past 100%), and 刮刮樂 ≈21.2% → ≈42.4% (see
// scratch section). Later the same day the user asked for the
// slot hit rate doubled once more, ≈7.4% → ≈14.8%, prizes still
// unchanged (see reel weights below; RTP ≈94.5%, still under
// 100% so it cannot be farmed). 刮刮樂 replaced 柏青哥 on
// 2026-12-13 (user request): 10 coins a ticket.
//
// 老虎機： 3 reels × 3 rows, 5 paylines （上/中/下/斜×2), bet is the
// total across lines. Symbols: 7 / 喜多 / 小孤獨 / 虹夏 / 涼 / 吉他
// (scatter) / 貝斯 / 鼓棒 / 麥克風 / 星星, plus blank cells on the
// strip like a real reel (blanks pay nothing). Paytable amounts
// are unchanged from the ≈3.7% era; the 2026-12-13 doubling is
// done purely with reel weights (see below). 777 pays ×777; 喜多
// triple ×350. 3+ guitars anywhere → 8 free
// spins at ×2 (retrigger +5). 777 on a line is the jackpot
// celebration (four pixel dancers, drawn in casinoUi.tsx).
//
export const SLOT_BETS = [5, 10, 25, 50, 100] as const;

export const SLOT_SYMBOLS = [
  "seven", "kita", "bocchi", "nijika", "ryo",
  "guitar", "bass", "sticks", "mic", "star", "blank",
] as const;
export type SlotSymbol = (typeof SLOT_SYMBOLS)[number];

// Reel weights (same strip every reel/cell) and line-bet multipliers.
// 2026-12-13 retune, overall hit rate doubled ≈3.7% → ≈7.4% with
// the paytable untouched: the pair-paying small symbols （鼓棒/星星）
// go weight 1 → 3 each (pair 小役 becomes the main extra hit), 吉他
// scatter 4 → 5 (free spins ≈1.0% → ≈1.6%), 貝斯/麥克風 7 → 8,
// 小孤獨/虹夏/涼 7 → 6, blanks 27 → 26 of 79 strip slots. Big
// triples get very slightly rarer by dilution, so RTP lands ≈89%
// including free spins instead of the >100% a flat doubling of
// every win type would give. Verified by simulation of the shipped
// spinSlot (see DATA-PLAN.md).
// Later the same day the hit rate was doubled again, ≈7.4% →
// ≈14.8%, paytable still untouched: 鼓棒/星星 3 → 7 each (pair
// 小役 carries almost all the extra hits), 喜多 6 → 5, 貝斯/麥克風
// 8 → 7, blanks 26 → 38 of 96 strip slots. The added blanks dilute
// the expensive triples and the guitar scatter (free-spin trigger
// ≈1.6% → ≈0.9%), which is what keeps RTP at ≈94.5% analytic
// (session simulation ≈95%) instead of the >100% a flat doubling
// of every win would give — still a house edge, no coin farming.
// Verified by 2M-spin simulation: hit (paid win or free-spin
// trigger) 14.69% vs 7.32% for the previous weights (see
// DATA-PLAN.md).
const SLOT_WEIGHTS = [2, 5, 6, 6, 6, 5, 7, 7, 7, 7, 38];
const SLOT_PAY3 = [777, 350, 175, 120, 120, 220, 82, 300, 72, 250, 0];
// Pair pays only for the two small symbols （鼓棒/星星 = 小役）.
const SLOT_PAY2 = [0, 0, 0, 0, 0, 0, 0, 12, 0, 12, 0];
// The paytable shown to the player omits the blank cell.
export const SLOT_PAYTABLE: { symbol: SlotSymbol; pay3: number; pay2: number }[] =
  SLOT_SYMBOLS.filter((symbol) => symbol !== "blank").map((symbol) => {
    const i = SLOT_SYMBOLS.indexOf(symbol);
    return { symbol, pay3: SLOT_PAY3[i] ?? 0, pay2: SLOT_PAY2[i] ?? 0 };
  });

// Paylines as [row on reel0, row on reel1, row on reel2].
const SLOT_LINES: [number, number, number][] = [
  [0, 0, 0], [1, 1, 1], [2, 2, 2], [0, 1, 2], [2, 1, 0],
];

export interface SlotWinLine {
  line: number;
  symbol: SlotSymbol;
  count: number; // 2 or 3
  pay: number; // coins
}

export interface SlotOutcome {
  grid: SlotSymbol[][]; // [reel][row]
  winLines: SlotWinLine[];
  win: number; // coins paid this spin
  guitars: number; // scatter count
  jackpot777: boolean;
  reach: boolean; // first two reels center both 7/喜多 → slow-mo third reel
}

function drawSymbol(): number {
  const total = SLOT_WEIGHTS.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < SLOT_WEIGHTS.length; i++) {
    r -= SLOT_WEIGHTS[i] ?? 0;
    if (r < 0) return i;
  }
  return SLOT_WEIGHTS.length - 1;
}

// One spin. lineBet = total bet / 5; multiplier is 2 during free spins.
export function spinSlot(lineBet: number, multiplier: number): SlotOutcome {
  const cells: number[][] = [0, 1, 2].map(() => [drawSymbol(), drawSymbol(), drawSymbol()]);
  const winLines: SlotWinLine[] = [];
  let win = 0;
  SLOT_LINES.forEach((rows, line) => {
    const a = cells[0]?.[rows[0]] ?? 0;
    const b = cells[1]?.[rows[1]] ?? 0;
    const c = cells[2]?.[rows[2]] ?? 0;
    if (a === b && b === c) {
      const pay = (SLOT_PAY3[a] ?? 0) * lineBet * multiplier;
      if (pay > 0) { // blank triples pay nothing and are not a win
        win += pay;
        winLines.push({ line, symbol: SLOT_SYMBOLS[a] ?? "star", count: 3, pay });
      }
    } else if (a === b || b === c || a === c) {
      const s = a === b ? a : b === c ? b : a;
      const base = SLOT_PAY2[s] ?? 0;
      if (base > 0) {
        const pay = base * lineBet * multiplier;
        win += pay;
        winLines.push({ line, symbol: SLOT_SYMBOLS[s] ?? "star", count: 2, pay });
      }
    }
  });
  const flat = cells.flat();
  const guitars = flat.filter((x) => x === 5).length;
  const jackpot777 = winLines.some((w) => w.symbol === "seven" && w.count === 3);
  const c0 = cells[0]?.[1] ?? -1;
  const c1 = cells[1]?.[1] ?? -1;
  const reach = c0 === c1 && (c0 === 0 || c0 === 1);
  return {
    grid: cells.map((reel) => reel.map((i) => SLOT_SYMBOLS[i] ?? "star")),
    winLines,
    win,
    guitars,
    jackpot777,
    reach,
  };
}

// Kita's reactions, by result flavour.
export const SLOT_LINES_WIN = [
  "中了中了！轉輪停得剛剛好，閃閃發亮！✨",
  "連線啦！這台老虎機今天心情很好喔🎰",
  "哇，圖案排得整整齊齊，看著就開心！",
];
export const SLOT_LINES_BIG = [
  "大獎！！！全場都在看我們，演唱會等級的慶祝啦🎉",
  "這是……傳說中的大連線！玄音的手氣太強了！",
];
export const SLOT_LINES_FREE = [
  "吉他三把！免費旋轉開始，陪你轉到開心為止🎸",
  "Bonus 來了！免費旋轉中獎金還翻倍喔✨",
];
export const SLOT_LINES_LOSE = [
  "差一點點……下一次轉輪會站在我們這邊的！",
  "沒中也沒關係，玩得開心最重要，休息一下再來🎵",
  "嗚，轉輪好調皮。再試一次嘛？",
];

// ---- 刮刮樂 (2026-12-13, replaces 柏青哥) ----------------------------
// 10 coins a ticket (was 50; prizes scaled to 1/5 the same day,
// probabilities unchanged), room-coin linked. Ticket format follows common
// Taiwan / overseas scratch-card design （台彩大面額多遊戲區 + US
// instant-win symbol + multiplier area): one ticket carries four
// play areas under a single scratch coating —
//   A 對號碼： 2 lucky numbers vs your 6 numbers, each with a prize
//      printed under it; matching numbers win their prizes (additive).
//   B 圖案區： 3×3 symbol grid. Any straight line of 3 identical
//      symbols wins the printed 連線獎金 (bingo-style), and finding
//      3+ of the theme's target symbol wins the printed 找圖案獎金.
//   C 獎金區： an instant-win cell — scratch a 金幣 to win its prize —
//      plus a 倍數 cell (×1/×2/×5/×10) multiplying the ticket total.
// Like a real printed ticket the prize is decided first (tier table
// below), then the face is constructed so the areas sum exactly to
// basePrize and basePrize × multiplier = payout; losing faces are
// built with near-misses (number ±1, two target symbols, a ×10
// multiplier with nothing to multiply). Re-tuned 2026-12-13 per
// user: 頭獎 lowered 20,000 → 10,000 coins and made rarer
// (1/≈3,333 → 1/5,000 tickets), and every other tier trimmed a
// little too, so the any-prize rate drops ≈11.8% → ≈10.6% and the
// long-run RTP ≈77% → ≈64%. Later the same day the ticket went
// 50 → 10 coins with every prize scaled to exactly 1/5 （頭獎
// 10,000 → 2,000) and probabilities untouched, so the any-prize
// rate stays ≈10.6%, 頭獎 stays 1/5,000 and RTP stays ≈64%
// (exact tier math: Σp = 0.1061, EV = 6.43 coins on a 10-coin
// ticket). Later still (2026-12-13) the user asked for the
// overall win rate doubled: every tier's probability rises, with
// most of the extra mass on the small prizes (and 頭獎 itself
// doubled to 1/2,500) so the any-prize rate goes ≈10.6% →
// ≈21.2% (Σp = 0.2120) while RTP lands ≈88% (EV = 8.78 on a
// 10-coin ticket) instead of the >100% a flat doubling of every
// tier would give. Later the same day the user asked for the
// overall win rate doubled again, ≈21.2% → ≈42.4%, prizes still
// unchanged: with RTP already ≈88%, doubling hits at the same
// prize amounts forces the average prize down, so almost all the
// extra mass goes to the 10-coin tier (12.6% → 33.9%, i.e. mostly
// money-back wins) and the 20-coin tier (4.2% → 5.0%), the mid/big
// tiers trim (40: 2.2% → 2.0%, 100: 1.15% → 0.80%,
// 200: 0.60% → 0.40%, 500: 0.29% → 0.18%, 1,000: 0.12% → 0.08%)
// and 頭獎 stays 1/2,500; the profit-win rate (>10 coins) stays
// ≈8.5%, about where it was. Any-prize rate Σp = 0.4240 = 42.4%,
// RTP ≈92.9% (EV = 9.29 on a 10-coin ticket). The bought
// ticket is stored pending in
// casino_state JSON until the player scratches it off and the reveal
// action settles payout + mood/energy, so leaving mid-ticket is safe.

export const SCRATCH_PRICE = 10;
export const SCRATCH_JACKPOT = 2000;

const SCRATCH_TIERS: { prize: number; p: number }[] = [
  { prize: 10, p: 0.339 },
  { prize: 20, p: 0.05 },
  { prize: 40, p: 0.02 },
  { prize: 100, p: 0.008 },
  { prize: 200, p: 0.004 },
  { prize: 500, p: 0.0018 },
  { prize: 1000, p: 0.0008 },
  { prize: 2000, p: 0.0004 },
];
export const SCRATCH_TIER_PRIZES = SCRATCH_TIERS.map((t) => t.prize);

export interface ScratchTheme {
  id: string;
  name: string;
  tagline: string;
  target: string; // 找圖案 target symbol id
  targetLabel: string;
  symbols: string[]; // 3×3 grid pool (includes target)
}

export const SCRATCH_THEMES: ScratchTheme[] = [
  {
    id: "band", name: "結束樂團", tagline: "四人同台・閃閃發亮",
    target: "star", targetLabel: "星星",
    symbols: ["kita", "bocchi", "nijika", "ryo", "guitar", "bass", "sticks", "mic", "star"],
  },
  {
    id: "concert", name: "演唱會之夜", tagline: "安可！安可！",
    target: "mic", targetLabel: "麥克風",
    symbols: ["mic", "guitar", "bass", "sticks", "star", "ticket", "light", "heart", "note"],
  },
  {
    id: "coast", name: "海線夕陽", tagline: "高美濕地・金色晚霞",
    target: "sun", targetLabel: "夕陽",
    symbols: ["sun", "wave", "shell", "boat", "fish", "umbrella", "wind", "anchor", "heart"],
  },
  {
    id: "fantasy", name: "奇幻冒險", tagline: "寶石皇冠・好運降臨",
    target: "gem", targetLabel: "寶石",
    symbols: ["gem", "sword", "scroll", "pill", "flame", "cloud", "crown", "spark", "leaf"],
  },
  {
    id: "onsen", name: "溫泉旅行", tagline: "泡湯放鬆・好運蒸騰",
    target: "droplet", targetLabel: "溫泉水滴",
    symbols: ["droplet", "mountain", "leaf", "moon", "coffee", "bath", "star", "heart", "note"],
  },
];

export type ScratchWinKind = "number" | "line" | "target" | "bonus";
export interface ScratchWin {
  kind: ScratchWinKind;
  label: string;
  amount: number; // base amount, before multiplier
}

export interface ScratchTicket {
  id: string;
  theme: string;
  // Price paid for this ticket; absent on tickets bought before the
  // 2026-12-13 reprice (those cost 50 and settle at old thresholds).
  price?: number;
  lucky: number[];
  yours: { n: number; prize: number }[];
  grid: string[]; // 9 symbols, row-major
  linePrize: number;
  targetPrize: number;
  bonus: { symbol: string; prize: number };
  multiplier: number;
  // Server-only settlement fields; the face sent to the client omits
  // these (see scratchFace) so the coating is the only reveal.
  basePrize: number;
  payout: number;
  wins: ScratchWin[];
}

export function scratchFace(t: ScratchTicket) {
  return {
    id: t.id,
    theme: t.theme,
    lucky: t.lucky,
    yours: t.yours,
    grid: t.grid,
    linePrize: t.linePrize,
    targetPrize: t.targetPrize,
    bonus: t.bonus,
    multiplier: t.multiplier,
  };
}
export type ScratchFace = ReturnType<typeof scratchFace>;

// Persisted casino state (pet_state.casino_state JSON): slot free
// spins + the pending unscratched ticket. Fields from retired
// machines in old saves are ignored on parse and dropped on the
// next save; free spins and any pending ticket carry over.
export interface CasinoState {
  freeSpins: number;
  freeBet: number;
  scratch: ScratchTicket | null;
}

export const DEFAULT_CASINO: CasinoState = {
  freeSpins: 0,
  freeBet: 0,
  scratch: null,
};

function parseScratchTicket(raw: unknown): ScratchTicket | null {
  if (!raw || typeof raw !== "object") return null;
  const t = raw as Partial<ScratchTicket>;
  if (
    typeof t.id !== "string" || typeof t.theme !== "string" ||
    !Array.isArray(t.lucky) || !Array.isArray(t.yours) ||
    !Array.isArray(t.grid) || t.grid.length !== 9 ||
    typeof t.linePrize !== "number" || typeof t.targetPrize !== "number" ||
    !t.bonus || typeof t.bonus.symbol !== "string" ||
    typeof t.bonus.prize !== "number" ||
    typeof t.multiplier !== "number" ||
    typeof t.basePrize !== "number" || typeof t.payout !== "number" ||
    !Array.isArray(t.wins)
  ) return null;
  return t as ScratchTicket;
}

export function parseCasino(raw: string | null): CasinoState {
  const fresh = (): CasinoState => ({ ...DEFAULT_CASINO });
  if (!raw) return fresh();
  try {
    const v = JSON.parse(raw) as Partial<CasinoState>;
    return {
      freeSpins: Math.max(0, Math.floor(v.freeSpins ?? 0)),
      freeBet: Math.max(0, Math.floor(v.freeBet ?? 0)),
      scratch: parseScratchTicket(v.scratch),
    };
  } catch {
    return fresh();
  }
}

const rand = (n: number) => Math.floor(Math.random() * n);
const pickOf = <T,>(arr: readonly T[]): T => arr[rand(arr.length)] ?? arr[0]!;
function shuffled<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
function pickWeighted<T>(items: readonly { v: T; w: number }[]): T {
  const total = items.reduce((s, i) => s + i.w, 0);
  let r = Math.random() * total;
  for (const i of items) {
    r -= i.w;
    if (r < 0) return i.v;
  }
  return items[items.length - 1]!.v;
}

// 3×3 straight lines (rows, columns, diagonals) as cell indices.
const GRID_LINES: number[][] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

function gridLineCount(grid: string[]): number {
  return GRID_LINES.filter((cells) => {
    const s = grid[cells[0] ?? 0];
    return cells.every((c) => grid[c] === s);
  }).length;
}

// Build a 3×3 grid with exactly the intended wins: one symbol line
// iff wantLine, exactly 3 target symbols iff wantTarget (otherwise
// 0–2, so near-misses happen naturally). Random construction with
// validation, plus a hand-checked deterministic fallback.
function buildGrid(theme: ScratchTheme, wantLine: boolean, wantTarget: boolean): string[] {
  const pool = theme.symbols.filter((s) => s !== theme.target);
  const targetCount = wantTarget ? 3 : pickWeighted([
    { v: 0, w: 30 }, { v: 1, w: 40 }, { v: 2, w: 30 },
  ]);
  for (let attempt = 0; attempt < 300; attempt++) {
    const grid: (string | null)[] = Array(9).fill(null);
    let lineCells: number[] = [];
    if (wantLine) {
      lineCells = pickOf(GRID_LINES);
      const sym = pickOf(pool);
      for (const c of lineCells) grid[c] = sym;
    }
    const free = shuffled(
      grid.map((g, i) => (g === null ? i : -1)).filter((i) => i >= 0),
    );
    for (let i = 0; i < targetCount; i++) {
      const cell = free[i];
      if (cell !== undefined) grid[cell] = theme.target;
    }
    for (let i = 0; i < 9; i++) {
      if (grid[i] === null) grid[i] = pickOf(pool);
    }
    const done = grid as string[];
    const targets = done.filter((s) => s === theme.target).length;
    if (gridLineCount(done) === (wantLine ? 1 : 0) && targets === targetCount) {
      return done;
    }
  }
  // Deterministic fallback (hand-verified line/target counts).
  const s = shuffled(pool);
  const grid = [s[0]!, s[1]!, s[2]!, s[3]!, s[4]!, s[5]!, s[6]!, s[7]!, s[0]!];
  if (wantLine) {
    grid[0] = grid[1] = grid[2] = s[0]!;
    grid[3] = s[1]!; grid[4] = s[2]!; grid[5] = s[3]!;
    grid[6] = s[4]!; grid[7] = s[5]!; grid[8] = s[6]!;
  }
  if (wantTarget) {
    if (wantLine) {
      grid[3] = theme.target; grid[5] = theme.target; grid[7] = theme.target;
    } else {
      grid[0] = theme.target; grid[5] = theme.target; grid[7] = theme.target;
    }
  }
  return grid;
}

// Split a base prize into k parts, each a multiple of 5, roughly
// balanced so no area wins a silly 5 next to a 1,995.
function splitPrize(base: number, k: number): number[] {
  if (k <= 1) return [base];
  const units = Math.round(base / 5);
  const weights = Array.from({ length: k }, () => 0.55 + Math.random() * 0.9);
  const wSum = weights.reduce((a, b) => a + b, 0);
  const parts = weights.map((w) => Math.max(1, Math.floor((units * w) / wSum)));
  let diff = units - parts.reduce((a, b) => a + b, 0);
  let guard = 0;
  while (diff !== 0 && guard++ < 10000) {
    const i = rand(k);
    if (diff > 0) { parts[i] = (parts[i] ?? 1) + 1; diff--; }
    else if ((parts[i] ?? 1) > 1) { parts[i] = (parts[i] ?? 1) - 1; diff++; }
  }
  return parts.map((u) => u * 5);
}

export function drawScratchTicket(themeId: string): ScratchTicket {
  const theme = SCRATCH_THEMES.find((t) => t.id === themeId) ?? SCRATCH_THEMES[0]!;

  // 1. Decide the payout tier first, like a printed ticket.
  let payout = 0;
  const roll = Math.random();
  let acc = 0;
  for (const tier of SCRATCH_TIERS) {
    acc += tier.p;
    if (roll < acc) { payout = tier.prize; break; }
  }

  // 2. Multiplier: on a win it must divide the payout into a base
  //    prize of at least 5 that splits into multiples of 5; on a
  //    loss it is pure tease.
  const multiplier = payout > 0
    ? pickWeighted(
        [1, 2, 5, 10]
          .filter((m) => payout % m === 0 && payout / m >= 5 && (payout / m) % 5 === 0)
          .map((m) => ({ v: m, w: m === 1 ? 62 : m === 2 ? 24 : m === 5 ? 9 : 5 })),
      )
    : pickWeighted([
        { v: 1, w: 70 }, { v: 2, w: 20 }, { v: 5, w: 8 }, { v: 10, w: 2 },
      ]);
  const basePrize = payout > 0 ? payout / multiplier : 0;

  // 3. Split the base prize across 1–3 of the four play areas.
  const parts = new Map<ScratchWinKind, number>();
  if (basePrize > 0) {
    const k = basePrize <= 10 ? 1
      : basePrize <= 40 ? pickWeighted([{ v: 1, w: 70 }, { v: 2, w: 30 }])
      : basePrize <= 200 ? pickWeighted([{ v: 1, w: 40 }, { v: 2, w: 40 }, { v: 3, w: 20 }])
      : pickWeighted([{ v: 2, w: 50 }, { v: 3, w: 50 }]);
    const kinds = shuffled(["number", "line", "target", "bonus"] as ScratchWinKind[])
      .slice(0, k);
    const amounts = splitPrize(basePrize, k);
    kinds.forEach((kind, i) => parts.set(kind, amounts[i] ?? 0));
  }

  // 4. Number area: 2 lucky vs your 6 (01–49). A winning number
  //    carries its part as the printed prize; losers get tease
  //    prizes and often a ±1 near-miss.
  const allNumbers = shuffled(Array.from({ length: 49 }, (_, i) => i + 1));
  const lucky = allNumbers.slice(0, 2);
  const rest = allNumbers.slice(2);
  const teasePrize = () => pickWeighted([
    { v: 10, w: 30 }, { v: 20, w: 28 }, { v: 40, w: 20 },
    { v: 100, w: 12 }, { v: 200, w: 7 }, { v: 500, w: 3 },
  ]);
  const yours: { n: number; prize: number }[] = [];
  if (parts.has("number")) {
    yours.push({ n: pickOf(lucky), prize: parts.get("number") ?? 0 });
  }
  for (const n of rest) {
    if (yours.length >= 6) break;
    yours.push({ n, prize: teasePrize() });
  }
  if (Math.random() < 0.45) {
    const near = pickOf(lucky) + (Math.random() < 0.5 ? 1 : -1);
    const idx = yours.findIndex((y) => !lucky.includes(y.n));
    if (near >= 1 && near <= 49 && !lucky.includes(near) &&
        !yours.some((y) => y.n === near) && idx >= 0) {
      yours[idx] = { n: near, prize: yours[idx]?.prize ?? 10 };
    }
  }

  // 5. Symbol grid + printed area prizes (tease values when the
  //    area is not part of this ticket's win).
  const grid = buildGrid(theme, parts.has("line"), parts.has("target"));
  const linePrize = parts.get("line") ?? pickOf([20, 40, 60, 100, 200]);
  const targetPrize = parts.get("target") ?? pickOf([10, 20, 40, 60]);
  const bonus = parts.has("bonus")
    ? { symbol: "coin", prize: parts.get("bonus") ?? 0 }
    : {
        symbol: pickOf(theme.symbols.filter((s) => s !== theme.target)),
        prize: pickOf([20, 40, 100, 200]),
      };

  const winLabels: Record<ScratchWinKind, string> = {
    number: "對號碼中獎",
    line: "圖案連線",
    target: `找到 3 個${theme.targetLabel}`,
    bonus: "金幣獎勵區",
  };
  const wins: ScratchWin[] = (["number", "line", "target", "bonus"] as ScratchWinKind[])
    .filter((kind) => parts.has(kind))
    .map((kind) => ({ kind, label: winLabels[kind], amount: parts.get(kind) ?? 0 }));

  return {
    id: `K${Date.now().toString(36).toUpperCase()}${String(rand(10000)).padStart(4, "0")}`,
    theme: theme.id,
    price: SCRATCH_PRICE,
    lucky,
    yours: shuffled(yours),
    grid,
    linePrize,
    targetPrize,
    bonus,
    multiplier,
    basePrize,
    payout,
    wins,
  };
}

// Kita's reactions, by result flavour.
export const SCRATCH_LINES_WIN = [
  "中了中了！刮開的瞬間心臟怦怦跳，閃閃發亮！✨",
  "有獎金！這張刮刮樂選得好，玄音的手氣不錯喔🎫",
  "哇，塗層下面真的有東西！開心！",
];
export const SCRATCH_LINES_BIG = [
  "大獎！！！這張刮刮樂要裱框起來，演唱會等級的慶祝啦🎉",
  "刮到大獎了！玄音是被幸運眷顧的人✨",
];
export const SCRATCH_LINES_JACKPOT = [
  // Amount-free on purpose: the reveal UI prints the exact payout,
  // and a ticket bought before a jackpot reprice keeps its old prize.
  "頭獎！！！！！全場歡呼，這是傳說的一張🎉🎉",
  "頭獎刮出來了！我要在房間裡跳舞慶祝一整天！✨",
];
export const SCRATCH_LINES_LOSE = [
  "差一點點……下一張會刮出好東西的，我有預感🎫",
  "沒中也沒關係，刮的過程最開心了，休息一下再來🎵",
  "嗚，塗層下面空空的。再挑一張嘛？",
];
