// 賽馬場 (2026-12-20, 主人's spec): adopt one of three foals
// （弱/中/強 — stronger costs more), train it for 10 rounds
// （每回合 2 點分配到耐力/速度/場地，十回合共 20 點， plus a
// random good/bad
// training event that nudges one stat, text always matching the
// stat it moves), then race it against 7 NPC horses (8 runners; briefly 11 later
// on 2026-12-20, 主人 reverted to 8 the same day). Ten career
// races and the horse retires for good （榮譽退休， record kept);
// a new foal can be adopted after that. Betting （獨贏/複勝） is
// open on both the own-horse race and a separate NPC-only race,
// on any runner, not just your own horse.
//
// Win evaluation follows the room's battle principle — a
// deterministic weighted score of the three stats, never a plain
// dice roll: distance sets the 耐力/速度 balance (1200m favours
// 速度， 2400m favours 耐力）, a heavier track （稍重/重） raises
// the 場地適應 weight, and each runner's 當日狀態 is a gaussian
// form factor (sd 10%) around that score. Weather (2026-12-20,
// 主人：獨贏太好判斷）: every race rolls a weather （晴天/多雲/
// 陰天/小雨/大雨/強風） at the start, and each runner takes a
// uniform integer -10%~+10% weather factor into the settlement.
// The weather and the per-horse percentages are revealed only
// after the race starts — never on the betting card — so the
// favourite (simulated ~59% win rate before weather, the 合拍
// spread makes it very readable) drops to ~54%. Odds price
// exactly that model (weather variance included, this race's
// actual percentages not — nobody knows them before the
// start) by deterministic quadrature over the weather/form
// distributions, so the posted odds stay calibrated to the
// real chances (freezing the pre-weather odds would leave
// the 3rd-5th favourites at 110-128% RTP, simulated
// 2026-12-20). Payout calibration (2026-12-20, 主人：長期
// 投報率 -5%~+15% 左右（2026-12-20 主人改目標，原 -5%~+10%）， replacing the flat 12% takeout):
// the odds deliberately under-price the 合拍 bonus and the
// 後追 trigger (only 48% of the bonus and 72% of the trigger
// chance count in pricing, while the 不合 cut counts 115%),
// so reading the fit / 後追 earns a small edge and random
// picks pay for it. Re-simulated 2026-12-20 with 後追 over
// 600 bet cards + 300 own cards per tier (exact probabilities,
// weather and trigger mixture included): random pick RTP
// ~95.5% (win ~93.9%, place ~97.1%), best-fit pick ~102%
// win, best-後追 pick ~102% place, combined fit+後追 pick
// ~105%, and even an oracle that knows every true
// probability and always takes the single best bet stays
// at ~112% (own-horse cards ~114%, stake-weighted ~115%)
// — inside the -5%~+15%
// band, no steady-profit hole. Only the two hopeless
// longshots (odds ranks 7-8, capped at 999.9) return less,
// like a lottery ticket.
//
// Economy (simulated 2026-12-20, 3,000 careers per tier):
// foals 弱100/中200/強300 coins (2026-12-20 主人調漲，原20/30/40), entry 15/race, prizes
// 67/27/15/7/4 for 1st-5th (pool 120 = 8 x 15, self-funded;
// briefly 11 runners with pool 165 later on 2026-12-20, reverted
// to 8 the same day; originally
// 60/120/170, entry 25, prizes totalling 310, which made every
// career a steady profit — 主人 chose the self-funded pool). Training was 6 points/round at
// launch; 主人 cut it to 2 points/round the same day, so foal
// base stats rose ~13/stat and potential headroom shrank to a
// reachable range — a trained horse ends at the same average
// strength as before （弱~54/中~62/強~72 per stat), keeping the
// prices, prizes, field offsets and odds calibration below
// valid. Events keep their original +2~5 / -2~4 swings; later
// the same day 主人 asked for 50 more events at 50% good / 50%
// bad (no neutral), so base stats rose 1 more per stat to
// offset the extra bad events and trained strength holds.
// The NPC field's class rises with
// the horse's own strength and career （勝場/入賞越多對手越強）,
// so a strong horse wins more races (~1.8/career) and is the
// only tier whose skill edge clears its price; weak/mid careers
// net about -16/-12 coins, strong about +6 (simulated, balanced
// training) — no steady coin fountain, profit takes a good
// horse. Random-rank play nets about -price by construction.
// Betting RTP is calibrated to 主人's -5%~+15% band (see the
// odds paragraph above): random ~95.5%, fit/後追-reading ~102-105%, oracle ~112-115%.
//
// 後追 (2026-12-20, 主人追加): every horse has a 後追 value
// 1~99% — past halfway, that percentage is the chance its
// speed doubles for the second half, i.e. a 4/3 performance
// multiplier when it triggers (half the course at v, half at
// 2v takes 3/4 the time). Foal ranges rise with tier （弱8~38 /
// 中18~52 / 強32~72, NPCs roll the mid range), training can
// raise it +1% per point (2026-12-20 主人改：與其他素質一致，
// 原 +2%) up to a per-foal potential cap
// (headroom largest for weak foals), and the odds price the
// exact trigger mixture with the trigger chance counted at
// CHASE_PRICING (72%) so reading a high 後追 earns a small
// edge like reading the 合拍 fit, inside the -5%~+15% band.

export type StatKey = "stamina" | "speed" | "track";
export const STAT_KEYS: StatKey[] = ["stamina", "speed", "track"];
export const STAT_LABEL: Record<StatKey, string> = {
  stamina: "耐力",
  speed: "速度",
  track: "場地",
};

export interface HorseStats {
  stamina: number;
  speed: number;
  track: number;
}

export type HorseTier = "weak" | "mid" | "strong";

// 距離/場地合拍 (2026-12-20, 主人): every horse has a favoured
// distance （短/中/長） and surface （草地/泥地）, rolled at
// adoption (NPC runners roll too). Matching the race's distance
// category / surface adds a small bonus; a distance one step
// away or the other surface cuts 10-15%, two steps away cuts
// 16-20%, and the combined cut is capped at 20% (2026-12-20
// revision). Bonus and cut both grow with tier, so a strong
// horse swings more. The next race's
// distance/surface are shown in advance (the own-race card is
// dealt at adoption and refreshed after every race, always with
// different conditions), so training points and bets can plan
// around them.
export type DistApt = "short" | "mid" | "long";
export type SurfaceApt = "grass" | "dirt";
export const DIST_APT_LABEL: Record<DistApt, string> = {
  short: "短距離",
  mid: "中距離",
  long: "長距離",
};
export const SURFACE_APT_LABEL: Record<SurfaceApt, string> = {
  grass: "草地",
  dirt: "泥地",
};
export function distanceCategory(distance: number): DistApt {
  return distance <= 1200 ? "short" : distance <= 1600 ? "mid" : "long";
}
export const TIER_LABEL: Record<HorseTier, string> = {
  weak: "弱",
  mid: "中",
  strong: "強",
};

export const TRAIN_ROUNDS = 10;
export const TRAIN_POINTS = 2;
export const MAX_RACES = 10;
export const RACE_ENTRY_FEE = 15;
export const FIELD_SIZE = 8; // own horse + 7 NPC (bet card: 8 NPC)
// Prize pool is self-funded: 67+27+15+7+4 = 120, exactly the
// eight runners' entry fees (8 x 15), keeping the 11-runner
// prize gaps scaled down proportionally. Random-rank EV is
// 120/8 = 15/race, equal to the entry, so a career nets about
// -price plus the horse's skill edge; fair win rate is
// 1/8 = 12.5% (fair-version offsets below were calibrated on
// the 8-runner field: 弱11.3%/中12.6%/強14.4%). Place bet
// still pays top 3.
export const RACE_PRIZES = [67, 27, 15, 7, 4, 0, 0, 0] as const;
export const BET_STAKES = [10, 25, 50, 100] as const;
// Odds payout calibration (2026-12-20, 主人：長期投報率
// -5%~+15% 左右；see header): odds = payout / priced
// probability, floored to 0.1 and capped at ODDS_CAP. The
// pricing score counts only APT_BONUS_PRICING of the 合拍
// bonus but APT_PENALTY_PRICING of the 不合 cut, so a
// well-fitted horse is slightly under-priced (fit-reading
// edge) while the average random pick returns ~95%.
export const BET_PAYOUT_WIN = 1.02;
export const BET_PAYOUT_PLACE = 0.99;
export const APT_BONUS_PRICING = 0.48;
export const APT_PENALTY_PRICING = 1.15;
// 後追 pricing: the trigger chance counts at 72% in the odds,
// so a high-後追 horse is priced a little too long (see header).
export const CHASE_PRICING = 0.72;
// 後追 trigger: second-half speed x2 = 4/3 performance.
export const CHASE_TRIGGER_MULT = 4 / 3;
// Training: one point allocated to 後追 raises it by this many
// percentage points, up to the foal's chase potential cap.
export const CHASE_TRAIN_PCT = 1;
export const ODDS_CAP = 999.9;
// v2 = 2026-12-20 不合 cut revision (10-20%, capped);
// v3 = 11-runner field; v4 = back to 8 runners (old cards discarded);
// v5 = weather factor priced into the odds distribution;
// v6 = -5%~+10% RTP recalibration (exact quadrature pricing,
// 合拍 bonus under-priced, cap 199.9 -> 999.9);
// v7 = 後追 trigger mixture priced into the odds.
export const ODDS_VERSION = 7;
export const FORM_SD = 0.1;
// Weather factor per runner: uniform integer percent in
// [-WEATHER_PCT_RANGE, +WEATHER_PCT_RANGE], rolled at race
// start and revealed only then (see header comment).
export const WEATHER_PCT_RANGE = 10;
export const NPC_STAT_SD = 5.5;
export const BET_FIELD_MU = 56;
export const STAT_HARD_CAP = 120;
export const STAT_FLOOR = 10;

