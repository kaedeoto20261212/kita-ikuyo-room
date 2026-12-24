// 異界・武鬥大會 (2026-12-21 玩家指示): 賽馬場下一行「異界」→
// 分支「武鬥大會」。契約護道者（300 人像池隨機 10 人、資質
// F~SSS、鑽石契約價 F10/E20/D40/C60/B80/A100/S120/SS140/
// SSS160）→ 10 回合培養（每回合 10 點自己分配六數值＋劍與
// 魔法世界觀事件 400 則，物理/魔法敘述不衝突）→ 入圍賽起
// 單淘汰手動戰鬥（攻擊/技能/防禦），贏只有鑽石獎勵，輸落敗引退、
// 奪冠榮譽引退。裝備物理/魔法各 200 件（武器/衣裝各裝一件）、
// 技能各 200 招（最多學 4 招、有冷卻），皆鑽石購買、同系限定。
// 資料 staging: ~/workspace/budokai-2026-12-21/（照規格實作）。
//
// Builder 定案（玩家說先做再調整）：刷新候選 5 鑽石（第一批
// 免費）；防禦=本回合受傷減半＋回復 1.5% 生命（血量×2 後
// 由 3% 減半，見下）；裝備武器/衣裝各只能買一次、裝備後鎖定無法更換（2026-12-21 玩家定案，購買前跳確認）；
// 技能可遺忘（不退款）再學別招；每輪獎勵見 BUDOKAI_REWARDS。
//
// 裝備/技能稀有度＋貨架 (2026-12-21 玩家指示)：依弱到強分
// 普通/高級/稀有/史詩/傳奇/神話（只用標籤區分、名稱原色，
// 2026-12-21 玩家指示改回；標籤顏色在 client budokaiUi.tsx）；
// 裝備屋/技能屋一次只上架 20 件
// （裝備武器衣裝各 10），花鑽石刷新換一批。Builder 定案：
// 稀有度依價格分階（價格本就弱→強）、上架依稀有度加權抽
// （越稀有越少出現）、刷新 5 鑽石（與契約刷新同價、第一批
// 免費）、貨架依護道者系別上架並持久化（重整不重抽）、
// 已裝備/已學的不進新貨架。
//
// 技能加強 (2026-12-21 玩家指示，規格 budokai-2026-12-21/
// SKILL-BUFF-ARTIFACT-EDIT-SPEC.md)：強/貴技能性價比校準，
// 普通/高級不變、稀有×1.05/史詩×1.18/傳奇×1.35/神話×1.55
// （倍率與效果%同步放大、%封頂），傳奇/神話持續+1回合、
// 神話連擊+1擊；強擊平均倍率稀有2.68/史詩3.46/傳奇4.45/
// 神話6.00。價格/冷卻/獎勵/契約價/對手參數不變（對手技能池
// cap+30 自動吃到加強，屬預期對沖）。說明數字與引擎實效一致
// （反擊次數/持續疊層等未實作條款已自說明移除）。
//
// 技能擴充 v2 (2026-12-21 玩家指示)：物理/魔法各加 100 招
// (phys_101~200/mag_101~200，總各 200 共 400 招；新招稀有度
// 每系普通30/高級25/稀有20/史詩12/傳奇8/神話5，價格門檻與
// 貨架權重不變）；舊 200 招稽核稀有以上平凡名 80 招改名更
// 酷炫（≤6 字）並小幅加強次要效果參數（不超過同類型最強太多）、
// 1 招只補效果，ID/價格/冷卻不變存檔相容；400 招名稱/敘述/
// 效果簽名（類型+價格+冷卻+全部 params）全不重複（舊 6 組
// 簽名相同已微調去重）。模擬（每組 4,000 屆）：SSS 頂裝舊四招
// 奪冠 76.8%→79.8%、新神話四招 84.9%、SSS 中階 1.1%→2.6%，
// 未暴漲。資料 staging: budokai-2026-12-21/data/skills-v2-*.json。
//
// 裝備擴充 v2 (2026-12-21 玩家指示)：物理/魔法各加 100 件
// (phy/mag-wpn/arm-051~100，總各 200 共 400 件、武器衣裝各半；
// 新件稀有度每系普通30/高級25/稀有20/史詩12/傳奇8/神話5，
// 越稀有名稱越酷炫、數值組合越多（神話 5~6 項）價格越貴
// 5~125 鑽，價格門檻與貨架權重不變）；舊 200 件稽核稀有
// 以上平凡名 21 件改名更酷炫（例：精鋼長弓→裂空精鋼長弓、
// 賢者法杖→大賢者天啟法杖），ID/價格/數值不變存檔相容；
// 400 件名稱/敘述/效果簽名（部位+價格+六數值）全不重複
// （舊 20 組跨系簽名相同已微調次要數值 +1 去重、只加不減）。
// 模擬（每組 4,000 屆）：SSS 頂裝新神話裝（永劫大劍+蓬萊
// 鎧甲）奪冠 78.6%、舊神話裝同新池 79.2%，未暴漲；SSS 中階
// 2.6% 不變。資料 staging: budokai-2026-12-21/data/
// equipment-v2-*.json。
//
// 血量 2000 全等比＋前期輪次 (2026-12-21 玩家指示)：C 基準血
// 1000→2000，資質血/加點血（15→30/點）/培養事件血增減/裝備
// 血加成/血量下限（200→400）全部×2；補血/護盾/再生/吸血上限/
// 防禦回復等以最大血量%計算的效果%÷2（技能 params 與說明數字
// 同步減半，絕對量不變），傷害倍率/斬殺門檻%/持續傷害不改，
// 戰鬥約變長 2 倍。賽程前期加 4 輪：入圍賽（贏無獎勵）→512強
// 1鑽→256強5鑽→128強10鑽→64強起照舊（20/40/70/110/160/250）；
// 輸任一場（含入圍賽）落敗引退。對手前期資質/培養點數/裝備
// 持有率/技能數（入圍0~1招階梯上移、決賽4招，玩家追加定案）/
// 價格上限下限（下限=上限55%，中間版調強）階梯接到 64 強。
// 舊存檔以 hpScale2/earlyRoundsV2 旗標一次性轉換（血×2、
// 護道者勝場與進行中賽程輪次 +4 對齊新賽程，不重置）。
//
// 防拖局領域效果 (2026-12-22 玩家回報護盾/補血流互打不
// 死、161 回合自動戰鬥被上限鎖死，玩家定案)：第 50 回合
// 場地發動「狂暴領域」、雙方攻擊與爆擊傷害翻倍，第 80
// 回合發動「極限領域」再翻倍一次（累計攻擊×4、爆傷×4），
// 防禦/血量/命中/閃避/爆擊率都不動，紀錄各一句醒目 sys
// 提示、戰鬥畫面顯示領域名稱與倍率徽章；第 99 回合結算
// 後仍未分勝負，依剩餘血量比例判勝負（比例相同判玩家
// 勝），紀錄一句說明，獎勵/引退流程照常。超過 99 回合的
// 舊進行中戰鬥下一回合先補上領域翻倍、結算後即強制判定，
// 不必重開。第 49 回合前數值與改版前完全一致。
//
// 各資質使用紀錄 (2026-12-22 玩家指示)：引退紀錄只顯示角色名＋
// 資質（系別/性別標籤隱藏），最下方加各資質使用率/勝率。
// gradeUsage 累計各資質使用次數（契約一位 +1）/勝場/出戰場次
// （每場戰鬥結算 +1 場、贏再 +1 勝），使用率=該資質使用次數/
// 總使用次數、勝率=勝場/出戰場次。引退紀錄只留最新 10 筆，
// 故累計另存不隨引退截斷；舊存檔無 gradeUsage 時由現有引退
// 紀錄＋目前護道者推算（落敗引退出戰=勝場+1、榮譽/解除=勝場），
// 之後契約/戰鬥結算即時累計並隨存檔持久化，不壞舊檔。
//
// 同資質數值隨機分配 (2026-12-22 玩家指示)：同資質不再人人
// 同一組起始數值。總預算以加點換算 POINT_VALUE 正規化（血30/
// 攻2/防1.5/命1/閃1/爆0.8 每點，不把原始數字直接相加），
// 每項先抽基準 0.8~1.2 倍、再等比縮放回該資質原總預算、
// 單項夾在基準 ±25% 內（殘差再分配），平均值與改版前基準
// 相同、總預算固定（僅四捨五入小誤差），不整體變強/變弱。
// 適用新生成的契約候選人（刷新重抽）與新對手；已契約/養成
// 中/引退與已出現的候選人數值不改寫，舊存檔相容。
//
// 技能擴充 v3 新類型 (2026-12-24 玩家指示)：物理/魔法各加
// 50 招（phys_201~250/mag_201~250，總各 250 共 500 招），
// 新類型：攻擊後護盾 shieldStrike、中毒 poison（每回合依
// 最大生命%扣血、無視護盾、疊加上限 3 層）、攻擊後加爆擊/
// 閃避/命中 empowerStrike、無敵 1 回合 invincible、閃避後
// 小護盾 dodgeShield（觸發上限）、無視一半閃避 sureStrike、
// 高連段高傷自虛弱 recklessCombo、降對方攻/防/閃避 weaken、
// 不死 1 回合留 1 血 undying、極低機率即死 deathStrike
// （血量比例越高機率越低、長冷卻高稀有）、被動重生一次
// revive（每場只觸發一次）。稀有度/價格/貨架/每人 4 招照舊，
// 對手 AI 階梯技能池自動包含新招。無敵/不死以「對手行動
// 結束」為 1 回合界線（先後手都剛好擋對手一次行動），不走
// 回合末倒數；防拖局 50/80/99 照舊，中毒%扣血與即死皆不
// 放大領域倍率、99 回合強制判定保證終結。

import {
BUDOKAI_CHARS,
BUDOKAI_EQUIPMENT,
BUDOKAI_EVENTS,
BUDOKAI_SKILLS,
} from "./budokaiData";

export type BudokaiCls = "physical" | "magic";
export type StatKey = "hp" | "atk" | "def" | "hit" | "eva" | "crit";
export interface BudokaiStats {
  hp: number; atk: number; def: number;
  hit: number; eva: number; crit: number;
}
export const STAT_KEYS: StatKey[] = ["hp", "atk", "def", "hit", "eva", "crit"];
export const STAT_LABEL: Record<StatKey, string> = {
  hp: "血量", atk: "攻擊", def: "防禦", hit: "命中", eva: "閃避", crit: "爆擊",
};
// 每點加點換算（玩家 2026-12-21 討論定案方向）
export const POINT_VALUE: Record<StatKey, number> = {
  hp: 30, atk: 2, def: 1.5, hit: 1, eva: 1, crit: 0.8,
};

export interface GradeDef {
  grade: string; price: number; weight: number; stats: BudokaiStats;
}
// 命中/閃避基準值 10（2026-12-21 玩家更正）：起始值以 10 為
// 基準依資質增減（原 -2→8、原 0→10、原 +1→11），顯示無 + 無 -、
// 不出現負數（下限夾 0）。戰鬥公式以 (命中-10)、(閃避-10) 代入
// 原公式，命中率與舊制完全相同。加點/事件/裝備/技能的增減量
// 本身不變。舊存檔在 parseBudokaiState 以 hitEvaBase10 旗標
// 一次性 +10 轉換。
export const HIT_EVA_BASE = 10;
// 起始 C：血2000 攻100（2026-12-21 血量全等比×2） 防20 命中10 閃避10 爆擊5；資質倍率收窄版
export const GRADES: GradeDef[] = [
  { grade: "F", price: 10, weight: 25, stats: { hp: 1560, atk: 78, def: 16, hit: 8, eva: 8, crit: 3.9 } },
  { grade: "E", price: 20, weight: 22, stats: { hp: 1700, atk: 85, def: 17, hit: 8, eva: 8, crit: 4.2 } },
  { grade: "D", price: 40, weight: 18, stats: { hp: 1860, atk: 93, def: 19, hit: 9, eva: 9, crit: 4.7 } },
  { grade: "C", price: 60, weight: 14, stats: { hp: 2000, atk: 100, def: 20, hit: 10, eva: 10, crit: 5 } },
  { grade: "B", price: 80, weight: 9, stats: { hp: 2140, atk: 107, def: 21, hit: 11, eva: 11, crit: 5.4 } },
  { grade: "A", price: 100, weight: 6, stats: { hp: 2300, atk: 115, def: 23, hit: 12, eva: 12, crit: 5.8 } },
  { grade: "S", price: 120, weight: 3.5, stats: { hp: 2480, atk: 124, def: 25, hit: 12, eva: 12, crit: 6.2 } },
  { grade: "SS", price: 140, weight: 1.8, stats: { hp: 2720, atk: 136, def: 27, hit: 14, eva: 14, crit: 6.8 } },
  { grade: "SSS", price: 160, weight: 0.7, stats: { hp: 2960, atk: 148, def: 30, hit: 15, eva: 15, crit: 7.4 } },
];
export const gradeDef = (g: string): GradeDef =>
  GRADES.find((x) => x.grade === g) ?? GRADES[3]!;

