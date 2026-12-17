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
  "這是……傳說中的大連線！{name}的手氣太強了！",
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
// 10 coins a ticket, room-coin linked. Five themes, each with its
// OWN gameplay (2026-12-14 redesign, user-approved design; covers
// redrawn to match). Rules live here and in the action descriptions
// only — the UI shows no rule small-print (user preference
// 2026-12-14):
//   band    集齊四人： 8 cells of member avatars / instruments;
//           containing all four members wins the printed prize.
//           Losing tickets miss exactly one member (near-miss).
//   concert 螢光棒連線： 3×3 light sticks in four colours; any
//           straight line of 3 same-colour sticks wins the prize.
//   coast   貝殼找相同： 9 shells with five patterns; 3 shells of
//           the same pattern win the prize (losers cap at pairs).
//   fantasy 寶箱陷阱： 6 chests; coin chests sum to the payout,
//           but a trap chest confiscates everything (losing
//           tickets always hide one trap among tempting coins).
//   onsen   溫泉蛋對號碼： 2 lucky numbers vs 6 numbered eggs,
//           each egg printed with a prize; matches sum to payout.
// Like a real printed ticket the payout tier is decided first
// (table below, unchanged since 2026-12-13: any-prize ≈42.4%,
// 頭獎 2,000 at 1/2,500, RTP ≈93%), then the face is constructed
// so the theme's win condition holds iff payout > 0 and the
// printed amounts sum exactly to the payout. No multiplier area
// any more (multiplier stays 1; the field is kept so tickets
// bought before the redesign still settle under their old face).
// The bought ticket is stored pending in casino_state JSON until
// the reveal action settles payout + mood/energy.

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

export type ScratchPlay = "collect" | "line" | "match3" | "chest" | "number";

export interface ScratchTheme {
  id: string;
  name: string;
  tagline: string;
  play: ScratchPlay;
}

export const SCRATCH_THEMES: ScratchTheme[] = [
  { id: "band", name: "結束樂團", tagline: "四人同台・閃閃發亮", play: "collect" },
  { id: "concert", name: "演唱會之夜", tagline: "安可！安可！", play: "line" },
  { id: "coast", name: "海線夕陽", tagline: "高美濕地・金色晚霞", play: "match3" },
  { id: "fantasy", name: "奇幻冒險", tagline: "寶箱開啟・好運降臨", play: "chest" },
  { id: "onsen", name: "溫泉旅行", tagline: "泡湯放鬆・好運蒸騰", play: "number" },
];

export type ScratchWinKind =
  | "collect" | "line" | "match3" | "chest" | "number"
  | "target" | "bonus"; // legacy kinds, pre-2026-12-14 tickets only
export interface ScratchWin {
  kind: ScratchWinKind;
  label: string;
  amount: number;
}

export interface ScratchCell {
  symbol: string;
  n: number | null; // onsen egg number
  prize: number | null; // chest coins / egg prize
}

// Legacy four-area face (tickets bought before 2026-12-14).
export interface ScratchLegacyFace {
  yours: { n: number; prize: number }[];
  grid: string[];
  linePrize: number;
  targetPrize: number;
  bonus: { symbol: string; prize: number };
}

export interface ScratchTicket {
  id: string;
  theme: string;
  price?: number;
  play: ScratchPlay | "legacy";
  cells: ScratchCell[];
  // Printed prize for collect/line/match3 (tease value on a loss);
  // 0 for chest/number, where the cells carry the amounts.
  prize: number;
  lucky: number[]; // onsen (and legacy) lucky numbers
  legacy: ScratchLegacyFace | null;
  multiplier: number;
  // Server-only settlement fields; scratchFace omits these.
  basePrize: number;
  payout: number;
  wins: ScratchWin[];
}

export function scratchFace(t: ScratchTicket) {
  return {
    id: t.id,
    theme: t.theme,
    play: t.play,
    cells: t.cells,
    prize: t.prize,
    lucky: t.lucky,
    legacy: t.legacy,
    multiplier: t.multiplier,
  };
}
export type ScratchFace = ReturnType<typeof scratchFace>;