interface TierDef {
  price: number;
  baseLo: number;
  baseHi: number;
  potLo: number;
  potHi: number;
  // Field class offset: field mean stat = own average - offset
  // (+ a small career rise). Fair version (2026-12-20, 主人):
  // offsets shrank from 4.6/5.6/7.6 to ~2.5 (the remainder
  // offsets NPC stat/合拍 variance, which otherwise pushes
  // the player's balanced horse out of the top spots), so win
  // rates sit close to the fair 1/8 — simulated 弱11.3%/中12.6%/
  // 強14.4% — and specialization/合拍 are the edge. Re-simulated
  // after the 2026-12-20 cut revision (10-20%): win rates moved
  // by at most ~0.5pt, so the offsets stay as they are.
  fieldOffset: number;
  // 合拍 bonus in percent (distance match / surface match), and
  // the 不合 cut in percent: distance one step away, distance
  // two steps away, surface mismatch. The combined cut is
  // capped at APT_PENALTY_CAP_PCT, so any mismatch costs
  // 10-20% before a matching bonus offsets part of it.
  aptDistPct: number;
  aptSurfacePct: number;
  penDistNearPct: number;
  penDistFarPct: number;
  penSurfacePct: number;
  // 後追 range at adoption (%) and potential headroom above it:
  // stronger foals start with a higher 後追 but less room to
  // train it up, mirroring the stat growth pattern.
  chaseLo: number;
  chaseHi: number;
  chasePotLo: number;
  chasePotHi: number;
}
// Base averages 弱46/中54/強64; potential headroom per stat
// averages 弱17/中13.5/強10 (total ~51/40/30 against 20 training
// points + events), so the weak foal has the most room to grow
// and a focused build can actually reach a stat's cap, while
// the strong foal starts near its ceiling.
export const HORSE_TIERS: Record<HorseTier, TierDef> = {
  weak: { price: 100, baseLo: 38, baseHi: 54, potLo: 12, potHi: 22, fieldOffset: 2.4, aptDistPct: 5, aptSurfacePct: 4, penDistNearPct: 10, penDistFarPct: 16, penSurfacePct: 10, chaseLo: 8, chaseHi: 38, chasePotLo: 14, chasePotHi: 28 },
  mid: { price: 200, baseLo: 46, baseHi: 62, potLo: 9, potHi: 18, fieldOffset: 2.4, aptDistPct: 7, aptSurfacePct: 5, penDistNearPct: 11, penDistFarPct: 18, penSurfacePct: 12, chaseLo: 18, chaseHi: 52, chasePotLo: 10, chasePotHi: 22 },
  strong: { price: 300, baseLo: 56, baseHi: 72, potLo: 6, potHi: 14, fieldOffset: 2.6, aptDistPct: 9, aptSurfacePct: 6, penDistNearPct: 12, penDistFarPct: 20, penSurfacePct: 15, chaseLo: 32, chaseHi: 72, chasePotLo: 6, chasePotHi: 16 },
};

// Combined 不合 cut cap: distance + surface cuts never stack
// past 20% (e.g. strong two-steps-away 20% + surface 15% = 20%).
export const APT_PENALTY_CAP_PCT = 20;

export interface Foal {
  id: string;
  name: string;
  coat: number; // 0-23, client palette index
  tier: HorseTier;
  price: number;
  stats: HorseStats;
  potential: HorseStats;
  distApt: DistApt;
  surfaceApt: SurfaceApt;
  chase: number; // 後追 1~99 (%): chance of second-half speed x2
  chasePotential: number; // training cap for chase (<= 99)
}

export interface Horse extends Foal {
  trainRound: number; // completed rounds, 0..TRAIN_ROUNDS
  races: number;
  wins: number;
  top3: number;
  prizeTotal: number;
  rankHistory: number[];
  adoptedAt: string;
}

export interface Runner {
  name: string;
  coat: number;
  stats: HorseStats;
  own: boolean;
  distApt: DistApt;
  surfaceApt: SurfaceApt;
  aptTier: HorseTier; // 合拍 swing size (NPCs roll as mid)
  chase: number; // 後追 1~99 (%); UI shows the plain number, no % sign (2026-12-20 主人澄清)
  oddsWin: number;
  oddsPlace: number;
}

export type TrackCondition = 0 | 1 | 2; // 良 / 稍重 / 重
export const CONDITION_LABEL = ["良", "稍重", "重"] as const;

// Race-day weather, rolled when the race starts and revealed
// only then (never on the pre-race card). The label is flavour
// for the reveal; the actual effect is each runner's own
// -10%~+10% factor, drawn independently whatever the weather.
export const WEATHER_TYPES = [
  { id: "sunny", label: "晴天" },
  { id: "partly", label: "多雲" },
  { id: "cloudy", label: "陰天" },
  { id: "drizzle", label: "小雨" },
  { id: "rain", label: "大雨" },
  { id: "wind", label: "強風" },
] as const;
export type WeatherId = (typeof WEATHER_TYPES)[number]["id"];
export interface RaceWeather {
  id: WeatherId;
  label: string;
}

export interface RaceCard {
  id: string;
  kind: "own" | "bet";
  distance: number; // metres
  surface: "草地" | "泥地";
  condition: TrackCondition;
  runners: Runner[]; // always FIELD_SIZE (8)
  // Odds pricing version: bumped when the 合拍 formula changes
  // so persisted cards get re-priced once in ensureHorseCards.
  oddsVersion?: number;
}

export interface RetiredHorse {
  name: string;
  coat: number;
  tier: HorseTier;
  stats: HorseStats;
  races: number;
  wins: number;
  top3: number;
  prizeTotal: number;
  rankHistory: number[];
  distApt?: DistApt;
  surfaceApt?: SurfaceApt;
  chase?: number;
  early: boolean; // true = 提前退休 before 10 races
  retiredAt: string;
}

export interface HorseState {
  horse: Horse | null;
  foals: Foal[]; // the three adoption candidates, kept until adopted
  ownCard: RaceCard | null;
  betCard: RaceCard | null;
  retired: RetiredHorse[]; // newest first, capped
  totalRaces: number;
  totalWins: number;
  betPlays: number;
  betHits: number;
}

export const EMPTY_HORSE_STATE: HorseState = {
  horse: null,
  foals: [],
  ownCard: null,
  betCard: null,
  retired: [],
  totalRaces: 0,
  totalWins: 0,
  betPlays: 0,
  betHits: 0,
};

// ---- randomness helpers (injectable for tests) -------------------

export type Rng = () => number;
const defaultRng: Rng = Math.random;