export const TRAIN_ROUNDS = 10;
export const TRAIN_POINTS = 10;
export const REFRESH_COST = 5;
// 每位護道者最多買/裝 4 招技能（2026-12-21 玩家指示由 3 改 4；
// 技能屋購買上限、護道者卡、戰鬥按鈕、自動選技皆讀此常數或
// skillIds 陣列，舊存檔 3 招直接相容、可再學第 4 招）。
export const MAX_SKILLS = 4;

// 防拖局領域效果 (2026-12-22 玩家定案)：第 50 回合「狂暴
// 領域」雙方攻擊與爆擊傷害翻倍、第 80 回合「極限領域」
// 再翻倍（累計攻擊×4、爆傷×4，其餘數值不動）；第 99
// 回合強制依剩餘血量比例判定。
export const FRENZY_TURNS = [50, 80] as const;
export const MAX_BATTLE_TURN = 99;
/** 該回合應達到的狂暴層數：49 回合前 0、50~79 回合 1、80 回合起 2。 */
export const frenzyLevelForTurn = (turn: number): number =>
  turn >= FRENZY_TURNS[1] ? 2 : turn >= FRENZY_TURNS[0] ? 1 : 0;
/** 領域攻擊/爆傷倍率：層數 0/1/2 → ×1/×2/×4。 */
export const frenzyMultiplier = (level: number): number => 2 ** level;

// 稀有度（弱→強）：依價格分階。裝備 5~125 鑽、技能 10~150 鑽，
// 兩邊門檻不同（每系裝備各階約 50/45/40/28/22/15 件）。
// client budokaiUi.tsx 有一份鏡像（標籤顏色），改門檻要兩邊一起改。
export const RARITY_LABELS = ["普通", "高級", "稀有", "史詩", "傳奇", "神話"] as const;
const EQUIP_RARITY_CAPS = [12, 28, 52, 80, 103];
const SKILL_RARITY_CAPS = [25, 45, 70, 95, 120];
export function rarityTier(kind: "equipment" | "skill", price: number): number {
  const caps = kind === "equipment" ? EQUIP_RARITY_CAPS : SKILL_RARITY_CAPS;
  const tier = caps.findIndex((cap) => price <= cap);
  return tier === -1 ? RARITY_LABELS.length - 1 : tier;
}
export const rarityLabel = (kind: "equipment" | "skill", price: number): string =>
  RARITY_LABELS[rarityTier(kind, price)] ?? "普通";
// 上架加權：越稀有越少出現（每件權重，普通→神話）。
const RARITY_WEIGHTS = [80, 60, 42, 26, 14, 7];
export const SHOP_STOCK_SIZE = 20;
export const SHOP_REFRESH_COST = 5;
export const ROUND_LABELS = [
  "入圍賽", "512強", "256強", "128強", "64強",
  "32強", "16強", "8強", "4強", "決賽",
];
// 每贏一場獎勵（玩家 2026-12-21 定、2026-12-22 後段加碼）：
// 只有鑽石，入圍賽贏無獎勵、512強1/256強5/128強10、
// 64強往上 20/40/70/150/250/500（8強150/4強250/決賽奪冠500）。
export const BUDOKAI_REWARDS = [0, 1, 5, 10, 20, 40, 70, 150, 250, 500];

export interface Candidate {
  charId: number; name: string; gender: string; cls: BudokaiCls;
  grade: string; price: number; stats: BudokaiStats; personality: string;
}
export interface Guardian {
  charId: number; name: string; gender: string; cls: BudokaiCls;
  grade: string; stats: BudokaiStats; personality: string; trainRound: number;
  usedEvents: number[]; weaponId: string | null; armorId: string | null;
  skillIds: string[]; wins: number; contractedAt: string;
}
export interface RetiredRecord {
  charId: number; name: string; cls: BudokaiCls; grade: string;
  result: "落敗引退" | "榮譽引退" | "解除契約";
  wins: number; retiredAt: string;
}

// 各資質使用紀錄累計（2026-12-22）：uses=契約次數、
// wins=累計勝場、battles=累計出戰場次（勝+敗）。
export interface GradeUsage { uses: number; wins: number; battles: number }
export type GradeUsageMap = Record<string, GradeUsage>;

export const emptyGradeUsage = (): GradeUsageMap =>
  Object.fromEntries(GRADES.map((g) => [g.grade, { uses: 0, wins: 0, battles: 0 }]));

const saneCount = (v: unknown): number =>
  typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;

/** 已存 gradeUsage 正規化：只認 F~SSS、缺漏補 0、負數/非數夾 0。 */
export function normalizeGradeUsage(raw: unknown): GradeUsageMap {
  const out = emptyGradeUsage();
  if (raw && typeof raw === "object") {
    for (const g of GRADES) {
      const v = (raw as Record<string, Partial<GradeUsage> | undefined>)[g.grade];
      if (v && typeof v === "object") {
        out[g.grade] = {
          uses: saneCount(v.uses), wins: saneCount(v.wins),
          battles: Math.max(saneCount(v.battles), saneCount(v.wins)),
        };
      }
    }
  }
  return out;
}

/**
 * 舊存檔無 gradeUsage 時推算：現有引退紀錄（最新 10 筆）每筆
 * 使用 +1、勝場 += wins、出戰 += wins +（落敗引退再 +1 敗場）；
 * 目前護道者使用 +1、勝場/出戰 += 目前勝場（尚未落敗）。
 * guardianWins 傳轉換前原值，避免前期輪次 +4 對齊灌水勝場。
 */
export function seedGradeUsage(
  retired: RetiredRecord[],
  guardian: { grade: string; wins: number } | null,
): GradeUsageMap {
  const out = emptyGradeUsage();
  const add = (grade: string, uses: number, wins: number, battles: number) => {
    const cur = out[grade];
    if (!cur) return;
    cur.uses += uses; cur.wins += wins; cur.battles += battles;
  };
  for (const r of retired) {
    const wins = saneCount(r.wins);
    add(r.grade, 1, wins, wins + (r.result === "落敗引退" ? 1 : 0));
  }
  if (guardian) {
    const wins = saneCount(guardian.wins);
    add(guardian.grade, 1, wins, wins);
  }
  return out;
}

/** 累計一筆（契約 uses+1／戰鬥結算 battles+1、贏再 wins+1），回傳新 map。 */
export function bumpGradeUsage(
  usage: GradeUsageMap, grade: string, delta: Partial<GradeUsage>,
): GradeUsageMap {
  const cur = usage[grade] ?? { uses: 0, wins: 0, battles: 0 };
  return {
    ...emptyGradeUsage(), ...usage,
    [grade]: {
      uses: cur.uses + (delta.uses ?? 0),
      wins: cur.wins + (delta.wins ?? 0),
      battles: cur.battles + (delta.battles ?? 0),
    },
  };
}

type EffectKind =
  | "atkPct" | "defPct" | "critBonus" | "evaBonus" | "hitBonus"
  | "dmgRed" | "counter" | "hitPen" | "critPen" | "defPen"
  | "dot" | "regen" | "stun"
  // v3 新類型狀態：atkPen/evaPen 弱化、poison 中毒（value=
  // 每層最大生命%、value2=層數）、invincible 無敵、undying
  // 不死、dodgeShield 閃避護盾（value=每次護盾%、value2=
  // 剩餘觸發次數）。
  | "atkPen" | "evaPen" | "poison" | "invincible" | "undying"
  | "dodgeShield";
interface Effect { kind: EffectKind; turns: number; value: number; value2: number }
interface FighterState {
  hp: number; shield: number; shieldTurns: number; reflect: number;
  effects: Effect[]; cooldowns: Record<string, number>;
  // 被動重生 (v3)：本場是否已觸發（每場只重生一次，舊存檔
  // 無此欄位讀作未觸發）。
  reviveUsed?: boolean;
}
export interface Opponent {
  charId: number; name: string; gender: string; cls: BudokaiCls;
  grade: string; stats: BudokaiStats; personality: string; skillIds: string[];
  weaponName: string | null; armorName: string | null;
}
export interface BattleState {
  round: number; turn: number; opponent: Opponent;
  player: FighterState; opp: FighterState;
  // 領域效果已套用層數 (2026-12-22 防拖局)：0=未發動、
  // 1=狂暴領域（第50回合攻擊/爆傷翻倍）、2=極限領域
  // （第80回合再翻倍）。舊進行中戰鬥無此
  // 欄位讀作 0，下一回合依回合數補上翻倍與提示。
  frenzyLevel?: number;
}
export interface BudokaiState {
  introSeen: boolean;
  candidates: Candidate[];
  guardian: Guardian | null;
  battle: BattleState | null;
  retired: RetiredRecord[];
  // 各資質使用紀錄累計（2026-12-22）：契約/戰鬥結算即時累計，
  // 不隨引退紀錄最新 10 筆截斷；舊存檔 parse 時推算補齊。
  gradeUsage: GradeUsageMap;
  totalContracts: number; totalWins: number; championships: number;
  // 裝備屋/技能屋貨架（2026-12-21）：各 20 件 id，依 stockCls
  // 系別上架；護道者換系別時免費重抽、刷新付鑽石換一批。
  equipStock: string[];
  skillStock: string[];
  stockCls: BudokaiCls | null;
  // 命中/閃避基準 10 轉換旗標（2026-12-21）：舊存檔無此旗標時
  // parseBudokaiState 把候選/護道者/對手命中閃避各 +10 並設旗標，
  // 之後不再重複轉換。新存檔一開始就是 true。
  hitEvaBase10: boolean;
  // 血量 2000 全等比轉換旗標（2026-12-21）：舊存檔無此旗標時
  // parseBudokaiState 把候選/護道者/對手血量、進行中戰鬥雙方
  // 目前血量與護盾各×2、再生效果%÷2，只轉一次。
  hpScale2: boolean;
  // 前期輪次轉換旗標（2026-12-21）：舊存檔賽程從 64 強起算，
  // 無此旗標時護道者勝場與進行中戰鬥輪次各 +4 對齊新賽程
  // （入圍賽/512/256/128 在前），進行中賽程不重置、只轉一次。
  earlyRoundsV2: boolean;
}