// Persisted casino state (pet_state.casino_state JSON): slot free
// spins + the pending unscratched ticket.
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
  const t = raw as Record<string, unknown>;
  if (
    typeof t.id !== "string" || typeof t.theme !== "string" ||
    typeof t.multiplier !== "number" ||
    typeof t.basePrize !== "number" || typeof t.payout !== "number" ||
    !Array.isArray(t.wins)
  ) return null;
  const base = {
    id: t.id,
    theme: t.theme,
    price: typeof t.price === "number" ? t.price : undefined,
    multiplier: t.multiplier,
    basePrize: t.basePrize,
    payout: t.payout,
    wins: t.wins as ScratchWin[],
  };
  const plays: string[] = ["collect", "line", "match3", "chest", "number"];
  if (typeof t.play === "string" && plays.includes(t.play) && Array.isArray(t.cells)) {
    return {
      ...base,
      play: t.play as ScratchPlay,
      cells: t.cells as ScratchCell[],
      prize: typeof t.prize === "number" ? t.prize : 0,
      lucky: Array.isArray(t.lucky) ? (t.lucky as number[]) : [],
      legacy: null,
    };
  }
  // Pre-2026-12-14 four-area ticket: keep its face so it can still
  // be scratched and settled exactly as bought.
  if (
    Array.isArray(t.lucky) && Array.isArray(t.yours) &&
    Array.isArray(t.grid) && t.grid.length === 9 &&
    typeof t.linePrize === "number" && typeof t.targetPrize === "number" &&
    t.bonus && typeof t.bonus === "object" &&
    typeof (t.bonus as { symbol?: unknown }).symbol === "string" &&
    typeof (t.bonus as { prize?: unknown }).prize === "number"
  ) {
    return {
      ...base,
      play: "legacy",
      cells: [],
      prize: 0,
      lucky: t.lucky as number[],
      legacy: {
        yours: t.yours as { n: number; prize: number }[],
        grid: t.grid as string[],
        linePrize: t.linePrize,
        targetPrize: t.targetPrize,
        bonus: t.bonus as { symbol: string; prize: number },
      },
    };
  }
  return null;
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

// Split a prize into k parts, each a multiple of 5, roughly balanced.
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

const cell = (symbol: string, prize: number | null = null, n: number | null = null): ScratchCell =>
  ({ symbol, n, prize });

// Tease printed prize on a losing collect/line/match3 ticket.
const teasePrize = () => pickWeighted([
  { v: 20, w: 30 }, { v: 40, w: 28 }, { v: 100, w: 20 },
  { v: 200, w: 12 }, { v: 500, w: 7 }, { v: 1000, w: 3 },
]);

const MEMBERS = ["kita", "bocchi", "nijika", "ryo"];
const INSTRUMENTS = ["guitar", "bass", "sticks", "mic"];

function buildCollect(win: boolean): ScratchCell[] {
  const present = win ? [...MEMBERS] : shuffled(MEMBERS).slice(0, 3);
  const fillers: string[] = [];
  while (present.length + fillers.length < 8) {
    fillers.push(Math.random() < 0.55 ? pickOf(present) : pickOf(INSTRUMENTS));
  }
  return shuffled([...present, ...fillers]).map((s) => cell(s));
}

const GRID_LINES: number[][] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];
const STICKS = ["stick_red", "stick_pink", "stick_yellow", "stick_blue"];

function buildLine(win: boolean): ScratchCell[] {
  for (let attempt = 0; attempt < 400; attempt++) {
    const grid: (string | null)[] = Array(9).fill(null);
    if (win) {
      const line = pickOf(GRID_LINES);
      const sym = pickOf(STICKS);
      for (const c of line) grid[c] = sym;
    }
    for (let i = 0; i < 9; i++) if (grid[i] === null) grid[i] = pickOf(STICKS);
    const done = grid as string[];
    const lines = GRID_LINES.filter((cells) =>
      cells.every((c) => done[c] === done[cells[0] ?? 0])).length;
    if (win ? lines === 1 : lines === 0) return done.map((s) => cell(s));
  }
  // Deterministic fallback (hand-verified).
  const [a, b, c, d] = STICKS as [string, string, string, string];
  const grid = win
    ? [a, a, a, b, c, d, c, d, b]
    : [a, b, c, b, c, a, c, a, d];
  return grid.map((s) => cell(s));
}

const SHELLS = ["shell_star", "shell_heart", "shell_wave", "shell_sun", "shell_note"];

function buildMatch3(win: boolean): ScratchCell[] {
  const counts = win
    ? shuffled([3, 2, 2, 1, 1])
    : shuffled([2, 2, 2, 2, 1]);
  const patterns = shuffled(SHELLS);
  const cells: string[] = [];
  counts.forEach((count, i) => {
    for (let j = 0; j < count; j++) cells.push(patterns[i] ?? SHELLS[0]!);
  });
  return shuffled(cells).map((s) => cell(s));
}