function randInt(rng: Rng, lo: number, hi: number): number {
  return lo + Math.floor(rng() * (hi - lo + 1));
}
function pick<T>(rng: Rng, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)] ?? arr[0]!;
}
// Box-Muller gaussian, mean 0 sd 1.
function gauss(rng: Rng): number {
  let u = 0;
  while (u === 0) u = rng();
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
const clampNum = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

// ---- names & coats ------------------------------------------------

// 300 names, 1-4 characters each (2026-12-21, 主人: a fixed
// pool drawn at random so repeats stay rare; the old
// two-part combos ran 4-5 characters and collided often).
export const HORSE_NAMES = [
  "嵐", "櫻", "雪", "月", "星", "風", "雷", "雲",
  "海", "山", "川", "空", "虹", "炎", "冰", "光",
  "影", "夢", "歌", "舞", "翼", "心", "霧", "露",
  "霜",
  "疾風", "星空", "櫻花", "雷霆", "月光", "彩虹", "烈火", "冰雪",
  "旋風", "夢幻", "閃電", "晨曦", "夜空", "海風", "山嵐", "雲朵",
  "蜜糖", "草莓", "檸檬", "薄荷", "焦糖", "銀河", "流星", "朝陽",
  "夕陽", "春風", "秋楓", "冬雪", "夏海", "紅豆", "抹茶", "布丁",
  "奶茶", "咖啡", "可可", "牛奶", "餅乾", "糖果", "果凍", "泡芙",
  "雪糕", "汽水", "蘇打", "蜂蜜", "楓糖", "杏仁", "核桃", "栗子",
  "花生", "蘋果", "香蕉", "葡萄", "西瓜", "芒果", "桃子", "梨子",
  "櫻桃", "藍莓", "覆盆", "黑莓", "柑橘", "柚子", "鳳梨", "木瓜",
  "玫瑰", "百合", "茉莉", "雛菊", "山茶", "杜鵑", "紫藤", "桔梗",
  "鳶尾", "水仙", "飛燕", "疾走", "奔騰", "冠軍", "騎士", "公主",
  "王子", "舞者", "獵手", "寶石", "傳說", "彗星", "閃光", "旋律",
  "星辰", "白雪", "黑夜", "紅葉", "青空", "碧海", "金沙", "銀霜",
  "紫電", "赤焰", "蒼穹", "翡翠", "珍珠", "琥珀", "水晶", "瑪瑙",
  "小雪", "小月", "小星", "小風", "小雲", "小海", "小山", "小櫻",
  "阿嵐", "阿雷", "阿虹", "阿夢", "團子", "麻糬", "湯圓", "年糕",
  "大福", "饅頭", "包子", "餃子", "壽司", "拉麵", "烏龍", "蕎麥",
  "北風", "南風", "東風", "西風", "微風", "涼風", "暖風", "清風",
  "狂風", "暴風", "颱風", "龍捲", "旋渦", "浪花", "潮汐", "海嘯",
  "飛馳", "奔跑", "跳躍", "滑翔", "翱翔",
  "風之翼", "星之夢", "月之歌", "海之心", "雪之花", "夢之翼", "光之翼", "虹之橋",
  "雲之端", "空之音", "小櫻花", "小雪花", "小星星", "小月亮", "小太陽", "小彩虹",
  "小旋風", "小雷霆", "小海浪", "小山丘", "巧克力", "冰淇淋", "棉花糖", "棒棒糖",
  "甜甜圈", "千層派", "蘋果派", "檸檬塔", "草莓塔", "阿根廷", "巴西里", "墨西哥",
  "夏威夷", "沖繩島", "北海道", "富士山", "阿里山", "日月潭", "太魯閣", "小團子",
  "小麻糬", "小布丁", "小餅乾", "小糖果", "小果凍", "小泡芙", "小雪糕", "小汽水",
  "小蘇打", "飛毛腿", "千里馬", "赤兔馬", "的盧馬", "絕影馬", "白龍馬", "黑旋風",
  "青鬃馬", "向日葵", "鬱金香", "薰衣草", "蒲公英", "銅鑼燒", "天婦羅", "章魚燒",
  "可麗餅", "馬卡龍", "費南雪", "小飛俠", "小騎士", "小公主", "小王子", "小舞者",
  "小獵手", "小寶石", "小彗星", "小閃光", "小旋律", "風之歌", "星之翼", "月之心",
  "海之歌", "雪之夢", "光之歌", "虹之翼", "雲之歌",
  "杯子蛋糕", "藍天白雲", "紅色彗星", "黃金閃光", "疾風疾走", "星空旋律", "櫻花飛舞", "雷霆萬鈞",
  "月光寶盒", "薰衣草香", "鬱金香開", "紫藤花下", "桔梗花開", "山茶花開", "杜鵑花開", "爪黃飛電",
  "紅鬃烈馬", "星河滾燙", "人間理想", "山河遠闊", "煙火人間", "四季與你", "歲月如歌", "時光清淺",
  "疾風之翼", "風起雲湧", "星辰大海", "月明星稀", "海闊天空", "雪月風花", "夢想成真", "光芒萬丈",
  "彩虹天堂", "雲淡風輕", "空谷幽蘭", "山清水秀", "川流不息", "雷厲風行", "電光石火", "風馳電掣",
  "疾如風徐",
] as const;
// 24 coat palettes (2026-12-21, 主人定案擴充；0-7 are the
// original eight, so an existing horse keeps its colour —
// the new sixteen only roll for new foals / NPC runners).
export const COAT_COUNT = 24;

// One coat not already in `taken`, so a field of eight (and
// the foal trio) never repeats a colour.
export function randomCoat(rng: Rng, taken: ReadonlySet<number>): number {
  for (let i = 0; i < 40; i++) {
    const coat = randInt(rng, 0, COAT_COUNT - 1);
    if (!taken.has(coat)) return coat;
  }
  const offset = Math.floor(rng() * COAT_COUNT);
  for (let i = 0; i < COAT_COUNT; i++) {
    const coat = (offset + i) % COAT_COUNT;
    if (!taken.has(coat)) return coat;
  }
  return randInt(rng, 0, COAT_COUNT - 1);
}

// Draw one name from the 300-name pool, avoiding `taken`
// (the rest of the field / trio plus, via ensureHorseCards,
// every horse already in the stable: own horse, retired
// records, the other card's runners, pending foals). Random
// tries first; the scan from a random offset guarantees a
// fresh name while the pool outnumbers `taken`, which it
// always does in practice (retired records cap at 10).
export function randomHorseName(rng: Rng, taken: ReadonlySet<string>): string {
  for (let i = 0; i < 40; i++) {
    const name = pick(rng, HORSE_NAMES);
    if (!taken.has(name)) return name;
  }
  const offset = Math.floor(rng() * HORSE_NAMES.length);
  for (let i = 0; i < HORSE_NAMES.length; i++) {
    const name = HORSE_NAMES[(offset + i) % HORSE_NAMES.length]!;
    if (!taken.has(name)) return name;
  }
  return pick(rng, HORSE_NAMES);
}

// Potential grade shown on the foal/horse card, from the
// potential total (tier averages 弱~186/中~200/強~219, sd ~9):
// a strong foal usually grades A/B with S in reach, a weak one
// C/D unless it rolled lucky.
export function potentialGrade(potential: HorseStats): string {
  const total = potential.stamina + potential.speed + potential.track;
  if (total >= 228) return "S";
  if (total >= 212) return "A";
  if (total >= 196) return "B";
  if (total >= 180) return "C";
  return "D";
}

// ---- foals --------------------------------------------------------

function makeFoal(
  rng: Rng,
  tier: HorseTier,
  taken: Set<string>,
  takenCoats: Set<number>,
): Foal {
  const def = HORSE_TIERS[tier];
  const stats: HorseStats = {
    stamina: randInt(rng, def.baseLo, def.baseHi),
    speed: randInt(rng, def.baseLo, def.baseHi),
    track: randInt(rng, def.baseLo, def.baseHi),
  };
  const potential: HorseStats = {
    stamina: Math.min(118, stats.stamina + randInt(rng, def.potLo, def.potHi)),
    speed: Math.min(118, stats.speed + randInt(rng, def.potLo, def.potHi)),
    track: Math.min(118, stats.track + randInt(rng, def.potLo, def.potHi)),
  };
  const chase = randInt(rng, def.chaseLo, def.chaseHi);
  const name = randomHorseName(rng, taken);
  taken.add(name);
  const coat = randomCoat(rng, takenCoats);
  takenCoats.add(coat);
  return {
    id: `${Date.now().toString(36)}-${tier}-${Math.floor(rng() * 1e9).toString(36)}`,
    name,
    coat,
    tier,
    price: def.price,
    stats,
    potential,
    distApt: pick(rng, ["short", "mid", "long"] as const),
    surfaceApt: pick(rng, ["grass", "dirt"] as const),
    chase,
    chasePotential: Math.min(
      99,
      chase + randInt(rng, def.chasePotLo, def.chasePotHi),
    ),
  };
}

// The three adoption candidates: one 弱， one 中， one 強， in that
// order. Generated once and stored, so reopening the dialog (or
// refreshing) never rerolls them.
export function makeFoalTrio(
  rng: Rng = defaultRng,
  avoidNames?: ReadonlySet<string>,
): Foal[] {
  const taken = new Set<string>(avoidNames);
  const takenCoats = new Set<number>();
  return (["weak", "mid", "strong"] as HorseTier[]).map((tier) =>
    makeFoal(rng, tier, taken, takenCoats),
  );
}

// ---- training events ----------------------------------------------
// Every round, after the player allocates the 2 points, one event
// fires: 50% good (+2~5), 50% bad (-2~4) — 97 events (77 stat
// events + 20 後追 events added 2026-12-20, 好10/壞10; the pool
// originally had no 後追 events). One event
// moves exactly ONE stat, signed by whether the story is good or
// bad （主人定案 2026-12-20: 增減的數值一個事件只會有一個，根據
// 敘述的內容好壞決定加或減）; the card shows that single change.
// in all （好50/壞47, spread across the three stats plus 後追； 主人 asked
// for 50 more good/bad events at even odds, replacing the old
// 50/35/15 good/bad/neutral split). The event's text always
// names the stat it moves, so
// the story and the numbers agree （吃到好飼料→耐力+、扭傷→速度-、
// 適應泥地→場地+). Gains may pass the potential cap (luck), up to
// the hard cap; losses floor at STAT_FLOOR.

export type TrainEventStat = StatKey | "chase";
export interface TrainEventDef {
  kind: "good" | "bad";
  stat: TrainEventStat;
  text: (name: string) => string;
}

export const TRAIN_EVENTS: TrainEventDef[] = [
  // good — 耐力
  { kind: "good", stat: "stamina", text: (n) => `${n}吃到了牧場特製的好飼料，整隻馬精神飽滿，耐力提升了！` },
  { kind: "good", stat: "stamina", text: (n) => `今天的長距離慢跑訓練很順利，${n}的體力明顯變好了。` },
  { kind: "good", stat: "stamina", text: (n) => `${n}昨晚睡得特別香甜，一早起來體力充沛，耐力上升。` },
  { kind: "good", stat: "stamina", text: (n) => `獸醫來做健康檢查，說${n}的心肺功能比上次更好了，耐力提升。` },
  { kind: "good", stat: "stamina", text: (n) => `${n}在山坡上來回奔跑玩耍，不知不覺練出了好體力。` },
  // good — 速度
  { kind: "good", stat: "speed", text: (n) => `換上了全新的輕量蹄鐵，${n}跑起來腳步輕快，速度提升了！` },
  { kind: "good", stat: "speed", text: (n) => `${n}追著蝴蝶滿場跑，衝刺的爆發力越來越強，速度上升。` },
  { kind: "good", stat: "speed", text: (n) => `短距離衝刺特訓大成功，${n}的起跑反應變快了，速度提升。` },
  { kind: "good", stat: "speed", text: (n) => `${n}今天狀態絕佳，晨操跑出了個人最佳時間，速度上升。` },
  { kind: "good", stat: "speed", text: (n) => `喜多在終點搖著鈴鼓加油，${n}衝得比平常還快，速度提升了！` },
  // good — 場地
  { kind: "good", stat: "track", text: (n) => `雨後在泥地上練習，${n}完全不怕滑，場地適應力提升了！` },
  { kind: "good", stat: "track", text: (n) => `${n}在沙地上打滾玩耍，越來越習慣各種地面，場地適應上升。` },
  { kind: "good", stat: "track", text: (n) => `今天換到草地訓練，${n}步伐穩健，場地適應力變好了。` },
  { kind: "good", stat: "track", text: (n) => `${n}踩過水坑也不慌張，對濕滑場地越來越拿手，場地適應提升。` },
  { kind: "good", stat: "track", text: (n) => `在不同場地輪流練習後，${n}不管跑哪裡都很穩，場地適應上升。` },
  // bad — 耐力
  { kind: "bad", stat: "stamina", text: (n) => `${n}吃壞了肚子，今天沒什麼精神，耐力下降了……` },
  { kind: "bad", stat: "stamina", text: (n) => `${n}有點小感冒，訓練只能減量，耐力下滑。` },
  { kind: "bad", stat: "stamina", text: (n) => `昨晚隔壁馬廄太吵，${n}沒睡好，今天體力不濟，耐力下降。` },
  { kind: "bad", stat: "stamina", text: (n) => `天氣太熱，${n}訓練到一半就累了，耐力稍微下滑。` },
  // bad — 速度
  { kind: "bad", stat: "speed", text: (n) => `${n}訓練時不小心扭傷了腳踝，速度下降了……` },
  { kind: "bad", stat: "speed", text: (n) => `${n}的蹄鐵鬆了，跑起來卡卡的，速度下滑。` },
  { kind: "bad", stat: "speed", text: (n) => `肌肉有點痠痛，${n}今天衝刺使不上力，速度下降。` },
  { kind: "bad", stat: "speed", text: (n) => `${n}被突然飛起的鴿子嚇到，衝刺節奏亂了，速度下滑。` },
  // bad — 場地
  { kind: "bad", stat: "track", text: (n) => `${n}踩到水坑滑了一下，變得有點怕濕場地，場地適應下降……` },
  { kind: "bad", stat: "track", text: (n) => `灑水器突然啟動嚇到${n}，對濕滑地面產生陰影，場地適應下滑。` },
  { kind: "bad", stat: "track", text: (n) => `換了新場地訓練，${n}一直不適應，場地適應力下降。` },
  { kind: "bad", stat: "track", text: (n) => `${n}在泥地上摔了一跤，之後跑泥地都小心翼翼，場地適應下滑。` },
  // good — 耐力 (2026-12-20 expansion)
  { kind: "good", stat: "stamina", text: (n) => `營養師幫${n}調配了電解質補給，訓練後恢復得特別快，耐力提升了！` },
  { kind: "good", stat: "stamina", text: (n) => `${n}在馬用泳池裡游泳訓練，心肺功能變強，耐力上升。` },
  { kind: "good", stat: "stamina", text: (n) => `到高原牧場移地訓練一週，${n}適應了稀薄空氣，耐力提升。` },
  { kind: "good", stat: "stamina", text: (n) => `按摩師幫${n}放鬆全身肌肉，疲勞一掃而空，耐力上升。` },
  { kind: "good", stat: "stamina", text: (n) => `${n}跟著領頭馬長跑，配速穩定不亂衝，耐力明顯進步。` },
  { kind: "good", stat: "stamina", text: (n) => `換了山泉水供應，${n}胃口大開吃得香，體力越來越好，耐力提升。` },
  { kind: "good", stat: "stamina", text: (n) => `貼上擴鼻貼後${n}呼吸順暢，長距離訓練輕鬆許多，耐力上升。` },
  { kind: "good", stat: "stamina", text: (n) => `${n}的耐力測驗跑出新紀錄，教練直誇牠體力驚人，耐力提升了！` },
  // good — 速度 (expansion)
  { kind: "good", stat: "speed", text: (n) => `換上輕量化新馬鞍，${n}負重變輕，衝刺速度提升了！` },
  { kind: "good", stat: "speed", text: (n) => `起跑閘門特訓有成，${n}一聽鈴聲就彈射出去，速度上升。` },
  { kind: "good", stat: "speed", text: (n) => `${n}和短跑冠軍馬一起晨操，被激發出鬥志，速度提升。` },
  { kind: "good", stat: "speed", text: (n) => `步幅拉長訓練成功，${n}每一步都跨得更遠，速度上升。` },
  { kind: "good", stat: "speed", text: (n) => `${n}在緩下坡跑道衝刺練膽量，回到平地跑得更快，速度提升。` },
  { kind: "good", stat: "speed", text: (n) => `換了身材嬌小的輕量騎手，${n}跑起來如虎添翼，速度上升。` },
  { kind: "good", stat: "speed", text: (n) => `${n}追著訓練用的電動誘餌滿場飛奔，爆發力大增，速度提升了！` },
  { kind: "good", stat: "speed", text: (n) => `後腿肌肉量明顯增加，${n}蹬地更有力，速度上升。` },
  // good — 場地 (expansion)
  { kind: "good", stat: "track", text: (n) => `在人工草皮場地練習後，${n}抓地力十足，場地適應提升了！` },
  { kind: "good", stat: "track", text: (n) => `夜間在燈光下訓練，${n}不再怕自己的影子，場地適應上升。` },
  { kind: "good", stat: "track", text: (n) => `看台播放歡呼聲浪做適應訓練，${n}處變不驚，場地適應提升。` },
  { kind: "good", stat: "track", text: (n) => `彎道傾斜跑道練習順利，${n}過彎又穩又快，場地適應上升。` },
  { kind: "good", stat: "track", text: (n) => `在深沙地做負重訓練，${n}步伐越來越穩，場地適應提升。` },
  { kind: "good", stat: "track", text: (n) => `雨天泥濘中完成整套訓練，${n}越跑越有信心，場地適應上升。` },
  { kind: "good", stat: "track", text: (n) => `輪流在軟硬不同的草皮上練習，${n}適應力大增，場地適應提升。` },
  { kind: "good", stat: "track", text: (n) => `${n}涉水訓練玩得開心，踩進水裡也不慌，場地適應上升。` },
  { kind: "good", stat: "track", text: (n) => `坡道場地上上下下練習，${n}在起伏地面也跑得穩，場地適應提升了！` },
  // bad — 耐力 (expansion)
  { kind: "bad", stat: "stamina", text: (n) => `換了新飼料${n}吃不習慣，食慾變差，耐力下降了……` },
  { kind: "bad", stat: "stamina", text: (n) => `${n}牙齒不舒服嚼不動飼料，營養跟不上，耐力下滑。` },
  { kind: "bad", stat: "stamina", text: (n) => `驅蟲後${n}有點虛弱，訓練只能減量，耐力下降。` },
  { kind: "bad", stat: "stamina", text: (n) => `長途運輸讓${n}暈車沒精神，體力還沒恢復，耐力下滑。` },
  { kind: "bad", stat: "stamina", text: (n) => `換了新馬廄${n}不適應，整晚走來走去沒休息，耐力下降。` },
  { kind: "bad", stat: "stamina", text: (n) => `訓練量一時拉太高，${n}肌肉疲勞累積，耐力下滑了……` },
  { kind: "bad", stat: "stamina", text: (n) => `天熱補水不足，${n}有點脫水，耐力下降。` },
  { kind: "bad", stat: "stamina", text: (n) => `${n}花粉過敏一直打噴嚏，訓練狀況不佳，耐力下滑。` },
  // bad — 速度 (expansion)
  { kind: "bad", stat: "speed", text: (n) => `${n}的馬蹄裂了，修蹄後需要休息，速度下降了……` },
  { kind: "bad", stat: "speed", text: (n) => `${n}背部痠痛，衝刺時不敢放開跑，速度下滑。` },
  { kind: "bad", stat: "speed", text: (n) => `${n}被蜜蜂螫到腿腫了起來，跑起來一跛一跛，速度下降。` },
  { kind: "bad", stat: "speed", text: (n) => `起跑閘門的聲響嚇到${n}，之後起跑總是慢半拍，速度下滑。` },
  { kind: "bad", stat: "speed", text: (n) => `鞍具不合身磨破了皮，${n}跑起來不舒服，速度下降。` },
  { kind: "bad", stat: "speed", text: (n) => `${n}最近吃太好體重增加，動作變遲鈍，速度下滑。` },
  { kind: "bad", stat: "speed", text: (n) => `${n}肌腱輕微發炎，獸醫交代不能衝刺，速度下降了……` },
  { kind: "bad", stat: "speed", text: (n) => `訓練時踩到石頭瘀傷蹄底，${n}不敢用力蹬地，速度下滑。` },
  { kind: "bad", stat: "speed", text: (n) => `換了新騎手配合生疏，${n}衝刺節奏被打亂，速度下降。` },
  // bad — 場地 (expansion)
  { kind: "bad", stat: "track", text: (n) => `暴雨夾著雷聲嚇到${n}，變得害怕雨天場地，場地適應下降……` },
  { kind: "bad", stat: "track", text: (n) => `${n}在草皮上被蟲咬了好幾口，之後不愛踩草地，場地適應下滑。` },
  { kind: "bad", stat: "track", text: (n) => `泥地太黏把${n}的蹄鐵吸掉了，留下陰影，場地適應下降。` },
  { kind: "bad", stat: "track", text: (n) => `${n}過彎時滑出跑道受了驚，之後過彎都放慢，場地適應下滑。` },
  { kind: "bad", stat: "track", text: (n) => `夜間燈光的影子嚇到${n}，晚上訓練總是分心，場地適應下降。` },
  { kind: "bad", stat: "track", text: (n) => `看台歡呼聲太大，${n}被嚇得分心亂跑，場地適應下滑。` },
  { kind: "bad", stat: "track", text: (n) => `沙地揚塵嗆到${n}，變得怕在沙地上跑，場地適應下降。` },
  { kind: "bad", stat: "track", text: (n) => `${n}被水坑裡自己的倒影嚇到，不敢踩水，場地適應下滑了……` },
  // good — 後追 (2026-12-20, 主人追加 20 則後追事件，好10/壞10;
  // originally the pool had no 後追 events)
  { kind: "good", stat: "chase", text: (n) => `後半程衝刺特訓大成功，${n}越跑到後面越有勁，後追提升了！` },
  { kind: "good", stat: "chase", text: (n) => `教練教${n}留力到最後直線再爆發，後追的時機抓得越來越準，後追上升。` },
  { kind: "good", stat: "chase", text: (n) => `${n}跟著領頭馬跑了大半程，最後一舉反超，後追的鬥志被激發出來了，後追提升！` },
  { kind: "good", stat: "chase", text: (n) => `喜多在最後直線搖鈴鼓吶喊，${n}聽到加油聲猛然加速，後追上升了！` },
  { kind: "good", stat: "chase", text: (n) => `模擬賽中${n}後半程連超三匹馬，教練直誇牠後追犀利，後追提升。` },
  { kind: "good", stat: "chase", text: (n) => `${n}學會了在彎道後保存體力、直線全力衝刺，後追越來越強，後追上升。` },
  { kind: "good", stat: "chase", text: (n) => `晨操最後一圈${n}突然加速衝線，展現驚人的後追爆發力，後追提升了！` },
  { kind: "good", stat: "chase", text: (n) => `換了新的騎乘節奏，前半程穩住、後半程放開跑，${n}的後追上升。` },
  { kind: "good", stat: "chase", text: (n) => `${n}盯著前方的馬越追越近，越追越興奮，後追的氣勢完全打開了，後追提升！` },
  { kind: "good", stat: "chase", text: (n) => `後追專項訓練有成，${n}過半後的速度明顯再上一個檔次，後追上升。` },
  // bad — 後追
  { kind: "bad", stat: "chase", text: (n) => `${n}後半程總是提不起勁加速，後追的時機一直抓不準，後追下降了……` },
  { kind: "bad", stat: "chase", text: (n) => `模擬賽中${n}最後直線衝不起來，眼睜睜看著前面的馬跑遠，後追下滑。` },
  { kind: "bad", stat: "chase", text: (n) => `${n}前半程衝太快，後半程沒力氣追趕，後追下降。` },
  { kind: "bad", stat: "chase", text: (n) => `教練發現${n}過半後容易分心，追趕的鬥志變弱，後追下滑了……` },
  { kind: "bad", stat: "chase", text: (n) => `${n}被前方的馬揚起的沙塵嗆到，後半程不敢貼近追趕，後追下降。` },
  { kind: "bad", stat: "chase", text: (n) => `最後直線${n}猶豫了一下才加速，錯過了後追的時機，後追下滑。` },
  { kind: "bad", stat: "chase", text: (n) => `${n}最近後半程總是軟腳，衝刺的爆發力不如從前，後追下降了……` },
  { kind: "bad", stat: "chase", text: (n) => `換了新騎手節奏配合生疏，${n}後半程加速的時機亂了，後追下滑。` },
  { kind: "bad", stat: "chase", text: (n) => `${n}在彎道被擋住後信心受挫，之後後追總是慢半拍，後追下降。` },
  { kind: "bad", stat: "chase", text: (n) => `訓練中${n}後半程越跑越保守，不敢放開追趕，後追下滑了……` },
];

export interface TrainEventResult {
  kind: "good" | "bad";
  stat: TrainEventStat;
  delta: number;
  text: string;
}

export function rollTrainEvent(
  rng: Rng,
  horse: Horse,
): { horse: Horse; event: TrainEventResult } {
  const kind: TrainEventResult["kind"] = rng() < 0.5 ? "good" : "bad";
  const pool = TRAIN_EVENTS.filter((e) => e.kind === kind);
  const def = pick(rng, pool);
  // Exactly one stat moves, signed by the event's good/bad story.
  // 後追 events move chase (clamped 1~99, may pass the training
  // potential like stat gains pass theirs); the card shows the
  // delta as 後追+N with no % sign (2026-12-20 主人）.
  const rolled = kind === "good" ? randInt(rng, 2, 5) : -randInt(rng, 2, 4);
  if (def.stat === "chase") {
    const chase = clampNum(horse.chase + rolled, 1, 99);
    return {
      horse: { ...horse, chase },
      event: { kind, stat: def.stat, delta: chase - horse.chase, text: def.text(horse.name) },
    };
  }
  const stats = { ...horse.stats };
  const before = stats[def.stat];
  stats[def.stat] = clampNum(before + rolled, STAT_FLOOR, STAT_HARD_CAP);
  const delta = stats[def.stat] - before;
  return {
    horse: { ...horse, stats },
    event: { kind, stat: def.stat, delta, text: def.text(horse.name) },
  };
}

// ---- race model ---------------------------------------------------

// Weighted score by distance and track condition. Short races
// favour 速度， long races 耐力； a heavier track raises the 場地
// weight at the expense of the other two.
export function raceWeights(
  distance: number,
  condition: TrackCondition,
): HorseStats {
  const base =
    distance <= 1200
      ? { stamina: 0.2, speed: 0.55, track: 0.25 }
      : distance <= 1600
        ? { stamina: 0.32, speed: 0.43, track: 0.25 }
        : distance <= 2000
          ? { stamina: 0.45, speed: 0.32, track: 0.23 }
          : { stamina: 0.58, speed: 0.22, track: 0.2 };
  return {
    stamina: base.stamina - condition * 0.03,
    speed: base.speed - condition * 0.04,
    track: base.track + condition * 0.07,
  };
}

export function runnerScore(
  stats: HorseStats,
  distance: number,
  condition: TrackCondition,
): number {
  const w = raceWeights(distance, condition);
  return w.stamina * stats.stamina + w.speed * stats.speed + w.track * stats.track;
}

// 合拍 parts for one runner in one race (2026-12-20
// revision): distance match +aptDistPct, surface match
// +aptSurfacePct (bonus unchanged); distance one step away
// -penDistNearPct (10-12%), two steps away -penDistFarPct
// (16-20%), surface mismatch -penSurfacePct (10-15%). The two
// cuts stack but are capped at APT_PENALTY_CAP_PCT (20%), so
// the total cut for any mismatch is 10-20% before a matching
// bonus offsets part of it.
export function aptParts(
  distApt: DistApt,
  surfaceApt: SurfaceApt,
  tier: HorseTier,
  distance: number,
  surface: "草地" | "泥地",
): { bonusPct: number; penaltyPct: number } {
  const def = HORSE_TIERS[tier];
  const cat = distanceCategory(distance);
  const order: DistApt[] = ["short", "mid", "long"];
  const gap = Math.abs(order.indexOf(distApt) - order.indexOf(cat));
  const surfaceMatch = (surfaceApt === "grass") === (surface === "草地");
  const bonusPct =
    (gap === 0 ? def.aptDistPct : 0) + (surfaceMatch ? def.aptSurfacePct : 0);
  const penaltyPct = Math.min(
    APT_PENALTY_CAP_PCT,
    (gap === 1 ? def.penDistNearPct : gap === 2 ? def.penDistFarPct : 0) +
      (surfaceMatch ? 0 : def.penSurfacePct),
  );
  return { bonusPct, penaltyPct };
}

// Net 合拍 multiplier that settles the race, e.g. 1.15 / 0.80.
export function aptFactor(
  distApt: DistApt,
  surfaceApt: SurfaceApt,
  tier: HorseTier,
  distance: number,
  surface: "草地" | "泥地",
): number {
  const { bonusPct, penaltyPct } = aptParts(
    distApt, surfaceApt, tier, distance, surface,
  );
  return 1 + (bonusPct - penaltyPct) / 100;
}

export function effectiveScore(
  runner: Pick<Runner, "stats" | "distApt" | "surfaceApt" | "aptTier">,
  distance: number,
  surface: "草地" | "泥地",
  condition: TrackCondition,
): number {
  return (
    runnerScore(runner.stats, distance, condition) *
    aptFactor(runner.distApt, runner.surfaceApt, runner.aptTier, distance, surface)
  );
}

// Score the odds are priced from (2026-12-20 RTP
// recalibration, re-tuned with 後追）: same weighted stats as
// effectiveScore, but the 合拍 bonus counts only
// APT_BONUS_PRICING (48%) and the 不合 cut
// APT_PENALTY_PRICING (115%). A distance+surface double match
// is therefore priced a little too long — the fit-reading
// edge that lifts a smart win pick to ~102% while a random
// pick returns ~95.5% (see header simulation).
export function pricingScore(
  runner: Pick<Runner, "stats" | "distApt" | "surfaceApt" | "aptTier">,
  distance: number,
  surface: "草地" | "泥地",
  condition: TrackCondition,
): number {
  const { bonusPct, penaltyPct } = aptParts(
    runner.distApt, runner.surfaceApt, runner.aptTier, distance, surface,
  );
  return (
    runnerScore(runner.stats, distance, condition) *
    (1 + (APT_BONUS_PRICING * bonusPct - APT_PENALTY_PRICING * penaltyPct) / 100)
  );
}

// Exact win/place probabilities under the race model
// (perf = score x weather factor x gaussian form), by
// deterministic quadrature — no Monte-Carlo noise for a
// sharp bettor to farm, and the hopeless longshots price
// honestly instead of hitting a simulation floor. The odds
// price the weather's variance but never this race's actual
// percentages, which are rolled at the start and revealed
// only then.
//
// For a focal runner with performance x, each opponent j is
// behind with probability G(x / score_j), where
// G(r) = P(weather x form < r) is the same for every runner:
// weather uniform integer -10%~+10%, form 1 + N(0, FORM_SD).
// G is tabulated once on a log-ratio grid; the focal
// performance is integrated over the 21 weather values and a
// trapezoid grid for the form. Place probability uses the
// Poisson-binomial count of opponents ahead (top 3 = at
// most 2 ahead).
function normCdf(x: number): number {
  // Abramowitz-Stegun 7.1.26 erf approximation (|eps| < 1.5e-7).
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * ax);
  const erf =
    1 -
    (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t -
      0.284496736) *
      t +
      0.254829592) *
      t *
      Math.exp(-ax * ax);
  return 0.5 * (1 + sign * erf);
}