export function parseBudokaiState(raw: string | null): BudokaiState {
  const empty: BudokaiState = {
    introSeen: false, candidates: [], guardian: null, battle: null,
    retired: [], gradeUsage: emptyGradeUsage(),
    totalContracts: 0, totalWins: 0, championships: 0,
    equipStock: [], skillStock: [], stockCls: null,
    hitEvaBase10: true, hpScale2: true, earlyRoundsV2: true,
  };
  if (!raw) return empty;
  try {
    const p = JSON.parse(raw) as Partial<BudokaiState>;
    // 新畫風300人 (2026-12-24)：舊存檔 guardian/candidates/
    // opponent 依 charId 覆寫 name/gender/cls 為新表（名字配合
    // 圖面、系別依圖面武器）、personality 清空（個性已拿掉）；
    // 數值/裝備/技能/勝場不動，cls 改變時已買裝備技能保留不
    // 沒收（僅新購買照新 cls 限制）。
    const fill = <T extends { charId: number; name: string; cls: BudokaiCls; personality?: string; gender?: string }>(x: T): T => {
      const ch = BUDOKAI_CHARS[x.charId];
      return ch
        ? { ...x, name: ch.name, gender: ch.gender, cls: ch.cls as BudokaiCls, personality: "" }
        : { ...x, personality: "" };
    };
    // 舊制命中/閃避（基準 0、可負）→ 基準 10：各 +10、下限夾 0，
    // 只轉一次（旗標隨下一次存檔持久化；未持久化前每次 parse 都
    // 從舊值轉換，結果一致、不會疊加）。
    const convert = !p.hitEvaBase10;
    const shift = <T extends { stats: BudokaiStats }>(x: T): T =>
      convert
        ? {
            ...x,
            stats: {
              ...x.stats,
              hit: Math.max(0, x.stats.hit + HIT_EVA_BASE),
              eva: Math.max(0, x.stats.eva + HIT_EVA_BASE),
            },
          }
        : x;
    // 血量全等比×2（2026-12-21）：本體血量×2（裝備血已在資料
    // ×2，effectiveStats 自動跟上）；進行中戰鬥目前血量/護盾×2
    // 維持比例、再生%÷2 與新技能參數一致。旗標未持久化前每次
    // parse 都從舊值轉換，結果一致、不疊加。
    const hpConvert = !p.hpScale2;
    const hpShift = <T extends { stats: BudokaiStats }>(x: T): T =>
      hpConvert
        ? { ...x, stats: { ...x.stats, hp: round1(x.stats.hp * 2) } }
        : x;
    const fighterShift = (f: FighterState): FighterState =>
      hpConvert
        ? {
            ...f, hp: f.hp * 2, shield: f.shield * 2,
            effects: f.effects.map((e) =>
              e.kind === "regen" ? { ...e, value: e.value / 2 } : e),
          }
        : f;
    // 前期輪次（2026-12-21）：舊勝場/輪次 +4 對齊新賽程
    // （舊 0 勝=64強 → 新 4 勝=64強），不重置進行中賽程。
    const roundShift = p.earlyRoundsV2 ? 0 : 4;
    return {
      // 引退紀錄只留最新 10 筆（落敗+榮譽+解除合計，2026-12-21
      // 玩家定案）：新增時 actions 已 slice(0,10)，舊存檔超過
      // 10 筆在載入時截斷保留最新 10（清單新→舊排序）。
      ...empty, ...p,
      // 引退紀錄同樣依 charId 覆寫名字/系別配合新圖面。
      retired: (p.retired ?? []).slice(0, 10).map((r) => {
        const ch = BUDOKAI_CHARS[r.charId];
        return ch ? { ...r, name: ch.name, cls: ch.cls as BudokaiCls } : r;
      }),
      // 各資質使用紀錄（2026-12-22）：有累計欄位就正規化沿用；
      // 舊存檔無此欄位由現有引退紀錄＋目前護道者推算（護道者
      // 勝場用前期輪次 +4 對齊前的原值），隨下一次存檔持久化，
      // 未持久化前每次 parse 推算結果一致、不疊加。
      gradeUsage: p.gradeUsage
        ? normalizeGradeUsage(p.gradeUsage)
        : seedGradeUsage(
            (p.retired ?? []).slice(0, 10),
            p.guardian ? { grade: p.guardian.grade, wins: p.guardian.wins } : null,
          ),
      candidates: (p.candidates ?? []).map((c) => hpShift(shift(fill(c)))),
      guardian: p.guardian
        ? {
            ...hpShift(shift(fill(p.guardian))),
            wins: p.guardian.wins + roundShift,
          }
        : null,
      battle: p.battle
        ? {
            ...p.battle, round: p.battle.round + roundShift,
            opponent: hpShift(shift(fill(p.battle.opponent))),
            player: fighterShift(p.battle.player),
            opp: fighterShift(p.battle.opp),
          }
        : null,
      equipStock: p.equipStock ?? [], skillStock: p.skillStock ?? [],
      stockCls: p.stockCls ?? null,
      hitEvaBase10: true, hpScale2: true, earlyRoundsV2: true,
    };
  } catch {
    return empty;
  }
}

const rnd = (n: number) => Math.floor(Math.random() * n);
const pick = <T,>(arr: readonly T[]): T => arr[rnd(arr.length)] ?? arr[0]!;
const round1 = (v: number) => Math.round(v * 10) / 10;

function rollGrade(weights?: number[]): GradeDef {
  const ws = weights ?? GRADES.map((g) => g.weight);
  const total = ws.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < GRADES.length; i++) {
    r -= ws[i] ?? 0;
    if (r <= 0) return GRADES[i]!;
  }
  return GRADES[GRADES.length - 1]!;
}

/**
 * 數值總預算（加點等值點數）：六項各除以 POINT_VALUE 再相加。
 * 血量尺度與其他項不同，必須這樣正規化才可比較/守恆，
 * 不可把原始數字直接相加。
 */
export const statPointBudget = (s: BudokaiStats): number =>
  STAT_KEYS.reduce((a, k) => a + s[k] / POINT_VALUE[k], 0);

// 同資質隨機分配範圍 (2026-12-22 玩家指示)：每項先抽基準的
// 0.8~1.2 倍，再等比縮放回該資質原總預算；縮放後單項硬夾在
// 基準 ±25% 內（避免極端爆擊/命中/閃避或單項歸零），夾掉的
// 殘差依基準比例再分配給還有空間的項目，總預算守恆、平均
// 與原基準相同。命中/閃避仍以 10 為基準顯示、無負數（下限
// 基準×0.75 > 0），爆擊顯示不帶 % 的既有規則不變。
export const STAT_ROLL_MIN = 0.8;
export const STAT_ROLL_MAX = 1.2;
export const STAT_ROLL_CAP = 0.25;

/** 新生成角色的起始數值：同資質總預算固定、六項分配隨機。 */
export function rollGradeStats(
  grade: GradeDef | string,
  rng: () => number = Math.random,
): BudokaiStats {
  const base = (typeof grade === "string" ? gradeDef(grade) : grade).stats;
  const baseP = {} as Record<StatKey, number>;
  for (const k of STAT_KEYS) baseP[k] = base[k] / POINT_VALUE[k];
  const budget = STAT_KEYS.reduce((a, k) => a + baseP[k], 0);
  const p = {} as Record<StatKey, number>;
  for (const k of STAT_KEYS) {
    p[k] = baseP[k] * (STAT_ROLL_MIN + rng() * (STAT_ROLL_MAX - STAT_ROLL_MIN));
  }
  const scale = budget / STAT_KEYS.reduce((a, k) => a + p[k], 0);
  for (const k of STAT_KEYS) p[k] *= scale;
  // 夾 ±25% 後把殘差再分配，迭代到總預算守恆（通常 1~2 輪）。
  for (let iter = 0; iter < 12; iter++) {
    for (const k of STAT_KEYS) {
      p[k] = Math.min(
        baseP[k] * (1 + STAT_ROLL_CAP),
        Math.max(baseP[k] * (1 - STAT_ROLL_CAP), p[k]),
      );
    }
    const residual = budget - STAT_KEYS.reduce((a, k) => a + p[k], 0);
    if (Math.abs(residual) < 1e-9) break;
    const eligible = STAT_KEYS.filter((k) =>
      residual > 0
        ? p[k] < baseP[k] * (1 + STAT_ROLL_CAP) - 1e-9
        : p[k] > baseP[k] * (1 - STAT_ROLL_CAP) + 1e-9,
    );
    if (eligible.length === 0) break;
    const denom = eligible.reduce((a, k) => a + baseP[k], 0);
    for (const k of eligible) p[k] += (residual * baseP[k]) / denom;
  }
  const out = {} as BudokaiStats;
  for (const k of STAT_KEYS) out[k] = round1(p[k] * POINT_VALUE[k]);
  return out;
}

/** 一次隨機挑 10 人：300 池不重複、名字固定用圖面名、資質每次刷新隨機搭配。 */
export function rollCandidates(): Candidate[] {
  const ids = new Set<number>();
  while (ids.size < 10) ids.add(rnd(BUDOKAI_CHARS.length));
  return [...ids].map((charId) => {
    const ch = BUDOKAI_CHARS[charId]!;
    const g = rollGrade();
    return {
      charId: ch.id, name: ch.name, gender: ch.gender,
      cls: ch.cls as BudokaiCls, grade: g.grade, price: g.price,
      stats: rollGradeStats(g), personality: "",
    };
  });
}

export function ensureCandidates(state: BudokaiState): BudokaiState {
  if (state.guardian) return state;
  if (state.candidates.length !== 10) {
    return { ...state, candidates: rollCandidates() };
  }
  return state;
}

export const equipmentById = (id: string | null) =>
  id ? BUDOKAI_EQUIPMENT.find((e) => e.id === id) ?? null : null;
export const skillById = (id: string) =>
  BUDOKAI_SKILLS.find((s) => s.id === id) ?? null;

// ---------- 裝備屋/技能屋貨架（一次 20 件、鑽石刷新） ----------
/** 依稀有度加權、不重複抽 n 件 id。 */
function rollStockIds<T extends { id: string; price: number }>(
  pool: readonly T[], kind: "equipment" | "skill", n: number,
): string[] {
  const rest = pool.map((item) => ({
    id: item.id,
    weight: RARITY_WEIGHTS[rarityTier(kind, item.price)] ?? 1,
  }));
  const out: string[] = [];
  while (out.length < n && rest.length > 0) {
    const total = rest.reduce((a, x) => a + x.weight, 0);
    let r = Math.random() * total;
    let idx = rest.length - 1;
    for (let i = 0; i < rest.length; i++) {
      r -= rest[i]!.weight;
      if (r <= 0) { idx = i; break; }
    }
    out.push(rest.splice(idx, 1)[0]!.id);
  }
  return out;
}

/** 裝備貨架：護道者同系武器 10＋衣裝 10，已裝備的不上架。 */
export function rollEquipStock(g: Guardian): string[] {
  const half = SHOP_STOCK_SIZE / 2;
  const weapons = BUDOKAI_EQUIPMENT.filter(
    (e) => e.cls === g.cls && e.slot === "weapon" && e.id !== g.weaponId,
  );
  const armors = BUDOKAI_EQUIPMENT.filter(
    (e) => e.cls === g.cls && e.slot === "armor" && e.id !== g.armorId,
  );
  return [
    ...rollStockIds(weapons, "equipment", half),
    ...rollStockIds(armors, "equipment", half),
  ];
}

/** 技能貨架：護道者同系 20 招，已學的不上架。 */
export function rollSkillStock(g: Guardian): string[] {
  const pool = BUDOKAI_SKILLS.filter(
    (s) => s.cls === g.cls && !g.skillIds.includes(s.id),
  );
  return rollStockIds(pool, "skill", SHOP_STOCK_SIZE);
}

const stockValid = (
  ids: string[], cls: BudokaiCls,
  lookup: (id: string) => { cls: string } | null,
) =>
  ids.length === SHOP_STOCK_SIZE
  && new Set(ids).size === ids.length
  && ids.every((id) => lookup(id)?.cls === cls);

/**
 * 貨架補齊：有護道者且貨架缺失/系別不符時免費抽一批
 * （第一批免費、換系別重抽）；有效時原樣回傳（同 reference，
 * 呼叫端據此決定要不要持久化）。
 */
export function ensureShops(state: BudokaiState): BudokaiState {
  const g = state.guardian;
  if (!g) return state;
  if (
    state.stockCls === g.cls
    && stockValid(state.equipStock, g.cls, equipmentById)
    && stockValid(state.skillStock, g.cls, skillById)
  ) {
    return state;
  }
  return {
    ...state, stockCls: g.cls,
    equipStock: rollEquipStock(g), skillStock: rollSkillStock(g),
  };
}