function buildChest(payout: number): ScratchCell[] {
  if (payout > 0) {
    const k = payout <= 10 ? pickWeighted([{ v: 1, w: 60 }, { v: 2, w: 40 }])
      : payout <= 40 ? pickWeighted([{ v: 2, w: 60 }, { v: 3, w: 40 }])
      : payout <= 200 ? pickWeighted([{ v: 3, w: 60 }, { v: 4, w: 40 }])
      : pickWeighted([{ v: 4, w: 60 }, { v: 5, w: 40 }]);
    const parts = splitPrize(payout, Math.min(k, payout / 5));
    const cells = parts.map((p) => cell("chest_coin", p));
    while (cells.length < 6) cells.push(cell("chest_empty", 0));
    return shuffled(cells);
  }
  // Losing: tempting coins, but one trap confiscates them all.
  const coinCount = pickWeighted([{ v: 3, w: 50 }, { v: 4, w: 35 }, { v: 5, w: 15 }]);
  const cells: ScratchCell[] = [cell("chest_trap", 0)];
  for (let i = 0; i < coinCount; i++) {
    cells.push(cell("chest_coin", pickOf([10, 20, 20, 40, 40, 100, 200])));
  }
  while (cells.length < 6) cells.push(cell("chest_empty", 0));
  return shuffled(cells);
}

function buildNumber(payout: number): { lucky: number[]; cells: ScratchCell[] } {
  const all = shuffled(Array.from({ length: 49 }, (_, i) => i + 1));
  const lucky = all.slice(0, 2);
  const rest = all.slice(2);
  const tease = () => pickWeighted([
    { v: 10, w: 30 }, { v: 20, w: 28 }, { v: 40, w: 20 },
    { v: 100, w: 12 }, { v: 200, w: 7 }, { v: 500, w: 3 },
  ]);
  const cells: ScratchCell[] = [];
  if (payout > 0) {
    const two = payout >= 40 && Math.random() < 0.4;
    const parts = two ? splitPrize(payout, 2) : [payout];
    parts.forEach((p, i) => cells.push(cell("egg", p, lucky[i] ?? lucky[0]!)));
  }
  for (const n of rest) {
    if (cells.length >= 6) break;
    cells.push(cell("egg", tease(), n));
  }
  if (payout === 0 && Math.random() < 0.5) {
    const near = pickOf(lucky) + (Math.random() < 0.5 ? 1 : -1);
    const idx = cells.findIndex((c) => c.n !== null && !lucky.includes(c.n));
    if (near >= 1 && near <= 49 && !lucky.includes(near) &&
        !cells.some((c) => c.n === near) && idx >= 0) {
      cells[idx] = { ...cells[idx]!, n: near };
    }
  }
  return { lucky, cells: shuffled(cells) };
}

const WIN_LABELS: Record<ScratchPlay, string> = {
  collect: "四人集齊",
  line: "螢光棒連線",
  match3: "三個相同貝殼",
  chest: "寶箱金幣合計",
  number: "溫泉蛋對中號碼",
};

export function drawScratchTicket(themeId: string): ScratchTicket {
  const theme = SCRATCH_THEMES.find((t) => t.id === themeId) ?? SCRATCH_THEMES[0]!;

  // Decide the payout tier first, like a printed ticket. The tier
  // table is identical for all five themes.
  let payout = 0;
  const roll = Math.random();
  let acc = 0;
  for (const tier of SCRATCH_TIERS) {
    acc += tier.p;
    if (roll < acc) { payout = tier.prize; break; }
  }
  const win = payout > 0;

  let cells: ScratchCell[] = [];
  let prize = 0;
  let lucky: number[] = [];
  switch (theme.play) {
    case "collect":
      cells = buildCollect(win);
      prize = win ? payout : teasePrize();
      break;
    case "line":
      cells = buildLine(win);
      prize = win ? payout : teasePrize();
      break;
    case "match3":
      cells = buildMatch3(win);
      prize = win ? payout : teasePrize();
      break;
    case "chest":
      cells = buildChest(payout);
      break;
    case "number": {
      const built = buildNumber(payout);
      lucky = built.lucky;
      cells = built.cells;
      break;
    }
  }

  return {
    id: `K${Date.now().toString(36).toUpperCase()}${String(rand(10000)).padStart(4, "0")}`,
    theme: theme.id,
    price: SCRATCH_PRICE,
    play: theme.play,
    cells,
    prize,
    lucky,
    legacy: null,
    multiplier: 1,
    basePrize: payout,
    payout,
    wins: win
      ? [{ kind: theme.play, label: WIN_LABELS[theme.play], amount: payout }]
      : [],
  };
}

// Kita's reactions, by result flavour.
export const SCRATCH_LINES_WIN = [
  "中了中了！刮開的瞬間心臟怦怦跳，閃閃發亮！✨",
  "有獎金！這張刮刮樂選得好，{name}的手氣不錯喔🎫",
  "哇，塗層下面真的有東西！開心！",
];
export const SCRATCH_LINES_BIG = [
  "大獎！！！這張刮刮樂要裱框起來，演唱會等級的慶祝啦🎉",
  "刮到大獎了！{name}是被幸運眷顧的人✨",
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