const G_LOG_MIN = -1.5;
const G_LOG_STEP = 0.0025;
const G_TABLE: number[] = (() => {
  const table: number[] = [];
  for (let logR = G_LOG_MIN; logR <= 1.5 + 1e-9; logR += G_LOG_STEP) {
    const r = Math.exp(logR);
    let sum = 0;
    for (let w = -WEATHER_PCT_RANGE; w <= WEATHER_PCT_RANGE; w++) {
      sum += normCdf((r / (1 + w / 100) - 1) / FORM_SD);
    }
    table.push(sum / (2 * WEATHER_PCT_RANGE + 1));
  }
  return table;
})();

function perfCdfRatio(ratio: number): number {
  if (ratio <= 0) return 0;
  const x = (Math.log(ratio) - G_LOG_MIN) / G_LOG_STEP;
  const i = Math.floor(x);
  if (i < 0) return G_TABLE[0] ?? 0;
  if (i >= G_TABLE.length - 1) return G_TABLE[G_TABLE.length - 1] ?? 1;
  const f = x - i;
  return (G_TABLE[i] ?? 0) * (1 - f) + (G_TABLE[i + 1] ?? 0) * f;
}

// Focal performance multiplier nodes (weather x form) with
// quadrature weights summing to 1.
const FOCAL_NODES: { mult: number; weight: number }[] = (() => {
  const nodes: { mult: number; weight: number }[] = [];
  const zStep = 0.3;
  const zWeights: { z: number; weight: number }[] = [];
  let zTotal = 0;
  for (let z = -4.5; z <= 4.5 + 1e-9; z += zStep) {
    const edge = Math.abs(Math.abs(z) - 4.5) < 1e-9 ? 0.5 : 1;
    const weight =
      (Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI)) * zStep * edge;
    zWeights.push({ z, weight });
    zTotal += weight;
  }
  for (let w = -WEATHER_PCT_RANGE; w <= WEATHER_PCT_RANGE; w++) {
    for (const { z, weight } of zWeights) {
      nodes.push({
        mult: (1 + w / 100) * (1 + z * FORM_SD),
        weight: weight / zTotal / (2 * WEATHER_PCT_RANGE + 1),
      });
    }
  }
  return nodes;
})();