/** 護道者有效數值 = 本體 + 武器 + 衣裝（命中/閃避下限夾 0）。 */
export function effectiveStats(g: Guardian): BudokaiStats {
  const out = { ...g.stats };
  for (const item of [equipmentById(g.weaponId), equipmentById(g.armorId)]) {
    if (!item) continue;
    for (const k of STAT_KEYS) out[k] = round1(out[k] + item.stats[k]);
  }
  out.hit = Math.max(0, out.hit);
  out.eva = Math.max(0, out.eva);
  return out;
}

const clampStats = (s: BudokaiStats): BudokaiStats => ({
  hp: Math.max(400, round1(s.hp)),
  atk: Math.max(10, round1(s.atk)),
  def: Math.max(0, round1(s.def)),
  hit: Math.max(0, round1(s.hit)),
  eva: Math.max(0, round1(s.eva)),
  crit: Math.min(80, Math.max(0, round1(s.crit))),
});

/** 培養一回合：加點後抽一則同系/通用事件（不重複）增減單一數值。 */
export function trainRound(
  g: Guardian,
  alloc: Record<StatKey, number>,
): { guardian: Guardian; event: { title: string; text: string; stat: StatKey; delta: number } } {
  const stats = { ...g.stats };
  for (const k of STAT_KEYS) stats[k] = round1(stats[k] + alloc[k] * POINT_VALUE[k]);
  const pool = BUDOKAI_EVENTS.filter(
    (e) => (e.cls === g.cls || e.cls === "any") && !g.usedEvents.includes(e.id),
  );
  const ev = pick(pool.length > 0 ? pool : [...BUDOKAI_EVENTS]);
  stats[ev.stat as StatKey] = round1(stats[ev.stat as StatKey] + ev.delta);
  return {
    guardian: {
      ...g, stats: clampStats(stats), trainRound: g.trainRound + 1,
      usedEvents: [...g.usedEvents, ev.id],
    },
    event: { title: ev.title, text: ev.text, stat: ev.stat as StatKey, delta: ev.delta },
  };
}

// ---------- 對手產生（資質隨輪次漸強） ----------
// 2026-12-21 玩家指示調強後段（尤其 16 強/8 強/4 強/決賽），
// 避免鑽石水龍頭：資質分布整體上移（後段最明顯）、裝備/技能
// 價格上限提高、培養點數後段超過玩家的 100 點（技能數當時
// 1/1/2/2/3/3，2026-12-21 晚改階梯到決賽 4 招，見下）。
// 64/32 強也小幅調強，否則 F 級光靠前兩輪獎勵就穩賺。
// 2026-12-21 再「中間版」調強（玩家指示）：裝備/技能抽取價格
// 下限=上限 55%（OPP_PRICE_FLOOR_RATIO）＋AI 優先傷害技能/
// 斬殺收頭/補血不浪費；資質分布、培養點數、獎勵、契約價不動。
// 驗算（實際戰鬥程式模擬、裸裝普通攻擊、100 點攻擊型配點，
// 每資質 10,000 屆）見 DATA-PLAN.md 武鬥大會段。
// 輪次順序：入圍賽/512/256/128/64/32/16/8/4強/決賽。
// 前期四輪（2026-12-21 玩家指示）資質分布、培養點數、裝備
// 持有率、技能數與價格上限階梯上移，平滑接到 64 強現行強度
// （64 強以後資質/點數/裝備價格上限不變，技能數階梯到決賽
// 4 招為玩家追加定案）。
const OPP_GRADE_WEIGHTS: number[][] = [
  [45, 30, 16, 6, 2, 0.8, 0.2, 0, 0],
  [35, 30, 20, 10, 3.5, 1.2, 0.3, 0, 0],
  [26, 28, 24, 14, 5.5, 2, 0.5, 0, 0],
  [20, 26, 26, 17, 7.5, 2.8, 0.6, 0.1, 0],
  [16, 24, 27, 18, 9.5, 4.2, 1.1, 0.2, 0],
  [9, 17, 25, 23, 14.5, 7.5, 3.2, 0.8, 0.2],
  [3, 9, 18, 25, 22, 14, 6.5, 2, 0.5],
  [0.5, 3.5, 11, 22, 26, 20, 11, 4.5, 1.5],
  [0, 1, 4, 13, 25, 28, 17.5, 7.5, 4],
  [0, 0, 1, 6, 17, 29, 26, 13, 8],
];
const OPP_PRICE_CAP = [12, 18, 24, 30, 35, 50, 65, 85, 105, 125];
// 對手技能價格上限（下限同裝備=上限55%）：64 強以後維持
// 舊制 cap+30（65/80/95/115/135/155），前期階梯 25→55。
const OPP_SKILL_CAP = [25, 35, 45, 55, 65, 80, 95, 115, 135, 155];
// 對手技能數 [最少, 最多]（2026-12-21 玩家追加定案）：入圍賽
// 0~1 招隨輪次階梯上移、決賽 4 招，與玩家同上限；AI 使用與
// 冷卻同玩家規則。
const OPP_SKILL_COUNT: [number, number][] = [
  [0, 1], [1, 1], [1, 1], [1, 2], [1, 2],
  [2, 2], [2, 3], [3, 3], [3, 4], [4, 4],
];
// 對手裝備持有率階梯：入圍賽武器 50%/無衣裝，128 強武器必有
// /衣裝 40%，64 強衣裝 50%（舊制）、32 強起武器衣裝必有。
const OPP_WEAPON_CHANCE = [0.5, 0.75, 1, 1, 1, 1, 1, 1, 1, 1];
const OPP_ARMOR_CHANCE = [0, 0, 0.25, 0.4, 0.5, 1, 1, 1, 1, 1];
// 對手裝備/技能價格下限（2026-12-21 玩家指示「中間版」調強）：
// 抽取範圍改為 [上限×55%, 上限]（技能上限同比例），不再抽到
// 便宜垃圾貨。血量×2＋前期輪次＋技能階梯後模擬驗算（實際
// 引擎、每組 4,000 屆、配點血20攻35防10命10閃10爆15+4技能）：
// SSS 頂裝奪冠 74.4%/期望獎勵 595 鑽、SSS 中階 1.4%/270、
// C 中階 0%/152、F 裸裝期望 3.4 鑽（契約 10，不成水龍頭）；
// 64 強起每場回合頂裝平均 1.8→4.0、中階 5.4→10.7，約 2 倍
// （配裝定義與對照見 DATA-PLAN.md 武鬥大會段）。
const OPP_PRICE_FLOOR_RATIO = 0.55;
// 對手培養點數（玩家固定 100 點）：後段菁英培養更久。
const OPP_TRAIN_POINTS = [55, 70, 85, 96, 107, 112, 115, 125, 140, 155];

export function rollOpponent(round: number, excludeName: string): Opponent {
  // 對手名字/cls/gender 依所抽 charId 固定配合圖面；避開與護道者同名（同人）。
  let ch = pick(BUDOKAI_CHARS);
  while (ch.name === excludeName) ch = pick(BUDOKAI_CHARS);
  const cls = ch.cls as BudokaiCls;
  const g = rollGrade(OPP_GRADE_WEIGHTS[round]);
  const stats = rollGradeStats(g);
  // 隨機加點（點數隨輪次增加，後段超過玩家培養滿的 100 點）
  const trainPoints = OPP_TRAIN_POINTS[round] ?? 100;
  const weights = STAT_KEYS.map(() => 0.3 + Math.random());
  const wSum = weights.reduce((a, b) => a + b, 0);
  STAT_KEYS.forEach((k, i) => {
    const pts = Math.round((trainPoints * (weights[i] ?? 0)) / wSum);
    stats[k] = round1(stats[k] + pts * POINT_VALUE[k]);
  });
  const cap = OPP_PRICE_CAP[round] ?? 120;
  const floor = cap * OPP_PRICE_FLOOR_RATIO;
  const pickItem = (slot: string) => {
    const pool = BUDOKAI_EQUIPMENT.filter(
      (e) => e.cls === cls && e.slot === slot && e.price >= floor && e.price <= cap,
    );
    if (pool.length) return pick(pool);
    const wide = BUDOKAI_EQUIPMENT.filter(
      (e) => e.cls === cls && e.slot === slot && e.price <= cap,
    );
    return wide.length ? pick(wide) : null;
  };
  const weapon = Math.random() < (OPP_WEAPON_CHANCE[round] ?? 1)
    ? pickItem("weapon") : null;
  const armor = Math.random() < (OPP_ARMOR_CHANCE[round] ?? 1)
    ? pickItem("armor") : null;
  for (const item of [weapon, armor]) {
    if (!item) continue;
    for (const k of STAT_KEYS) stats[k] = round1(stats[k] + item.stats[k]);
  }
  const skillCap = OPP_SKILL_CAP[round] ?? cap + 30;
  const skillFloor = skillCap * OPP_PRICE_FLOOR_RATIO;
  const [skillMin, skillMax] = OPP_SKILL_COUNT[round] ?? [3, 3];
  const want = skillMin + rnd(skillMax - skillMin + 1);
  let skillPool = BUDOKAI_SKILLS.filter(
    (s) => s.cls === cls && s.price >= skillFloor && s.price <= skillCap,
  );
  if (skillPool.length < want) {
    skillPool = BUDOKAI_SKILLS.filter((s) => s.cls === cls && s.price <= skillCap);
  }
  const skillIds: string[] = [];
  while (skillIds.length < want && skillPool.length > 0) {
    const s = skillPool.splice(rnd(skillPool.length), 1)[0]!;
    skillIds.push(s.id);
  }
  return {
    charId: ch.id, name: ch.name,
    gender: ch.gender, cls, grade: g.grade, stats: clampStats(stats),
    personality: "",
    skillIds, weaponName: weapon?.name ?? null, armorName: armor?.name ?? null,
  };
}

const freshFighter = (maxHp: number): FighterState => ({
  hp: maxHp, shield: 0, shieldTurns: 0, reflect: 0, effects: [], cooldowns: {},
});

export function startBattle(g: Guardian, round: number): BattleState {
  const opponent = rollOpponent(round, g.name);
  return {
    round, turn: 1, opponent,
    player: freshFighter(effectiveStats(g).hp),
    opp: freshFighter(opponent.stats.hp),
  };
}

// ---------- 戰鬥引擎 ----------
export interface BattleLogEntry {
  side: "player" | "opp" | "sys";
  text: string;
  dmg: number | null;
  crit: boolean;
  miss: boolean;
  heal: number | null;
}
const log = (
  side: BattleLogEntry["side"], text: string,
  extra: Partial<BattleLogEntry> = {},
): BattleLogEntry => ({ side, text, dmg: null, crit: false, miss: false, heal: null, ...extra });

interface Fighter {
  name: string; cls: BudokaiCls; base: BudokaiStats; skillIds: string[];
  st: FighterState; side: "player" | "opp";
}
const effSum = (f: Fighter, kind: EffectKind) =>
  f.st.effects.filter((e) => e.kind === kind).reduce((a, e) => a + e.value, 0);
const effSum2 = (f: Fighter, kind: EffectKind) =>
  f.st.effects.filter((e) => e.kind === kind).reduce((a, e) => a + e.value2, 0);

function addEffect(f: Fighter, kind: EffectKind, turns: number, value: number, value2 = 0) {
  f.st.effects = f.st.effects.filter((e) => e.kind !== kind);
  f.st.effects.push({ kind, turns, value, value2 });
}

/** 增益/弱化不被較弱的同類效果覆蓋：取較強值與較長回合。 */
function addEffectMax(f: Fighter, kind: EffectKind, turns: number, value: number, value2 = 0) {
  const cur = f.st.effects.find((e) => e.kind === kind);
  if (!cur) { addEffect(f, kind, turns, value, value2); return; }
  cur.value = Math.max(cur.value, value);
  cur.value2 = Math.max(cur.value2, value2);
  cur.turns = Math.max(cur.turns, turns);
}

const hasEffect = (f: Fighter, kind: EffectKind) =>
  f.st.effects.some((e) => e.kind === kind);