export function raceProbabilities(
  scores: number[],
  chaseProbs: number[] = [],
): {
  win: number[];
  place: number[];
} {
  // chaseProbs[i] = runner i's 後追 trigger probability (0~1).
  // A triggered runner's performance scales by
  // CHASE_TRIGGER_MULT, so each runner's CDF is a two-branch
  // mixture of the common weather/form CDF G, and the focal
  // integration splits into triggered / not-triggered branches
  // — still exact quadrature, no Monte-Carlo noise.
  const n = scores.length;
  const win = new Array<number>(n).fill(0);
  const place = new Array<number>(n).fill(0);
  const chaseP = (i: number) => clampNum(chaseProbs[i] ?? 0, 0, 1);
  for (let i = 0; i < n; i++) {
    const focal = Math.max(scores[i] ?? 0, 0.01);
    const branches = [
      { mult: 1, weight: 1 - chaseP(i) },
      { mult: CHASE_TRIGGER_MULT, weight: chaseP(i) },
    ];
    for (const branch of branches) {
      if (branch.weight <= 0) continue;
      for (const node of FOCAL_NODES) {
        const x = focal * node.mult * branch.mult;
        let winP = 1;
        // dp[c] = probability exactly c opponents are ahead
        // (c capped at 3 = "3 or more", i.e. out of the places).
        const dp = [1, 0, 0, 0];
        for (let j = 0; j < n; j++) {
          if (j === i) continue;
          const sj = Math.max(scores[j] ?? 0, 0.01);
          const pj = chaseP(j);
          const behind =
            (1 - pj) * perfCdfRatio(x / sj) +
            pj * perfCdfRatio(x / (sj * CHASE_TRIGGER_MULT));
          winP *= behind;
          const ahead = 1 - behind;
          for (let c = 3; c >= 0; c--) {
            dp[c] =
              (dp[c] ?? 0) * behind + (c > 0 ? (dp[c - 1] ?? 0) * ahead : 0);
          }
        }
        const w = node.weight * branch.weight;
        win[i] = (win[i] ?? 0) + w * winP;
        place[i] =
          (place[i] ?? 0) + w * ((dp[0] ?? 0) + (dp[1] ?? 0) + (dp[2] ?? 0));
      }
    }
  }
  return { win, place };
}

// Posted odds from pricing scores: payout / probability,
// floored to 0.1, clamped to [1.1, ODDS_CAP]. Deterministic
// — the same card always re-prices to the same odds.
export function computeOdds(
  scores: number[],
  chaseProbs: number[] = [],
): {
  oddsWin: number[];
  oddsPlace: number[];
} {
  const { win, place } = raceProbabilities(scores, chaseProbs);
  const toOdds = (p: number, payout: number) =>
    clampNum(Math.floor((payout / Math.max(p, 1e-12)) * 10) / 10, 1.1, ODDS_CAP);
  return {
    oddsWin: win.map((p) => toOdds(p, BET_PAYOUT_WIN)),
    oddsPlace: place.map((p) => toOdds(p, BET_PAYOUT_PLACE)),
  };
}

// Trigger probabilities as the odds price them: each runner's
// 後追 counted at CHASE_PRICING (72%), so high-後追 horses are
// priced a little too long — the read-the-後追 edge.
export function pricingChaseProbs(runners: Pick<Runner, "chase">[]): number[] {
  return runners.map((r) => (r.chase / 100) * CHASE_PRICING);
}

function npcStats(rng: Rng, mu: number): HorseStats {
  const one = () => Math.round(clampNum(mu + gauss(rng) * NPC_STAT_SD, 20, 115));
  return { stamina: one(), speed: one(), track: one() };
}

const DISTANCES = [1200, 1600, 2000, 2400] as const;

export interface CardConditions {
  distance: number;
  surface: "草地" | "泥地";
}

function makeCard(
  rng: Rng,
  kind: "own" | "bet",
  ownHorse: Horse | null,
  fieldMu: number,
  avoid?: CardConditions,
  avoidNames?: ReadonlySet<string>,
): RaceCard {
  // Conditions refresh every race and never repeat the previous
  // race's distance+surface combo （換場地）, so 合拍 matchups
  // keep rotating.
  let distance = pick(rng, DISTANCES);
  let surface: "草地" | "泥地" = rng() < 0.6 ? "草地" : "泥地";
  for (
    let tries = 0;
    avoid && distance === avoid.distance && surface === avoid.surface && tries < 12;
    tries++
  ) {
    distance = pick(rng, DISTANCES);
    surface = rng() < 0.6 ? "草地" : "泥地";
  }
  const condRoll = rng();
  const condition: TrackCondition = condRoll < 0.55 ? 0 : condRoll < 0.85 ? 1 : 2;
  const taken = new Set<string>(avoidNames);
  if (ownHorse) taken.add(ownHorse.name);
  const takenCoats = new Set<number>();
  if (ownHorse) takenCoats.add(ownHorse.coat);
  const runners: Runner[] = [];
  if (kind === "own" && ownHorse) {
    runners.push({
      name: ownHorse.name,
      coat: ownHorse.coat,
      stats: { ...ownHorse.stats },
      own: true,
      distApt: ownHorse.distApt,
      surfaceApt: ownHorse.surfaceApt,
      aptTier: ownHorse.tier,
      chase: ownHorse.chase,
      oddsWin: 0,
      oddsPlace: 0,
    });
  }
  while (runners.length < FIELD_SIZE) {
    const name = randomHorseName(rng, taken);
    taken.add(name);
    const coat = randomCoat(rng, takenCoats);
    takenCoats.add(coat);
    runners.push({
      name,
      coat,
      stats: npcStats(rng, fieldMu),
      own: false,
      distApt: pick(rng, ["short", "mid", "long"] as const),
      surfaceApt: pick(rng, ["grass", "dirt"] as const),
      aptTier: "mid",
      // NPC 後追 rolls the mid-tier range, in both the own-horse
      // field and the betting field.
      chase: randInt(rng, HORSE_TIERS.mid.chaseLo, HORSE_TIERS.mid.chaseHi),
      oddsWin: 0,
      oddsPlace: 0,
    });
  }
  // Shuffle gate positions so the player's horse is not always #1.
  for (let i = runners.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = runners[i]!;
    runners[i] = runners[j]!;
    runners[j] = tmp;
  }
  const scores = runners.map((r) => pricingScore(r, distance, surface, condition));
  const { oddsWin, oddsPlace } = computeOdds(scores, pricingChaseProbs(runners));
  runners.forEach((r, i) => {
    r.oddsWin = oddsWin[i] ?? 99.9;
    r.oddsPlace = oddsPlace[i] ?? 99.9;
  });
  return {
    id: `${Date.now().toString(36)}-${kind}-${Math.floor(rng() * 1e9).toString(36)}`,
    kind,
    distance,
    surface,
    condition,
    runners,
    oddsVersion: ODDS_VERSION,
  };
}

// NPC field strength for the player's own race: near same-class
// (fair version), rising only slightly with the career record.
export function ownFieldMu(horse: Horse): number {
  const avg = (horse.stats.stamina + horse.stats.speed + horse.stats.track) / 3;
  return (
    avg -
    HORSE_TIERS[horse.tier].fieldOffset +
    horse.wins * 1.2 +
    horse.top3 * 0.4 +
    horse.races * 0.2
  );
}

export function makeOwnCard(
  rng: Rng,
  horse: Horse,
  avoid?: CardConditions,
  avoidNames?: ReadonlySet<string>,
): RaceCard {
  return makeCard(rng, "own", horse, ownFieldMu(horse), avoid, avoidNames);
}
export function makeBetCard(
  rng: Rng = defaultRng,
  avoid?: CardConditions,
  avoidNames?: ReadonlySet<string>,
): RaceCard {
  return makeCard(rng, "bet", null, BET_FIELD_MU, avoid, avoidNames);
}