/**
 * 致命傷害守衛 (v3)：hp 歸零時依序判定不死（留 1 血，效果
 * 持續到對手行動結束）→ 被動重生（每場一次，回復技能敘述
 * 的最大生命%）。回傳是否還活著；紀錄子句由 summarize 併入。
 */
function lethalGuard(f: Fighter, entries: BattleLogEntry[]): boolean {
  if (f.st.hp > 0) return true;
  if (hasEffect(f, "undying")) {
    f.st.hp = 1;
    entries.push(log(f.side, `${f.name}不死狀態保留了 1 點生命！`));
    return true;
  }
  if (!f.st.reviveUsed) {
    const revive = f.skillIds
      .map((id) => skillById(id))
      .filter((s) => s?.type === "revive")
      .sort((a, b) => (b?.price ?? 0) - (a?.price ?? 0))[0];
    if (revive) {
      const pct = param(revive.params as Record<string, unknown>, "revivePercentMaxHp", 0.25);
      f.st.reviveUsed = true;
      f.st.hp = Math.max(1, Math.round(f.base.hp * pct));
      entries.push(log(f.side,
        `${f.name}的「${revive.name}」觸發，重生了！`, { heal: f.st.hp }));
      return true;
    }
  }
  return false;
}

const param = (params: Record<string, unknown>, key: string, def = 0): number => {
  const v = params[key];
  return typeof v === "number" ? v : def;
};

/** 一次打擊：命中/爆擊/防禦/護盾/反彈/反擊全結算，回傳實際傷害。 */
function strike(
  atkF: Fighter, defF: Fighter, multiplier: number,
  opts: {
    pierce?: number; critBonus?: number; ignoreShield?: boolean; label: string;
    /** 無視閃避比例 (v3 sureStrike)：正的閃避貢獻按比例削減。 */
    evaIgnore?: number;
    /** 命中且造成生命傷害時回填（即死判定用）。 */
    hitFlag?: { hit: boolean; hpDmg: number };
  },
  entries: BattleLogEntry[], domainMult: number,
): number {
  // 命中/閃避基準 10：以 (值-10) 代入原公式，命中率不變。
  // v3：evaPen 弱化降低閃避；evaIgnore 無視一半（正）閃避貢獻。
  let evaContrib = (defF.base.eva - HIT_EVA_BASE)
    + effSum(defF, "evaBonus") - effSum(defF, "evaPen");
  if (opts.evaIgnore && evaContrib > 0) evaContrib *= 1 - opts.evaIgnore;
  const hitChance = Math.min(98, Math.max(30,
    85 + (atkF.base.hit - HIT_EVA_BASE) + effSum(atkF, "hitBonus") - effSum(atkF, "hitPen")
    - evaContrib));
  if (Math.random() * 100 >= hitChance) {
    entries.push(log(atkF.side, `${atkF.name}的${opts.label}被${defF.name}閃開了！`, { miss: true }));
    // 閃避後小護盾 (v3)：觸發次數上限內每次閃開凝聚護盾。
    const ds = defF.st.effects.find((e) => e.kind === "dodgeShield" && e.value2 > 0);
    if (ds && defF.st.hp > 0) {
      ds.value2 -= 1;
      const gained = Math.round(defF.base.hp * ds.value);
      defF.st.shield += gained;
      defF.st.shieldTurns = Math.max(defF.st.shieldTurns, 3);
      entries.push(log(defF.side, `${defF.name}閃避後凝聚護盾 +${gained}！`));
      if (ds.value2 <= 0) {
        defF.st.effects = defF.st.effects.filter((e) => e !== ds);
      }
    }
    return 0;
  }
  // 無敵 (v3)：命中但所有傷害無效（含即死，呼叫端以 hitFlag
  // 未回填判定不觸發）。
  if (hasEffect(defF, "invincible")) {
    entries.push(log(atkF.side,
      `${atkF.name}的${opts.label}被${defF.name}的無敵狀態擋下了！`, { dmg: 0 }));
    return 0;
  }
  // 爆擊率夾上限 95%（領域只翻爆擊傷害、不翻爆擊率；夾限
  // 防增益疊滿必爆，命中率本就有 30~98% 夾限）。
  const critChance = Math.min(95, Math.max(0,
    atkF.base.crit + effSum(atkF, "critBonus") - effSum(atkF, "critPen")
    + (opts.critBonus ?? 0)));
  const crit = Math.random() * 100 < critChance;
  // 領域效果：攻擊翻倍（狂暴×2/極限累計×4），防禦不動。
  const atkEff = atkF.base.atk * (1 + effSum(atkF, "atkPct"))
    * (1 - Math.min(0.8, effSum(atkF, "atkPen"))) * domainMult;
  const defEff = Math.max(0,
    defF.base.def * (1 + effSum(defF, "defPct")) * (1 - effSum(defF, "defPen"))
    * (1 - (opts.pierce ?? 0)));
  let dmg = (atkEff * 100) / (100 + defEff) * multiplier;
  dmg *= 1 + effSum(defF, "defPen") * 0 + effSum2(defF, "defPen"); // 易傷
  // 領域效果：爆擊傷害倍率同倍率翻倍（基礎 3 倍 → 狂暴 6
  // 倍 → 極限 12 倍，技能爆傷加成一併翻倍）。
  if (crit) dmg *= (3 + effSum2(atkF, "critBonus")) * domainMult;
  dmg *= 1 - Math.min(0.85, effSum(defF, "dmgRed"));
  dmg = Math.max(1, Math.round(dmg * (0.92 + Math.random() * 0.16)));
  let remaining = dmg;
  if (!opts.ignoreShield && defF.st.shield > 0) {
    const absorbed = Math.min(defF.st.shield, remaining);
    defF.st.shield -= absorbed;
    remaining -= absorbed;
  }
  defF.st.hp = Math.max(0, defF.st.hp - remaining);
  entries.push(log(atkF.side,
    `${atkF.name}的${opts.label}${crit ? "爆擊" : ""}命中${defF.name}！`,
    { dmg: remaining, crit }));
  if (opts.hitFlag) { opts.hitFlag.hit = true; opts.hitFlag.hpDmg = remaining; }
  lethalGuard(defF, entries);
  // 護盾反彈（無敵者不受反彈；致命時走不死/重生守衛）
  if (defF.st.shield > 0 && defF.st.reflect > 0 && atkF.st.hp > 0
    && !hasEffect(atkF, "invincible")) {
    const back = Math.round(remaining * defF.st.reflect);
    if (back > 0) {
      atkF.st.hp = Math.max(0, atkF.st.hp - back);
      entries.push(log(defF.side, `${defF.name}的護盾反彈了傷害！`, { dmg: back }));
      lethalGuard(atkF, entries);
    }
  }
  // 反擊架勢
  const counter = defF.st.effects.find((e) => e.kind === "counter");
  if (counter && defF.st.hp > 0 && atkF.st.hp > 0 && Math.random() < counter.value) {
    entries.push(log(defF.side, `${defF.name}看準破綻反擊！`));
    strikeNoCounter(defF, atkF, counter.value2, entries, domainMult);
  }
  return remaining;
}
function strikeNoCounter(atkF: Fighter, defF: Fighter, mult: number, entries: BattleLogEntry[], domainMult: number) {
  const saved = defF.st.effects;
  defF.st.effects = saved.filter((e) => e.kind !== "counter");
  strike(atkF, defF, mult, { label: "反擊" }, entries, domainMult);
  defF.st.effects = saved;
}

function healFighter(f: Fighter, amount: number, entries: BattleLogEntry[], label: string) {
  const healRed = effSum2(f, "dot");
  const healed = Math.max(0, Math.round(amount * (1 - Math.min(0.9, healRed))));
  const actual = Math.min(f.base.hp - f.st.hp, healed);
  f.st.hp += actual;
  entries.push(log(f.side, `${f.name}${label}`, { heal: actual }));
}