// Every name already in use in the stable, so freshly drawn
// foal / NPC names avoid repeating an existing horse (own
// horse, retired records, pending foals, both cards' fields).
function existingHorseNames(state: HorseState): Set<string> {
  const names = new Set<string>();
  if (state.horse) names.add(state.horse.name);
  for (const f of state.foals) names.add(f.name);
  for (const r of state.retired) names.add(r.name);
  for (const card of [state.ownCard, state.betCard]) {
    if (card) for (const r of card.runners) names.add(r.name);
  }
  return names;
}

// Re-price a persisted card whose odds were computed under an
// older formula. Pricing is deterministic, so reloads never
// reroll the odds.
function repriceCard(card: RaceCard): RaceCard {
  const scores = card.runners.map((r) =>
    pricingScore(r, card.distance, card.surface, card.condition),
  );
  const { oddsWin, oddsPlace } = computeOdds(scores, pricingChaseProbs(card.runners));
  return {
    ...card,
    oddsVersion: ODDS_VERSION,
    runners: card.runners.map((r, i) => ({
      ...r,
      oddsWin: oddsWin[i] ?? r.oddsWin,
      oddsPlace: oddsPlace[i] ?? r.oddsPlace,
    })),
  };
}

// Fill in whatever the stable is missing: adoption candidates
// when there is no horse, the own-race card once training is
// done, and always a betting card. Cards persist until run, so
// a weak field can never be rerolled by reopening the dialog.
export function ensureHorseCards(
  state: HorseState,
  rng: Rng = defaultRng,
  avoid?: { own?: CardConditions; bet?: CardConditions },
): { state: HorseState; changed: boolean } {
  let next = state;
  let changed = false;
  // One-time balance migration (2026-12-20, 6→2 training
  // points): unadopted foals rolled under the old base/potential
  // ranges carry far more potential headroom than any new foal
  // (old weak/mid total headroom >= 90, new max 66), so reroll
  // that trio once under the new ranges. An adopted horse is
  // never touched; it just trains at 2 points from here on.
  const staleFoals =
    next.foals.length === 3 &&
    next.foals.some(
      (f) =>
        f.price !== HORSE_TIERS[f.tier].price ||
        f.potential.stamina - f.stats.stamina +
          (f.potential.speed - f.stats.speed) +
          (f.potential.track - f.stats.track) >
          70,
    );
  if (!next.horse && (next.foals.length !== 3 || staleFoals)) {
    next = { ...next, foals: makeFoalTrio(rng, existingHorseNames(next)) };
    changed = true;
  }
  // The own-race card is dealt as soon as a horse is adopted, so
  // the next race's distance/surface are known while training
  // points are allocated; it refreshes (new conditions, new
  // field) after every race. Racing itself still requires the
  // 10 training rounds (enforced in runHorseRace).
  if (next.horse && next.horse.races < MAX_RACES && !next.ownCard) {
    next = {
      ...next,
      ownCard: makeOwnCard(rng, next.horse, avoid?.own, existingHorseNames(next)),
    };
    changed = true;
  }
  // Keep the own runner's stats/合拍 in sync with the horse
  // as training progresses, re-pricing odds deterministically
  // so reloads never reroll them.
  if (next.horse && next.ownCard) {
    const horse = next.horse;
    const card = next.ownCard;
    const ownIdx = card.runners.findIndex((r) => r.own);
    const own = ownIdx >= 0 ? card.runners[ownIdx] : undefined;
    if (
      own &&
      (own.stats.stamina !== horse.stats.stamina ||
        own.stats.speed !== horse.stats.speed ||
        own.stats.track !== horse.stats.track ||
        own.distApt !== horse.distApt ||
        own.surfaceApt !== horse.surfaceApt ||
        own.chase !== horse.chase)
    ) {
      const runners = card.runners.map((r, i) =>
        i === ownIdx
          ? {
              ...r,
              stats: { ...horse.stats },
              distApt: horse.distApt,
              surfaceApt: horse.surfaceApt,
              aptTier: horse.tier,
              chase: horse.chase,
            }
          : r,
      );
      const scores = runners.map((r) =>
        pricingScore(r, card.distance, card.surface, card.condition),
      );
      const { oddsWin, oddsPlace } = computeOdds(scores, pricingChaseProbs(runners));
      runners.forEach((r, i) => {
        r.oddsWin = oddsWin[i] ?? r.oddsWin;
        r.oddsPlace = oddsPlace[i] ?? r.oddsPlace;
      });
      next = {
        ...next,
        ownCard: { ...card, runners, oddsVersion: ODDS_VERSION },
      };
      changed = true;
    }
  }
  // One-time re-price of cards dealt before the current 合拍
  // formula, so displayed odds match how the race settles.
  if (next.ownCard && next.ownCard.oddsVersion !== ODDS_VERSION) {
    next = { ...next, ownCard: repriceCard(next.ownCard) };
    changed = true;
  }
  if (!next.betCard) {
    next = {
      ...next,
      betCard: makeBetCard(rng, avoid?.bet, existingHorseNames(next)),
    };
    changed = true;
  } else if (next.betCard.oddsVersion !== ODDS_VERSION) {
    next = { ...next, betCard: repriceCard(next.betCard) };
    changed = true;
  }
  return { state: next, changed };
}

// ---- race settlement ----------------------------------------------

export interface RaceFinisher {
  cardIndex: number;
  name: string;
  coat: number;
  own: boolean;
  stats: HorseStats;
  score: number; // weighted score before weather/form
  weatherPct: number; // this runner's weather factor, -10~+10 (%)
  chase: number; // 後追 value (%), shown before betting
  chaseTriggered: boolean; // 後追 fired: second-half speed x2
  perf: number; // score × weather × form × chase (decides the order)
  rank: number;
}

export interface RaceSettlement {
  weather: RaceWeather;
  order: RaceFinisher[]; // finishers in rank order
}

// Settle one race: the weather and each runner's -10%~+10%
// weather factor are rolled here, at race start — they are
// never stored on the card, so nothing about them can leak
// into the pre-race betting screen.
export function settleRace(
  card: RaceCard,
  rng: Rng = defaultRng,
): RaceSettlement {
  const weather = pick(rng, WEATHER_TYPES);
  const finishers = card.runners.map((r, i) => {
    const score = effectiveScore(r, card.distance, card.surface, card.condition);
    const weatherPct = randInt(rng, -WEATHER_PCT_RANGE, WEATHER_PCT_RANGE);
    // 後追： past halfway, chase% chance the second-half speed
    // doubles (4/3 performance). Rolled at race start like the
    // weather; the value itself is public before betting.
    const chaseTriggered = rng() * 100 < r.chase;
    return {
      cardIndex: i,
      name: r.name,
      coat: r.coat,
      own: r.own,
      stats: r.stats,
      score: Math.round(score * 10) / 10,
      weatherPct,
      chase: r.chase,
      chaseTriggered,
      perf:
        score *
        (1 + weatherPct / 100) *
        (1 + gauss(rng) * FORM_SD) *
        (chaseTriggered ? CHASE_TRIGGER_MULT : 1),
      rank: 0,
    };
  });
  const sorted = [...finishers].sort((a, b) => b.perf - a.perf);
  sorted.forEach((f, i) => {
    f.rank = i + 1;
    f.perf = Math.round(f.perf * 10) / 10;
  });
  return { weather: { id: weather.id, label: weather.label }, order: sorted };
}

export function retireRecord(horse: Horse, early: boolean): RetiredHorse {
  return {
    name: horse.name,
    coat: horse.coat,
    tier: horse.tier,
    stats: { ...horse.stats },
    races: horse.races,
    wins: horse.wins,
    top3: horse.top3,
    prizeTotal: horse.prizeTotal,
    rankHistory: [...horse.rankHistory],
    distApt: horse.distApt,
    surfaceApt: horse.surfaceApt,
    chase: horse.chase,
    early,
    retiredAt: new Date().toISOString(),
  };
}

// Retired records keep only the newest 10 (2026-12-20,
// 主人：只保留最新的10筆，舊的自動刪）; parseRetired and
// the retire paths slice to this cap, newest first.
export const RETIRED_CAP = 10;

// ---- persistence parsing ------------------------------------------