function useSkill(f: Fighter, foe: Fighter, skillId: string, entries: BattleLogEntry[], domainMult: number) {
  const skill = skillById(skillId);
  if (!skill) return;
  const p = skill.params as Record<string, unknown>;
  f.st.cooldowns[skillId] = skill.cooldown;
  const name = `「${skill.name}」`;
  switch (skill.type) {
    case "damage":
      strike(f, foe, param(p, "multiplier", 1.5), {
        pierce: param(p, "armorPiercePercent"),
        critBonus: param(p, "critChanceBonus") * 100, label: name,
      }, entries, domainMult);
      break;
    case "multiHit": {
      const hits = Math.round(param(p, "hits", 3));
      for (let i = 0; i < hits && foe.st.hp > 0 && f.st.hp > 0; i++) {
        strike(f, foe, param(p, "multiplierPerHit", 0.5), {
          critBonus: param(p, "critChanceBonusPerHit") * 100, label: name,
        }, entries, domainMult);
      }
      break;
    }
    case "execute": {
      const low = foe.st.hp <= foe.base.hp * param(p, "executeThresholdHpPercent", 0.3);
      strike(f, foe, param(p, "multiplier", 2), { label: name }, entries, domainMult);
      if (low && foe.st.hp > 0) {
        strike(f, foe, param(p, "bonusMultiplierBelowThreshold", 2), {
          ignoreShield: p.ignoresShieldBelowThreshold === true, label: `${name}斬殺`,
        }, entries, domainMult);
      }
      break;
    }
    case "lifesteal": {
      const dealt = strike(f, foe, param(p, "multiplier", 1.8), { label: name }, entries, domainMult);
      const cap = f.base.hp * param(p, "healCapPercentMaxHp", 0.3);
      if (dealt > 0) healFighter(f, Math.min(cap, dealt * param(p, "lifestealPercent", 0.3)), entries, "吸取了生命！");
      break;
    }
    case "dot": {
      strike(f, foe, param(p, "multiplier", 1), { label: name }, entries, domainMult);
      if (foe.st.hp > 0) {
        const perTurn = Math.round(
          (f.base.atk * 100) / (100 + Math.max(0, foe.base.def))
          * param(p, "dotMultiplierPerTurn", 0.3));
        addEffect(foe, "dot", Math.round(param(p, "durationTurns", 3)),
          perTurn, param(p, "healReductionPercent"));
        entries.push(log(f.side, `${foe.name}陷入持續傷害！`));
      }
      break;
    }
    case "stun": {
      strike(f, foe, param(p, "multiplier", 1.8), { label: name }, entries, domainMult);
      if (foe.st.hp > 0 && Math.random() < param(p, "stunChance", 0.5)) {
        addEffect(foe, "stun", Math.round(param(p, "stunTurns", 1)),
          param(p, "hitChancePenaltyAfterStun") * 100,
          Math.round(param(p, "penaltyDurationTurns", 2)));
        entries.push(log(f.side, `${foe.name}被暈眩了！`));
      }
      break;
    }
    case "heal": {
      if (p.cleanseDot === true) f.st.effects = f.st.effects.filter((e) => e.kind !== "dot");
      healFighter(f, f.base.hp * param(p, "healPercentMaxHp", 0.2), entries, `施展${name}回復生命！`);
      const over = param(p, "overhealShieldPercent");
      if (over > 0) {
        f.st.shield += Math.round(f.base.hp * over);
        f.st.shieldTurns = Math.max(f.st.shieldTurns, 3);
      }
      const regen = param(p, "regenPercentPerTurn");
      const regenTurns = Math.round(param(p, "regenDurationTurns"));
      if (regen > 0 && regenTurns > 0) addEffect(f, "regen", regenTurns, regen);
      break;
    }
    case "shield": {
      const shieldAmount = Math.round(f.base.hp * param(p, "shieldPercentMaxHp", 0.25));
      f.st.shield += shieldAmount;
      f.st.shieldTurns = Math.round(param(p, "durationTurns", 3));
      f.st.reflect = param(p, "reflectPercent");
      entries.push(log(f.side, `${f.name}施展${name}，護盾 +${shieldAmount}！`));
      break;
    }
    case "buffAtk":
      addEffect(f, "atkPct", Math.round(param(p, "durationTurns", 3)), param(p, "attackBonusPercent"));
      if (param(p, "hitChanceBonus") > 0)
        addEffect(f, "hitBonus", Math.round(param(p, "durationTurns", 3)), param(p, "hitChanceBonus") * 100);
      entries.push(log(f.side, `${f.name}施展${name}，氣勢大漲！`));
      break;
    case "buffDef":
      addEffect(f, "defPct", Math.round(param(p, "durationTurns", 3)), param(p, "defenseBonusPercent"));
      if (param(p, "damageReductionPercent") > 0)
        addEffect(f, "dmgRed", Math.round(param(p, "durationTurns", 3)), param(p, "damageReductionPercent"));
      entries.push(log(f.side, `${f.name}施展${name}，架勢穩固！`));
      break;
    case "buffCrit":
      addEffect(f, "critBonus", Math.round(param(p, "durationTurns", 3)),
        param(p, "critChanceBonus") * 100, param(p, "critDamageBonus"));
      entries.push(log(f.side, `${f.name}施展${name}，眼神銳利！`));
      break;
    case "buffEva":
      addEffect(f, "evaBonus", Math.round(param(p, "durationTurns", 2)), param(p, "evasionBonus") * 100);
      if (param(p, "counterChanceBonus") > 0)
        addEffect(f, "counter", Math.round(param(p, "durationTurns", 2)),
          param(p, "counterChanceBonus"), 1);
      entries.push(log(f.side, `${f.name}施展${name}，身形飄忽！`));
      break;
    case "counter":
      addEffect(f, "counter", Math.round(param(p, "durationTurns", 3)),
        param(p, "counterChance"), param(p, "counterMultiplier", 1));
      if (param(p, "damageReductionWhileReadyPercent") > 0)
        addEffect(f, "dmgRed", Math.round(param(p, "durationTurns", 3)),
          param(p, "damageReductionWhileReadyPercent"));
      entries.push(log(f.side, `${f.name}施展${name}，蓄勢待發！`));
      break;
    case "debuffHit":
      addEffect(foe, "hitPen", Math.round(param(p, "durationTurns", 3)), param(p, "hitChancePenalty") * 100);
      if (param(p, "critChancePenalty") > 0)
        addEffect(foe, "critPen", Math.round(param(p, "durationTurns", 3)), param(p, "critChancePenalty") * 100);
      entries.push(log(f.side, `${f.name}施展${name}，${foe.name}視線受阻！`));
      break;
    case "debuffDef":
      addEffect(foe, "defPen", Math.round(param(p, "durationTurns", 3)),
        param(p, "defensePenaltyPercent"), param(p, "vulnerabilityPercent"));
      entries.push(log(f.side, `${f.name}施展${name}，${foe.name}防禦崩解！`));
      break;
    // ---- v3 新類型 (2026-12-24) ----
    case "shieldStrike": {
      strike(f, foe, param(p, "multiplier", 1.5), { label: name }, entries, domainMult);
      if (f.st.hp > 0) {
        const gained = Math.round(f.base.hp * param(p, "shieldPercentMaxHp", 0.08));
        f.st.shield += gained;
        f.st.shieldTurns = Math.max(
          f.st.shieldTurns, Math.round(param(p, "shieldDurationTurns", 3)));
        entries.push(log(f.side, `${f.name}攻擊後凝聚護盾 +${gained}！`));
      }
      break;
    }
    case "poison": {
      strike(f, foe, param(p, "multiplier", 1), { label: name }, entries, domainMult);
      if (foe.st.hp > 0 && !hasEffect(foe, "invincible")) {
        const perStack = param(p, "poisonPercentPerStack", 0.015);
        const cap = Math.max(1, Math.round(param(p, "maxStacks", 3)));
        const dur = Math.round(param(p, "durationTurns", 3));
        const cur = foe.st.effects.find((e) => e.kind === "poison");
        if (cur) {
          cur.value = Math.max(cur.value, perStack);
          cur.value2 = Math.min(cap, cur.value2 + 1);
          cur.turns = Math.max(cur.turns, dur);
        } else {
          addEffect(foe, "poison", dur, perStack, 1);
        }
        const stacks = foe.st.effects.find((e) => e.kind === "poison")?.value2 ?? 1;
        entries.push(log(f.side, `${foe.name}中毒了（${stacks}層）！`));
      }
      break;
    }
    case "empowerStrike": {
      strike(f, foe, param(p, "multiplier", 1.5), { label: name }, entries, domainMult);
      if (f.st.hp > 0) {
        const dur = Math.round(param(p, "durationTurns", 3));
        const parts: string[] = [];
        if (param(p, "critBonus") > 0) {
          addEffectMax(f, "critBonus", dur, param(p, "critBonus") * 100);
          parts.push(`爆擊率 +${Math.round(param(p, "critBonus") * 100)}%`);
        }
        if (param(p, "evaBonus") > 0) {
          addEffectMax(f, "evaBonus", dur, param(p, "evaBonus") * 100);
          parts.push(`閃避率 +${Math.round(param(p, "evaBonus") * 100)}%`);
        }
        if (param(p, "hitBonus") > 0) {
          addEffectMax(f, "hitBonus", dur, param(p, "hitBonus") * 100);
          parts.push(`命中率 +${Math.round(param(p, "hitBonus") * 100)}%`);
        }
        entries.push(log(f.side,
          `${f.name}攻擊後氣勢提升，${dur}回合內${parts.join("、")}！`));
      }
      break;
    }
    case "invincible": {
      addEffect(f, "invincible", 1, 0);
      const gained = Math.round(f.base.hp * param(p, "shieldPercentMaxHp"));
      if (gained > 0) {
        f.st.shield += gained;
        f.st.shieldTurns = Math.max(f.st.shieldTurns, 3);
      }
      entries.push(log(f.side,
        `${f.name}施展${name}，無敵 1 回合${gained > 0 ? `，護盾 +${gained}` : ""}！`));
      break;
    }
    case "dodgeShield": {
      const dur = Math.round(param(p, "durationTurns", 3));
      addEffect(f, "dodgeShield", dur,
        param(p, "shieldPercentPerDodge", 0.04),
        Math.round(param(p, "maxTriggers", 2)));
      if (param(p, "evasionBonus") > 0)
        addEffectMax(f, "evaBonus", dur, param(p, "evasionBonus") * 100);
      entries.push(log(f.side,
        `${f.name}施展${name}，${dur}回合內閃開攻擊可凝聚小護盾（最多${Math.round(param(p, "maxTriggers", 2))}次）！`));
      break;
    }
    case "sureStrike":
      strike(f, foe, param(p, "multiplier", 2), {
        evaIgnore: param(p, "evasionIgnorePercent", 0.5),
        critBonus: param(p, "critChanceBonus") * 100, label: name,
      }, entries, domainMult);
      break;
    case "recklessCombo": {
      const hits = Math.round(param(p, "hits", 5));
      for (let i = 0; i < hits && foe.st.hp > 0 && f.st.hp > 0; i++) {
        strike(f, foe, param(p, "multiplierPerHit", 0.6), { label: name }, entries, domainMult);
      }
      if (f.st.hp > 0) {
        const dur = Math.round(param(p, "durationTurns", 2));
        addEffectMax(f, "atkPen", dur, param(p, "selfAttackPenaltyPercent"));
        addEffectMax(f, "defPen", dur, param(p, "selfDefensePenaltyPercent"), 0);
        entries.push(log(f.side,
          `${f.name}捨身連段後虛弱 ${dur} 回合，攻擊與防禦下降！`));
      }
      break;
    }
    case "weaken": {
      strike(f, foe, param(p, "multiplier", 1.2), { label: name }, entries, domainMult);
      if (foe.st.hp > 0 && !hasEffect(foe, "invincible")) {
        const dur = Math.round(param(p, "durationTurns", 3));
        const parts: string[] = [];
        if (param(p, "attackPenaltyPercent") > 0) {
          addEffectMax(foe, "atkPen", dur, param(p, "attackPenaltyPercent"));
          parts.push(`攻擊力 -${Math.round(param(p, "attackPenaltyPercent") * 100)}%`);
        }
        if (param(p, "defensePenaltyPercent") > 0) {
          addEffectMax(foe, "defPen", dur,
            param(p, "defensePenaltyPercent"), param(p, "vulnerabilityPercent"));
          parts.push(`防禦力 -${Math.round(param(p, "defensePenaltyPercent") * 100)}%`);
        }
        if (param(p, "evasionPenalty") > 0) {
          addEffectMax(foe, "evaPen", dur, param(p, "evasionPenalty"));
          parts.push(`閃避 -${Math.round(param(p, "evasionPenalty"))}`);
        }
        entries.push(log(f.side,
          `${foe.name}被弱化，${dur}回合內${parts.join("、")}！`));
      }
      break;
    }
    case "undying": {
      addEffect(f, "undying", 1, 0);
      const healPct = param(p, "healPercentMaxHp");
      if (healPct > 0) {
        healFighter(f, f.base.hp * healPct, entries,
          `施展${name}，不死 1 回合並回復生命！`);
      } else {
        entries.push(log(f.side, `${f.name}施展${name}，不死 1 回合！`));
      }
      break;
    }
    case "deathStrike": {
      const flag = { hit: false, hpDmg: 0 };
      strike(f, foe, param(p, "multiplier", 2),
        { label: name, hitFlag: flag }, entries, domainMult);
      // 即死 (v3)：極低基礎機率，血量比例越高越難（滿血約
      // 基礎一成、殘血接近基礎）；無敵擋下（hitFlag 未回填）、
      // 護盾全吸收不觸發、不死留 1 血、重生照常觸發。
      if (flag.hit && flag.hpDmg > 0 && foe.st.hp > 0) {
        const hpPct = foe.st.hp / Math.max(1, foe.base.hp);
        const chance = param(p, "baseDeathChance", 0.07) * (1 - hpPct * 0.9);
        if (Math.random() < chance) {
          foe.st.hp = 0;
          entries.push(log(f.side, `${name}即死效果觸發，${foe.name}倒下了！`));
          lethalGuard(foe, entries);
        }
      }
      break;
    }
    case "revive":
      // 被動技能：不主動施展（act 已改走普攻，走到這裡只留紀錄）。
      entries.push(log(f.side, `${f.name}的${name}是被動技能，致命時自動重生！`));
      break;
    default:
      strike(f, foe, 1.5, { label: name }, entries, domainMult);
  }
}

function act(f: Fighter, foe: Fighter, move: string, entries: BattleLogEntry[], domainMult: number) {
  const stun = f.st.effects.find((e) => e.kind === "stun");
  if (stun) {
    entries.push(log(f.side, `${f.name}暈眩中，無法行動！`));
    return;
  }
  if (move === "attack" || skillById(move)?.type === "revive") {
    // 重生是被動技能 (v3)：誤點/舊 client 送出時改走普攻不浪費回合。
    strike(f, foe, 1, { label: f.cls === "magic" ? "魔法彈" : "普通攻擊" }, entries, domainMult);
  } else if (move === "defend") {
    addEffect(f, "dmgRed", 1, Math.max(0.5, effSum(f, "dmgRed")));
    healFighter(f, f.base.hp * 0.015, entries, "採取防禦架勢，稍微喘息。");
  } else {
    useSkill(f, foe, move, entries, domainMult);
  }
}