function isStats(v: unknown): v is HorseStats {
  if (!v || typeof v !== "object") return false;
  const s = v as Record<string, unknown>;
  return STAT_KEYS.every(
    (k) => typeof s[k] === "number" && Number.isFinite(s[k]),
  );
}
function isTier(v: unknown): v is HorseTier {
  return v === "weak" || v === "mid" || v === "strong";
}
function isDistApt(v: unknown): v is DistApt {
  return v === "short" || v === "mid" || v === "long";
}
function isSurfaceApt(v: unknown): v is SurfaceApt {
  return v === "grass" || v === "dirt";
}
// Older saves without 距離/場地 fields: derive stable values
// from the id/name hash so the same horse always reads the same.
function hashPick<T>(seed: string, options: readonly T[]): T {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return options[(h >>> 0) % options.length] ?? options[0]!;
}
// Older saves without 後追： derive a stable value inside the
// tier's range from the id hash (same horse, same 後追）, with
// training headroom above it.
function hashChase(seed: string, tier: HorseTier): number {
  const def = HORSE_TIERS[tier];
  let h = 2166136261;
  const s = `${seed}:chase`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return def.chaseLo + ((h >>> 0) % (def.chaseHi - def.chaseLo + 1));
}
const validChase = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= 1 && v <= 99;
function parseFoal(v: unknown): Foal | null {
  if (!v || typeof v !== "object") return null;
  const f = v as Partial<Foal>;
  if (
    typeof f.id !== "string" ||
    typeof f.name !== "string" ||
    typeof f.coat !== "number" ||
    !isTier(f.tier) ||
    typeof f.price !== "number" ||
    !isStats(f.stats) ||
    !isStats(f.potential)
  ) {
    return null;
  }
  return {
    id: f.id,
    name: f.name,
    coat: clampNum(Math.floor(f.coat), 0, COAT_COUNT - 1),
    tier: f.tier,
    price: Math.max(0, Math.floor(f.price)),
    stats: f.stats,
    potential: f.potential,
    distApt: isDistApt(f.distApt)
      ? f.distApt
      : hashPick(f.id, ["short", "mid", "long"] as const),
    surfaceApt: isSurfaceApt(f.surfaceApt)
      ? f.surfaceApt
      : hashPick(`${f.id}:surface`, ["grass", "dirt"] as const),
    chase: validChase(f.chase)
      ? Math.floor(f.chase)
      : hashChase(f.id, f.tier),
    chasePotential: validChase(f.chasePotential)
      ? Math.max(
          validChase(f.chase) ? Math.floor(f.chase) : hashChase(f.id, f.tier),
          Math.floor(f.chasePotential),
        )
      : Math.min(
          99,
          (validChase(f.chase) ? Math.floor(f.chase) : hashChase(f.id, f.tier)) +
            16,
        ),
  };
}
function parseHorse(v: unknown): Horse | null {
  const foal = parseFoal(v);
  if (!foal || !v || typeof v !== "object") return null;
  const h = v as Partial<Horse>;
  const num = (x: unknown) =>
    typeof x === "number" && Number.isFinite(x) ? Math.max(0, Math.floor(x)) : 0;
  return {
    ...foal,
    trainRound: Math.min(TRAIN_ROUNDS, num(h.trainRound)),
    races: Math.min(MAX_RACES, num(h.races)),
    wins: num(h.wins),
    top3: num(h.top3),
    prizeTotal: num(h.prizeTotal),
    rankHistory: Array.isArray(h.rankHistory)
      ? h.rankHistory.filter(
          (r): r is number =>
            typeof r === "number" && r >= 1 && r <= 8,
        ).slice(0, MAX_RACES)
      : [],
    adoptedAt: typeof h.adoptedAt === "string" ? h.adoptedAt : "",
  };
}
function parseCard(v: unknown): RaceCard | null {
  if (!v || typeof v !== "object") return null;
  const c = v as Partial<RaceCard>;
  if (
    typeof c.id !== "string" ||
    (c.kind !== "own" && c.kind !== "bet") ||
    typeof c.distance !== "number" ||
    (c.surface !== "草地" && c.surface !== "泥地") ||
    (c.condition !== 0 && c.condition !== 1 && c.condition !== 2) ||
    !Array.isArray(c.runners) ||
    c.runners.length !== FIELD_SIZE
  ) {
    return null;
  }
  const runners: Runner[] = [];
  for (const r of c.runners) {
    if (!r || typeof r !== "object") return null;
    const rr = r as Partial<Runner>;
    if (
      typeof rr.name !== "string" ||
      typeof rr.coat !== "number" ||
      !isStats(rr.stats) ||
      typeof rr.oddsWin !== "number" ||
      typeof rr.oddsPlace !== "number"
    ) {
      return null;
    }
    runners.push({
      name: rr.name,
      coat: clampNum(Math.floor(rr.coat), 0, COAT_COUNT - 1),
      stats: rr.stats,
      own: rr.own === true,
      distApt: isDistApt(rr.distApt)
        ? rr.distApt
        : hashPick(rr.name, ["short", "mid", "long"] as const),
      surfaceApt: isSurfaceApt(rr.surfaceApt)
        ? rr.surfaceApt
        : hashPick(`${rr.name}:surface`, ["grass", "dirt"] as const),
      aptTier: isTier(rr.aptTier) ? rr.aptTier : "mid",
      chase: validChase(rr.chase)
        ? Math.floor(rr.chase)
        : hashChase(rr.name, "mid"),
      oddsWin: rr.oddsWin,
      oddsPlace: rr.oddsPlace,
    });
  }
  return {
    id: c.id,
    kind: c.kind,
    distance: c.distance,
    surface: c.surface,
    condition: c.condition,
    runners,
    oddsVersion: typeof c.oddsVersion === "number" ? c.oddsVersion : undefined,
  };
}
function parseRetired(v: unknown): RetiredHorse[] {
  if (!Array.isArray(v)) return [];
  const out: RetiredHorse[] = [];
  for (const item of v) {
    if (!item || typeof item !== "object") continue;
    const r = item as Partial<RetiredHorse>;
    if (
      typeof r.name !== "string" ||
      typeof r.coat !== "number" ||
      !isTier(r.tier) ||
      !isStats(r.stats)
    ) {
      continue;
    }
    const num = (x: unknown) =>
      typeof x === "number" && Number.isFinite(x) ? Math.max(0, Math.floor(x)) : 0;
    out.push({
      name: r.name,
      coat: clampNum(Math.floor(r.coat), 0, COAT_COUNT - 1),
      tier: r.tier,
      stats: r.stats,
      races: num(r.races),
      wins: num(r.wins),
      top3: num(r.top3),
      prizeTotal: num(r.prizeTotal),
      rankHistory: Array.isArray(r.rankHistory)
        ? r.rankHistory.filter(
            (x): x is number => typeof x === "number" && x >= 1 && x <= 8,
          )
        : [],
      distApt: isDistApt(r.distApt) ? r.distApt : undefined,
      surfaceApt: isSurfaceApt(r.surfaceApt) ? r.surfaceApt : undefined,
      chase: validChase(r.chase) ? Math.floor(r.chase) : undefined,
      early: r.early === true,
      retiredAt: typeof r.retiredAt === "string" ? r.retiredAt : "",
    });
  }
  return out.slice(0, RETIRED_CAP);
}

export function parseHorseState(raw: string | null): HorseState {
  if (!raw) return { ...EMPTY_HORSE_STATE };
  try {
    const v: unknown = JSON.parse(raw);
    if (!v || typeof v !== "object") return { ...EMPTY_HORSE_STATE };
    const s = v as Partial<HorseState>;
    const num = (x: unknown) =>
      typeof x === "number" && Number.isFinite(x) ? Math.max(0, Math.floor(x)) : 0;
    const foals = Array.isArray(s.foals)
      ? s.foals
          .map(parseFoal)
          .filter((f): f is Foal => f !== null)
          .slice(0, 3)
      : [];
    return {
      horse: parseHorse(s.horse),
      foals,
      ownCard: parseCard(s.ownCard),
      betCard: parseCard(s.betCard),
      retired: parseRetired(s.retired),
      totalRaces: num(s.totalRaces),
      totalWins: num(s.totalWins),
      betPlays: num(s.betPlays),
      betHits: num(s.betHits),
    };
  } catch {
    return { ...EMPTY_HORSE_STATE };
  }
}

// Room payload shape (see roomResponse in actions.ts).
export function horseForRoom(state: HorseState) {
  const foalView = (f: Foal) => ({
    id: f.id,
    name: f.name,
    coat: f.coat,
    tier: f.tier,
    tierLabel: TIER_LABEL[f.tier],
    price: f.price,
    stats: f.stats,
    potential: f.potential,
    grade: potentialGrade(f.potential),
    distApt: f.distApt,
    distAptLabel: DIST_APT_LABEL[f.distApt],
    surfaceApt: f.surfaceApt,
    surfaceAptLabel: SURFACE_APT_LABEL[f.surfaceApt],
    aptDistPct: HORSE_TIERS[f.tier].aptDistPct,
    aptSurfacePct: HORSE_TIERS[f.tier].aptSurfacePct,
    chase: f.chase,
    chasePotential: f.chasePotential,
  });
  const cardView = (c: RaceCard | null) =>
    c
      ? {
          id: c.id,
          kind: c.kind,
          distance: c.distance,
          surface: c.surface,
          condition: CONDITION_LABEL[c.condition],
          runners: c.runners.map((r) => ({
            name: r.name,
            coat: r.coat,
            stats: r.stats,
            own: r.own,
            distAptLabel: DIST_APT_LABEL[r.distApt],
            surfaceAptLabel: SURFACE_APT_LABEL[r.surfaceApt],
            aptFactor: Math.round(
              aptFactor(r.distApt, r.surfaceApt, r.aptTier, c.distance, c.surface) *
                1000,
            ) / 1000,
            chase: r.chase,
            oddsWin: r.oddsWin,
            oddsPlace: r.oddsPlace,
          })),
        }
      : null;
  return {
    trainRounds: TRAIN_ROUNDS,
    trainPoints: TRAIN_POINTS,
    maxRaces: MAX_RACES,
    entryFee: RACE_ENTRY_FEE,
    prizes: [...RACE_PRIZES],
    betStakes: [...BET_STAKES],
    foals: state.horse ? [] : state.foals.map(foalView),
    horse: state.horse
      ? {
          ...foalView(state.horse),
          trainRound: state.horse.trainRound,
          races: state.horse.races,
          wins: state.horse.wins,
          top3: state.horse.top3,
          prizeTotal: state.horse.prizeTotal,
          rankHistory: state.horse.rankHistory,
        }
      : null,
    ownCard: cardView(state.ownCard),
    betCard: cardView(state.betCard),
    retired: state.retired.slice(0, RETIRED_CAP).map((r) => ({
      name: r.name,
      coat: r.coat,
      tierLabel: TIER_LABEL[r.tier],
      stats: r.stats,
      races: r.races,
      wins: r.wins,
      top3: r.top3,
      prizeTotal: r.prizeTotal,
      rankHistory: r.rankHistory,
      distAptLabel: r.distApt ? DIST_APT_LABEL[r.distApt] : null,
      surfaceAptLabel: r.surfaceApt ? SURFACE_APT_LABEL[r.surfaceApt] : null,
      chase: r.chase ?? null,
      early: r.early,
      retiredAt: r.retiredAt,
    })),
    totalRaces: state.totalRaces,
    totalWins: state.totalWins,
    betPlays: state.betPlays,
    betHits: state.betHits,
  };
}