// 對手 AI (2026-12-21 玩家指示「中間版」調強)：不再隨機放技能——
// 斬殺等對手殘血優先收頭、補血只在血量偏低時用（不滿血浪費）、
// 護盾沒盾才開、增益/弱化開場先上、其餘優先用預期倍率最高的
// 傷害技能（強擊/連擊/吸血/暈眩/持續傷害），無可用技能才普攻。
const AI_ATTACK_TYPES = [
  "damage", "multiHit", "lifesteal", "stun", "dot", "execute",
  // v3 新類型攻擊招（revive 被動不入列、invincible/undying/
  // dodgeShield 走時機判斷）。
  "shieldStrike", "poison", "empowerStrike", "sureStrike",
  "recklessCombo", "weaken", "deathStrike",
];
function aiSkillPower(id: string, foeHpPct: number): number {
  const skill = skillById(id);
  if (!skill) return 0;
  const p = skill.params as Record<string, unknown>;
  switch (skill.type) {
    case "multiHit":
      return param(p, "multiplierPerHit", 0.5) * Math.round(param(p, "hits", 3));
    case "execute": {
      const low = foeHpPct <= param(p, "executeThresholdHpPercent", 0.3);
      return param(p, "multiplier", 2)
        + (low ? param(p, "bonusMultiplierBelowThreshold", 2) : 0);
    }
    case "dot":
      return param(p, "multiplier", 1)
        + param(p, "dotMultiplierPerTurn", 0.3) * Math.round(param(p, "durationTurns", 3)) * 0.7;
    case "lifesteal":
      return param(p, "multiplier", 1.8) + 0.3;
    case "stun":
      return param(p, "multiplier", 1.8) + param(p, "stunChance", 0.5) * 0.8;
    case "recklessCombo":
      return param(p, "multiplierPerHit", 0.6) * Math.round(param(p, "hits", 5)) * 0.9;
    case "poison":
      return param(p, "multiplier", 1)
        + param(p, "poisonPercentPerStack", 0.015) * 100
        * Math.round(param(p, "durationTurns", 3)) * 0.5;
    case "shieldStrike":
      return param(p, "multiplier", 1.5) + param(p, "shieldPercentMaxHp", 0.08) * 4;
    case "empowerStrike":
      return param(p, "multiplier", 1.5) + 0.35;
    case "weaken":
      return param(p, "multiplier", 1.2) + 0.3;
    case "deathStrike":
      // 即死期望低：以倍率為主、殘血時略加權，不讓 AI 亂丟長冷卻。
      return param(p, "multiplier", 2) + (1 - foeHpPct) * 0.5;
    default:
      return param(p, "multiplier", 1.5);
  }
}
function aiMove(f: Fighter, foe: Fighter, turn: number): string {
  const ready = f.skillIds.filter((id) => (f.st.cooldowns[id] ?? 0) <= 0);
  const hpPct = f.st.hp / f.base.hp;
  const foeHpPct = foe.st.hp / foe.base.hp;
  const byType = (t: string) =>
    ready
      .filter((id) => skillById(id)?.type === t)
      .sort((a, b) => (skillById(b)?.price ?? 0) - (skillById(a)?.price ?? 0))[0];
  // 斬殺收頭：對手殘血時優先（自己也殘血但能收頭就先收）
  const execute = byType("execute");
  if (execute && foeHpPct <= 0.35) return execute;
  // 補血：血量偏低才補，避免滿血/高血浪費
  const heal = byType("heal");
  if (heal && hpPct < 0.6) return heal;
  // 護盾：沒盾且血量開始掉時開
  const shield = byType("shield");
  if (shield && f.st.shield <= 0 && hpPct < 0.9) return shield;
  // v3：不死殘血保命、無敵血量偏低擋一波（已生效不重上）
  const undying = byType("undying");
  if (undying && hpPct < 0.35 && !hasEffect(f, "undying")) return undying;
  const invincible = byType("invincible");
  if (invincible && hpPct < 0.55 && !hasEffect(f, "invincible")) return invincible;
  // 開場先上增益/弱化（同效果還在就不重上）
  const buffOrder: [string, EffectKind][] = [
    ["buffAtk", "atkPct"], ["debuffDef", "defPen"], ["buffCrit", "critBonus"],
    ["counter", "counter"], ["debuffHit", "hitPen"], ["buffEva", "evaBonus"],
    ["buffDef", "defPct"], ["dodgeShield", "dodgeShield"],
  ];
  if (turn <= 2) {
    for (const [t] of buffOrder) {
      const id = byType(t);
      if (id) return id;
    }
  }
  // 傷害技能：預期倍率最高者優先
  let attackSkills = ready
    .filter((id) => AI_ATTACK_TYPES.includes(skillById(id)?.type ?? ""))
    .sort((a, b) => aiSkillPower(b, foeHpPct) - aiSkillPower(a, foeHpPct));
  // 即死長冷卻：對手血量還高時先留著（有其他攻擊招時），
  // 殘血機率才划算；沒別招可用才照放。
  if (foeHpPct > 0.65 && attackSkills.length > 1) {
    const held = attackSkills.filter((id) => skillById(id)?.type !== "deathStrike");
    if (held.length > 0) attackSkills = held;
  }
  // 血量偏低時吸血優先（打+回），暈眩趁對手血多先控
  const lifesteal = byType("lifesteal");
  if (lifesteal && hpPct < 0.75) return lifesteal;
  if (attackSkills[0]) return attackSkills[0];
  // 沒傷害技能可用：補上還沒生效的增益/弱化
  for (const [t, kind] of buffOrder) {
    const id = byType(t);
    const active = (t.startsWith("debuff") ? foe : f).st.effects
      .some((e) => e.kind === kind);
    if (id && !active) return id;
  }
  if (heal && hpPct < 0.7) return heal;
  if (shield && f.st.shield <= 0) return shield;
  if (hpPct < 0.15 && Math.random() < 0.4) return "defend";
  return "attack";
}

function endOfTurn(fighters: Fighter[], entries: BattleLogEntry[], domainMult: number) {
  for (const f of fighters) {
    if (f.st.hp <= 0) continue;
    // 中毒 tick (v3)：依最大生命%×層數扣血、無視護盾；無敵
    // 期間無效（不扣血），不吃領域翻倍（% 本身即防拖局）。
    const poison = f.st.effects.find((e) => e.kind === "poison");
    if (poison && !hasEffect(f, "invincible")) {
      const tick = Math.max(1, Math.round(f.base.hp * poison.value * poison.value2));
      f.st.hp = Math.max(0, f.st.hp - tick);
      entries.push(log("sys",
        `${f.name}中毒發作（${poison.value2}層）！`, { dmg: tick }));
      lethalGuard(f, entries);
    }
    const dot = f.st.hp > 0 ? f.st.effects.find((e) => e.kind === "dot") : undefined;
    if (dot && !hasEffect(f, "invincible")) {
      // 持續傷害 tick 同吃領域攻擊翻倍（基礎值不變、不複利）。
      const tick = Math.round(dot.value * domainMult);
      f.st.hp = Math.max(0, f.st.hp - tick);
      entries.push(log("sys", `${f.name}受到持續傷害！`, { dmg: tick }));
      lethalGuard(f, entries);
    }
    const regen = f.st.effects.find((e) => e.kind === "regen");
    if (regen && f.st.hp > 0) healFighter(f, f.base.hp * regen.value, entries, "持續回復生命。");
    // 暈眩結束後命中懲罰
    const stun = f.st.effects.find((e) => e.kind === "stun" && e.turns <= 1);
    if (stun && stun.value > 0) addEffect(f, "hitPen", stun.value2 || 2, stun.value);
    // 無敵/不死不在回合末倒數：以對手行動結束為界（battleTurn
    // tickProtection），先後手都剛好覆蓋對手一次行動。
    f.st.effects = f.st.effects
      .map((e) => (e.kind === "invincible" || e.kind === "undying")
        ? e
        : { ...e, turns: e.turns - 1 })
      .filter((e) => e.turns > 0);
    if (f.st.shieldTurns > 0) {
      f.st.shieldTurns -= 1;
      if (f.st.shieldTurns <= 0) { f.st.shield = 0; f.st.reflect = 0; }
    }
    for (const id of Object.keys(f.st.cooldowns)) {
      f.st.cooldowns[id] = Math.max(0, (f.st.cooldowns[id] ?? 0) - 1);
    }
  }
}

/**
 * 一行動一句總結 (2026-12-21 玩家指示)：攻擊過程解說各一句，
 * 不然紀錄行數忽多忽少、指令框跳來跳去。把單一 act()（或
 * 回合末結算）產生的多條 entries 合併成一句：連擊合計傷害、
 * 命中/閃避/爆擊、吸血回復、持續傷害/暈眩宣告、護盾反彈、
 * 反擊都併進同一句，傷害/補血數字照舊走 dmg/heal 欄位由
 * client 上色顯示。逐擊 entries 本身不動，特效演出照舊逐擊。
 */
export function summarizeActionLog(segment: BattleLogEntry[]): BattleLogEntry | null {
  if (segment.length === 0) return null;
  // 回合末結算（持續傷害 sys 條目 / 持續回復）：一句系統總結。
  if (segment.some((e) => e.side === "sys" || e.text.includes("持續回復生命"))) {
    const clauses: string[] = [];
    for (const e of segment) {
      const dot = /^(.+?)受到持續傷害！$/.exec(e.text);
      const poison = /^(.+?)中毒發作（(\d+)層）！$/.exec(e.text);
      const regen = /^(.+?)持續回復生命。$/.exec(e.text);
      const revive = /^(.+?)的「(.+?)」觸發，重生了！$/.exec(e.text);
      const undying = /^(.+?)不死狀態保留了 1 點生命！$/.exec(e.text);
      if (dot && e.dmg !== null && e.dmg > 0) clauses.push(`${dot[1]}受到持續傷害 -${e.dmg}`);
      else if (poison && e.dmg !== null && e.dmg > 0) clauses.push(`${poison[1]}中毒${poison[2]}層發作 -${e.dmg}`);
      else if (regen && e.heal !== null && e.heal > 0) clauses.push(`${regen[1]}持續回復 +${e.heal}`);
      else if (revive) clauses.push(`${revive[1]}重生 +${e.heal ?? 0}`);
      else if (undying) clauses.push(`${undying[1]}不死保留 1 點生命`);
    }
    return clauses.length > 0 ? log("sys", `${clauses.join("，")}。`) : null;
  }

  const actorSide = segment[0]!.side;
  const isReflect = (e: BattleLogEntry) => e.text.includes("護盾反彈");
  const mainStrikes = segment.filter(
    (e) => e.side === actorSide && !isReflect(e) && (e.dmg !== null || e.miss));
  const healTotal = segment
    .filter((e) => e.side === actorSide && e.heal !== null)
    .reduce((a, e) => a + (e.heal ?? 0), 0);

  // 附帶子句依發生順序：持續傷害/暈眩宣告、護盾反彈、反擊。
  const clauses: string[] = [];
  for (const e of segment) {
    const announce = /^(.+?)(陷入持續傷害|被暈眩了)！$/.exec(e.text);
    const poisoned = /^(.+?)中毒了（(\d+)層）！$/.exec(e.text);
    const shieldGain = /^(.+?)(攻擊後凝聚護盾|閃避後凝聚護盾) \+(\d+)！$/.exec(e.text);
    const empower = /^(.+?)攻擊後氣勢提升，(.+)！$/.exec(e.text);
    const weaken = /^(.+?)被弱化，(.+)！$/.exec(e.text);
    const selfWeaken = /^(.+?)捨身連段後虛弱 (.+)！$/.exec(e.text);
    const death = /^「(.+?)」即死效果觸發，(.+?)倒下了！$/.exec(e.text);
    const revive = /^(.+?)的「(.+?)」觸發，重生了！$/.exec(e.text);
    const undying = /^(.+?)不死狀態保留了 1 點生命！$/.exec(e.text);
    if (announce) {
      clauses.push(`${announce[1]}${announce[2]}`);
    } else if (poisoned) {
      clauses.push(`${poisoned[1]}中毒${poisoned[2]}層`);
    } else if (shieldGain) {
      clauses.push(`${shieldGain[1]}${shieldGain[2]} +${shieldGain[3]}`);
    } else if (empower) {
      clauses.push(`${empower[1]}氣勢提升，${empower[2]}`);
    } else if (weaken) {
      clauses.push(`${weaken[1]}被弱化，${weaken[2]}`);
    } else if (selfWeaken) {
      clauses.push(`${selfWeaken[1]}捨身後虛弱，${selfWeaken[2]}`);
    } else if (death) {
      clauses.push(`即死觸發，${death[2]}倒下`);
    } else if (revive) {
      clauses.push(`${revive[1]}重生 +${e.heal ?? 0}`);
    } else if (undying) {
      clauses.push(`${undying[1]}不死保留 1 點生命`);
    } else if (isReflect(e) && e.dmg !== null && e.dmg > 0) {
      clauses.push(`護盾反彈 ${e.dmg} 傷害`);
    } else if (e.side !== actorSide && (e.dmg !== null || e.miss)) {
      const hit = /^(.+?)的反擊(爆擊)?命中/.exec(e.text);
      const miss = /^(.+?)的反擊被/.exec(e.text);
      if (hit) clauses.push(`${hit[1]}反擊${hit[2] ? "爆擊" : ""}命中 -${e.dmg ?? 0}`);
      else if (miss) clauses.push(`${miss[1]}反擊被閃開`);
    }
  }

  if (mainStrikes.length > 0) {
    const first = mainStrikes[0]!;
    const parsed = /^(.+?)的(.+?)(?:爆擊)?(?:命中(.+?)|被(.+?)閃開了|被(.+?)的無敵狀態擋下了)！$/.exec(first.text);
    const atk = parsed?.[1] ?? "";
    const label = parsed?.[2] ?? "";
    const def = parsed?.[3] ?? parsed?.[4] ?? parsed?.[5] ?? "";
    const blockedByInvincible = parsed?.[5] !== undefined;
    const hits = mainStrikes.filter((e) => e.dmg !== null);
    const misses = mainStrikes.length - hits.length;
    const totalDmg = hits.reduce((a, e) => a + (e.dmg ?? 0), 0);
    const anyCrit = mainStrikes.some((e) => e.crit);
    let main: string;
    if (mainStrikes.length === 1) {
      main = first.miss
        ? `${atk}的${label}被${def}閃開了`
        : blockedByInvincible
          ? `${atk}的${label}被${def}的無敵狀態擋下`
          : `${atk}的${label}${anyCrit ? "爆擊" : ""}命中${def}`;
    } else if (hits.length === 0) {
      main = `${atk}的${label}${mainStrikes.length}連擊全被${def}閃開了`;
    } else if (misses > 0) {
      main = `${atk}的${label}${mainStrikes.length}連擊，${hits.length}擊命中${def}、${misses}擊被閃開${anyCrit ? "（含爆擊）" : ""}`;
    } else {
      main = `${atk}的${label}${mainStrikes.length}連擊命中${def}${anyCrit ? "（含爆擊）" : ""}`;
    }
    const text = clauses.length > 0 ? `${main}，${clauses.join("，")}！` : `${main}！`;
    return log(actorSide, text, {
      dmg: hits.length > 0 ? totalDmg : null,
      crit: anyCrit,
      miss: hits.length === 0,
      heal: healTotal > 0 ? healTotal : null,
    });
  }

  // 非打擊行動（補血/護盾/增益/弱化/防禦/暈眩無法行動）：本句即總結。
  const mainEntry = segment.find((e) => e.side === actorSide) ?? segment[0]!;
  const base = mainEntry.text.replace(/[！。]$/, "");
  const text = clauses.length > 0 ? `${base}，${clauses.join("，")}！` : mainEntry.text;
  return log(actorSide, text, { heal: healTotal > 0 ? healTotal : null });
}

export interface BattleTurnResult {
  battle: BattleState;
  entries: BattleLogEntry[];
  /** 每行動一句的戰鬥紀錄總結（玩家行動/對手行動/回合末各一句）。 */
  logLines: BattleLogEntry[];
  finished: boolean;
  won: boolean;
}

/** 玩家一回合：玩家行動 → 對手 AI → 回合末結算。move = attack/defend/技能id。 */
export function battleTurn(g: Guardian, battle: BattleState, move: string): BattleTurnResult {
  const turn = battle.turn;
  const entries: BattleLogEntry[] = [];
  const logLines: BattleLogEntry[] = [];
  // 領域效果 (2026-12-22 玩家定案防拖局)：第 50 回合「狂暴
  // 領域」雙方攻擊與爆擊傷害翻倍、第 80 回合「極限領域」
  // 再翻倍（累計攻擊×4、爆傷×4），在該回合行動前發動；
  // 防禦/血量/命中/閃避/爆擊率都不動，補血護盾不放大，
  // 拖局靠傷害暴漲打破。舊進行中戰鬥（無 frenzyLevel）
  // 回合已超過門檻時，下一回合一次補上應達層數與提示。
  const targetLevel = frenzyLevelForTurn(turn);
  let frenzyLevel = battle.frenzyLevel ?? 0;
  if (targetLevel > frenzyLevel) {
    for (let lv = frenzyLevel + 1; lv <= targetLevel; lv++) {
      const atTurn = FRENZY_TURNS[lv - 1] ?? turn;
      const line = log("sys", lv === 1
        ? `第${atTurn}回合，狂暴領域發動！雙方攻擊與爆擊傷害翻倍！`
        : `第${atTurn}回合，極限領域發動！雙方攻擊與爆擊傷害再翻倍！`);
      entries.push(line);
      logLines.push(line);
    }
    frenzyLevel = targetLevel;
  }
  const domainMult = frenzyMultiplier(frenzyLevel);
  const player: Fighter = {
    name: g.name, cls: g.cls, base: effectiveStats(g),
    skillIds: g.skillIds, st: battle.player, side: "player",
  };
  const opp: Fighter = {
    name: battle.opponent.name, cls: battle.opponent.cls,
    base: battle.opponent.stats, skillIds: battle.opponent.skillIds,
    st: battle.opp, side: "opp",
  };
  // 每行動一段 entries 合併成一句總結（2026-12-21 玩家指示）。
  const segment = (run: () => void) => {
    const start = entries.length;
    run();
    const line = summarizeActionLog(entries.slice(start));
    if (line) logLines.push(line);
  };
  // 無敵/不死 1 回合界線 (v3)：對手行動結束即到期。玩家施展
  // 後擋對手本回合行動、對手施展後擋玩家下回合行動，先後手
  // 都剛好覆蓋一次對手行動（回合末不另倒數）。
  const tickProtection = (f: Fighter) => {
    f.st.effects = f.st.effects.filter(
      (e) => e.kind !== "invincible" && e.kind !== "undying");
  };
  segment(() => act(player, opp, move, entries, domainMult));
  tickProtection(opp);
  if (opp.st.hp > 0 && player.st.hp > 0) {
    segment(() => act(opp, player, aiMove(opp, player, turn), entries, domainMult));
    tickProtection(player);
  }
  if (opp.st.hp > 0 && player.st.hp > 0) {
    segment(() => endOfTurn([player, opp], entries, domainMult));
  }
  let finished = player.st.hp <= 0 || opp.st.hp <= 0;
  let won = finished && opp.st.hp <= 0 && player.st.hp > 0;
  // 領域效果強制判定 (2026-12-22 玩家定案)：第 99 回合行動
  // 與回合末結算後仍未分勝負，依剩餘血量比例判勝負（比例
  // 相同判玩家勝）。舊進行中已超過 99 回合的戰鬥，下一回合
  // 結算後即觸發，不必重開。
  if (!finished && turn >= MAX_BATTLE_TURN) {
    const playerPct = player.st.hp / Math.max(1, player.base.hp);
    const oppPct = opp.st.hp / Math.max(1, opp.base.hp);
    won = playerPct >= oppPct;
    finished = true;
    const line = log("sys",
      `第${turn}回合強制判定：依剩餘血量比例（${player.name} ${Math.round(playerPct * 100)}%／${opp.name} ${Math.round(oppPct * 100)}%），${won ? player.name : opp.name}獲勝！`);
    entries.push(line);
    logLines.push(line);
  }
  return {
    battle: {
      ...battle, turn: turn + 1, player: player.st, opp: opp.st,
      frenzyLevel,
    },
    entries, logLines, finished, won,
  };
}

// ---------- 給 client 的房間資料 ----------
const EFFECT_LABEL: Record<EffectKind, string> = {
  atkPct: "攻擊提升", defPct: "防禦提升", critBonus: "爆擊提升",
  evaBonus: "閃避提升", hitBonus: "命中提升", dmgRed: "減傷",
  counter: "反擊架勢", hitPen: "命中下降", critPen: "爆擊下降",
  defPen: "防禦崩解", dot: "持續傷害", regen: "持續回復", stun: "暈眩",
  atkPen: "攻擊下降", evaPen: "閃避下降", poison: "中毒",
  invincible: "無敵", undying: "不死", dodgeShield: "閃避護盾",
};

/** 狀態標籤含層數/剩餘觸發次數，回合數由 client 顯示在後。 */
function effectChips(f: FighterState, skillIds: string[]) {
  const chips = f.effects.map((e) => ({
    label: e.kind === "poison"
      ? `中毒${e.value2}層`
      : e.kind === "dodgeShield"
        ? `閃避護盾剩${e.value2}次`
        : EFFECT_LABEL[e.kind],
    turns: e.turns,
  }));
  // 被動重生待命/已用（turns 0 = 不顯示回合數）。
  if (skillIds.some((id) => skillById(id)?.type === "revive")) {
    chips.push({ label: f.reviveUsed ? "重生已用" : "重生待命", turns: 0 });
  }
  return chips;
}

export function budokaiForRoom(state: BudokaiState) {
  const s = ensureShops(ensureCandidates(state));
  const g = s.guardian;
  const b = s.battle;
  return {
    introSeen: s.introSeen,
    refreshCost: REFRESH_COST,
    shopRefreshCost: SHOP_REFRESH_COST,
    equipStock: s.equipStock,
    skillStock: s.skillStock,
    trainRounds: TRAIN_ROUNDS,
    trainPoints: TRAIN_POINTS,
    maxSkills: MAX_SKILLS,
    roundLabels: ROUND_LABELS,
    rewards: BUDOKAI_REWARDS,
    candidates: s.candidates,
    guardian: g
      ? {
          charId: g.charId, name: g.name, gender: g.gender, cls: g.cls,
          grade: g.grade, stats: g.stats, personality: g.personality,
          effective: effectiveStats(g),
          trainRound: g.trainRound, weaponId: g.weaponId, armorId: g.armorId,
          skillIds: g.skillIds, wins: g.wins,
          ready: g.trainRound >= TRAIN_ROUNDS,
        }
      : null,
    battle: b && g
      ? {
          round: b.round, roundLabel: ROUND_LABELS[b.round] ?? "",
          turn: b.turn,
          opponent: {
            charId: b.opponent.charId, name: b.opponent.name,
            gender: b.opponent.gender, cls: b.opponent.cls,
            grade: b.opponent.grade, stats: b.opponent.stats,
            personality: b.opponent.personality,
            skillIds: b.opponent.skillIds,
            weaponName: b.opponent.weaponName, armorName: b.opponent.armorName,
          },
          playerHp: Math.round(b.player.hp),
          playerMaxHp: Math.round(effectiveStats(g).hp),
          playerShield: Math.round(b.player.shield),
          oppHp: Math.round(b.opp.hp),
          oppMaxHp: Math.round(b.opponent.stats.hp),
          // 領域倍率給戰鬥畫面徽章（狂暴×2/極限×4）。
          frenzyMult: frenzyMultiplier(b.frenzyLevel ?? 0),
          oppShield: Math.round(b.opp.shield),
          cooldowns: b.player.cooldowns,
          playerEffects: effectChips(b.player, g.skillIds),
          oppEffects: effectChips(b.opp, b.opponent.skillIds),
          playerReviveUsed: b.player.reviveUsed ?? false,
          oppReviveUsed: b.opp.reviveUsed ?? false,
        }
      : null,
    // 引退紀錄只顯示角色名＋資質（2026-12-22 玩家指示隱藏
    // 系別/性別標籤）；cls 仍隨資料送出供人像元件型別使用。
    retired: s.retired,
    // 各資質使用紀錄（2026-12-22）：F→SSS 順序，使用率/勝率
    // 由 client 以 uses/總 uses、wins/battles 計算顯示。
    gradeUsage: GRADES.map((g) => ({
      grade: g.grade,
      ...(s.gradeUsage[g.grade] ?? { uses: 0, wins: 0, battles: 0 }),
    })),
    totalContracts: s.totalContracts,
    totalWins: s.totalWins,
    championships: s.championships,
  };
}
