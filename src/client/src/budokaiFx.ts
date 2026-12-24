// 武鬥大會戰鬥特效邏輯 (2026-12-21 玩家指示)：攻擊命中小震動
// 小特效、爆擊大震動大特效；同日追加技能特效——物理/魔法技能
// 依稀有度六階（普通→神話）追加不同程度華麗特效（物理依名稱
// 造型突刺/橫斬/迴旋/重劈/劍氣等、魔法法陣光束、顏色與粒子
// 以元素為主類型為輔、技能名大字）。
// 純函式把伺服器戰鬥 log entries 分類成要演出的事件：log 文字
// 含「技能名」者對照技能表判定系別/類型/稀有度；普通攻擊
// 維持原小特效；連擊/斬殺多擊只有第一擊演全套、後續小特效
// （手機效能優先，AQUOS sense9 實測基準）。演出在
// budokaiUi.tsx ArenaTab，樣式在 theme.css .bdk-sfx-*。

export interface BattleEntryLike {
  side: "player" | "opp" | "sys";
  text: string;
  dmg: number | null;
  crit: boolean;
  miss: boolean;
  heal: number | null;
}

/** 技能元素 (2026-12-21 玩家指示)：依技能名稱敘述逐招分類，
 * 特效顏色/粒子造型以元素為主、類型為輔（光的技能名不再出
 * 暗色特效）。物理無明顯元素者歸 steel（銀白武技）。 */
export type SkillElement =
  | "light" | "dark" | "fire" | "ice" | "lightning" | "wind"
  | "water" | "earth" | "poison" | "blood" | "star" | "nature"
  | "arcane" | "steel";

/** 物理造型 (2026-12-21 玩家指示)：依名稱敘述分突刺直線/
 * 橫斬弧光/交錯斬/迴旋圓斬/連刺多點/重劈裂地/劍氣遠程/
 * 格擋架勢/蓄勢光環/疾走殘影/揚散煙塵，顏色走元素分類。 */
export type PhysicalForm =
  | "thrust" | "slash" | "cross" | "spin" | "multi" | "heavy"
  | "wave" | "guard" | "stance" | "dash" | "scatter";

/** 技能特效身分：由 log 的「技能名」對照技能表解析。 */
export interface SkillFxInfo {
  name: string;
  cls: "physical" | "magic";
  type: string;
  /** 稀有度階級 0 普通 … 5 神話 */
  tier: number;
  /** 元素（顏色/粒子造型主軸） */
  element: SkillElement;
  /** 物理造型；魔法為 undefined（法陣/光束基礎形狀） */
  form?: PhysicalForm;
}

// 500 招逐招元素對照（2026-12-21 盤點名稱敘述分類；同日技能
// 擴充 v2 物理/魔法各加 100 招＋舊稀有招改名，特效分類同步；
// 測試覆蓋全 500 招皆有分類、不重複）。改技能名要回來核對這張表。
const ELEMENT_SKILL_IDS: Record<SkillElement, string[]> = {
  light: [
    "mag_008", "mag_022", "mag_025", "mag_027", "mag_029", "mag_031",
    "mag_049", "mag_052", "mag_056", "mag_061", "mag_075", "mag_093",
    "mag_108", "mag_125", "mag_128", "mag_130", "mag_143", "mag_156",
    "mag_161", "mag_164", "mag_186", "phys_010", "phys_075", "phys_079",
    "phys_130", "phys_162", "phys_166", "phys_185",
  ],
  dark: [
    "mag_006", "mag_007", "mag_009", "mag_010", "mag_013", "mag_020",
    "mag_024", "mag_035", "mag_038", "mag_048", "mag_059", "mag_060",
    "mag_063", "mag_064", "mag_066", "mag_069", "mag_071", "mag_073",
    "mag_078", "mag_083", "mag_087", "mag_088", "mag_089", "mag_090",
    "mag_091", "mag_107", "mag_112", "mag_120", "mag_136", "mag_144",
    "mag_166", "mag_168", "mag_170", "mag_174", "mag_176", "mag_178",
    "mag_179", "mag_187", "mag_188", "mag_190", "mag_191", "phys_009",
    "phys_015", "phys_024", "phys_033", "phys_036", "phys_037", "phys_039",
    "phys_042", "phys_057", "phys_059", "phys_061", "phys_087", "phys_089",
    "phys_090", "phys_091", "phys_109", "phys_114", "phys_122", "phys_137",
    "phys_144", "phys_149", "phys_156", "phys_165", "phys_168", "phys_188",
    "phys_190", "phys_191", "phys_195",
  ],
  fire: [
    "mag_001", "mag_017", "mag_046", "mag_080", "mag_085", "mag_101",
    "mag_109", "mag_113", "mag_115", "mag_122", "mag_132", "mag_137",
    "mag_152", "mag_184", "phys_026", "phys_047", "phys_072", "phys_106",
    "phys_113", "phys_120", "phys_134", "phys_152", "phys_155",
  ],
  ice: [
    "mag_002", "mag_018", "mag_053", "mag_076", "mag_081", "mag_098",
    "mag_102", "mag_110", "mag_116", "mag_123", "mag_160", "mag_173",
    "mag_198", "phys_107", "phys_119", "phys_135", "phys_150", "phys_161",
  ],
  lightning: [
    "mag_003", "mag_014", "mag_019", "mag_084", "mag_099", "mag_106",
    "mag_118", "mag_142", "mag_153", "mag_194", "mag_199", "phys_022",
    "phys_099", "phys_108", "phys_121", "phys_142", "phys_173", "phys_194",
    "phys_198", "phys_200",
  ],
  wind: [
    "mag_040", "mag_103", "mag_117", "mag_129", "mag_146", "mag_159",
    "mag_183", "phys_002", "phys_003", "phys_004", "phys_006", "phys_011",
    "phys_017", "phys_018", "phys_023", "phys_032", "phys_038", "phys_040",
    "phys_058", "phys_094", "phys_096", "phys_104", "phys_112", "phys_118",
    "phys_145", "phys_146", "phys_148", "phys_193",
  ],
  water: [
    "mag_026", "mag_039", "mag_042", "mag_057", "mag_104", "mag_119",
    "mag_126", "mag_145", "mag_148", "mag_158", "mag_163", "mag_181",
    "phys_020", "phys_034", "phys_095", "phys_123", "phys_127", "phys_147",
    "phys_184",
  ],
  earth: [
    "mag_051", "mag_054", "mag_058", "mag_105", "mag_157", "mag_167",
    "mag_182", "phys_005", "phys_008", "phys_012", "phys_052", "phys_054",
    "phys_056", "phys_065", "phys_067", "phys_076", "phys_097", "phys_100",
    "phys_103", "phys_110", "phys_158", "phys_160", "phys_163", "phys_171",
    "phys_174", "phys_186", "phys_197", "phys_199",
  ],
  poison: [
    "mag_062", "mag_065", "mag_082", "mag_086", "mag_133", "mag_134",
    "mag_138", "mag_169", "mag_172", "phys_081", "phys_084", "phys_133",
    "phys_136", "phys_138", "phys_167", "phys_172",
  ],
  blood: [
    "mag_068", "mag_070", "mag_135", "mag_175", "mag_177", "mag_180",
    "phys_028", "phys_029", "phys_031", "phys_044", "phys_046", "phys_049",
    "phys_064", "phys_068", "phys_069", "phys_070", "phys_071", "phys_073",
    "phys_080", "phys_082", "phys_083", "phys_085", "phys_086", "phys_111",
    "phys_132", "phys_154", "phys_175", "phys_176", "phys_177", "phys_178",
    "phys_179", "phys_180", "phys_189",
  ],
  star: [
    "mag_004", "mag_016", "mag_030", "mag_032", "mag_033", "mag_036",
    "mag_037", "mag_041", "mag_043", "mag_047", "mag_050", "mag_055",
    "mag_074", "mag_077", "mag_096", "mag_111", "mag_121", "mag_124",
    "mag_139", "mag_141", "mag_149", "mag_155", "mag_185", "mag_195",
    "phys_143",
  ],
  nature: [
    "mag_028", "mag_095", "mag_127", "mag_131", "mag_162", "mag_192",
    "phys_007", "phys_013", "phys_014", "phys_025", "phys_030", "phys_035",
    "phys_043", "phys_125", "phys_126", "phys_128", "phys_129", "phys_131",
    "phys_141", "phys_181",
  ],
  arcane: [
    "mag_005", "mag_011", "mag_012", "mag_015", "mag_023", "mag_034",
    "mag_044", "mag_045", "mag_067", "mag_072", "mag_079", "mag_092",
    "mag_094", "mag_097", "mag_100", "mag_114", "mag_140", "mag_147",
    "mag_150", "mag_151", "mag_154", "mag_165", "mag_171", "mag_189",
    "mag_193", "mag_196", "mag_197", "mag_200", "phys_196",
  ],
  steel: [
    "mag_021", "phys_001", "phys_016", "phys_019", "phys_021", "phys_027",
    "phys_041", "phys_045", "phys_048", "phys_050", "phys_051", "phys_053",
    "phys_055", "phys_060", "phys_062", "phys_063", "phys_066", "phys_074",
    "phys_077", "phys_078", "phys_088", "phys_092", "phys_093", "phys_098",
    "phys_101", "phys_102", "phys_105", "phys_115", "phys_116", "phys_117",
    "phys_124", "phys_139", "phys_140", "phys_151", "phys_153", "phys_157",
    "phys_159", "phys_164", "phys_169", "phys_170", "phys_182", "phys_183",
    "phys_187", "phys_192",
  ],
};
// v3 新類型 100 招元素分類 (2026-12-24)：中毒毒色、即死/弱化
// 暗色、無敵/重生光色、閃避護盾風色、捨身連段血色等，依
// 名稱關鍵字逐招歸類（光系不出現暗色特效）。
const ELEMENT_SKILL_IDS_V3: Partial<Record<SkillElement, string[]>> = {
  arcane: ["mag_201", "mag_213", "mag_216", "mag_217", "mag_218", "mag_224", "mag_228", "mag_231", "mag_234", "mag_235", "mag_239", "mag_241"],
  blood: ["phys_233", "phys_234", "phys_236", "phys_237"],
  dark: ["phys_211", "phys_223", "phys_225", "phys_238", "phys_239", "phys_240", "phys_241", "phys_242", "phys_243", "phys_246", "phys_247", "phys_248", "mag_211", "mag_223", "mag_226", "mag_227", "mag_233", "mag_236", "mag_238", "mag_240", "mag_242", "mag_243", "mag_246", "mag_247", "mag_248"],
  earth: ["phys_204", "phys_206"],
  fire: ["phys_213", "phys_216", "phys_217", "phys_218", "phys_235", "phys_244", "phys_245", "phys_249", "phys_250", "mag_244", "mag_245", "mag_250"],
  ice: ["mag_204"],
  light: ["phys_201", "phys_203", "phys_205", "phys_220", "phys_221", "phys_222", "mag_203", "mag_205", "mag_219", "mag_220", "mag_221", "mag_222", "mag_249"],
  poison: ["phys_207", "phys_208", "phys_209", "phys_210", "phys_212", "mag_207", "mag_208", "mag_209", "mag_210", "mag_212"],
  star: ["phys_228", "phys_229", "phys_230", "phys_231", "phys_232", "mag_202", "mag_206", "mag_214", "mag_225", "mag_229", "mag_230", "mag_232", "mag_237"],
  steel: ["phys_202", "phys_219", "phys_227"],
  wind: ["phys_214", "phys_215", "phys_224", "phys_226", "mag_215"],
};
export const SKILL_ELEMENT_BY_ID = new Map<string, SkillElement>(
  ([ELEMENT_SKILL_IDS, ELEMENT_SKILL_IDS_V3] as Record<string, string[]>[])
    .flatMap((table) => Object.entries(table)
      .flatMap(([element, ids]) => ids.map((id) => [id, element as SkillElement] as const))),
);
export function skillElementOf(id: string, cls: "physical" | "magic"): SkillElement {
  return SKILL_ELEMENT_BY_ID.get(id) ?? (cls === "magic" ? "arcane" : "steel");
}

// 物理 250 招逐招造型對照（2026-12-21 盤點名稱敘述分類；
// 技能擴充 v2/v3 後測試覆蓋全 250 招皆有造型、不重複）。
const FORM_SKILL_IDS: Record<PhysicalForm, string[]> = {
  thrust: [
    "phys_003", "phys_006", "phys_009", "phys_010", "phys_011", "phys_063",
    "phys_064", "phys_070", "phys_082", "phys_083", "phys_084", "phys_086",
    "phys_089", "phys_100", "phys_101", "phys_107", "phys_108", "phys_135",
    "phys_136", "phys_138", "phys_169", "phys_175", "phys_177", "phys_187",
    "phys_188", "phys_191",
  ],
  slash: [
    "phys_013", "phys_061", "phys_062", "phys_066", "phys_068", "phys_069",
    "phys_071", "phys_072", "phys_073", "phys_080", "phys_081", "phys_085",
    "phys_087", "phys_102", "phys_106", "phys_111", "phys_113", "phys_132",
    "phys_133", "phys_134", "phys_137", "phys_170", "phys_172", "phys_176",
    "phys_178", "phys_179", "phys_189", "phys_190",
  ],
  cross: ["phys_019", "phys_115"],
  spin: [
    "phys_004", "phys_007", "phys_016", "phys_018", "phys_023", "phys_090",
    "phys_105", "phys_117",
  ],
  multi: [
    "phys_015", "phys_017", "phys_020", "phys_021", "phys_022", "phys_024",
    "phys_116", "phys_118", "phys_119", "phys_120", "phys_121", "phys_122",
    "phys_123", "phys_124",
  ],
  heavy: [
    "phys_001", "phys_005", "phys_008", "phys_012", "phys_014", "phys_065",
    "phys_067", "phys_088", "phys_097", "phys_099", "phys_103", "phys_110",
    "phys_114", "phys_171", "phys_173", "phys_174", "phys_197", "phys_198",
    "phys_199", "phys_200",
  ],
  wave: ["phys_002", "phys_091", "phys_109", "phys_112", "phys_180"],
  guard: [
    "phys_050", "phys_051", "phys_052", "phys_053", "phys_054", "phys_055",
    "phys_074", "phys_075", "phys_076", "phys_077", "phys_078", "phys_079",
    "phys_092", "phys_093", "phys_095", "phys_096", "phys_098", "phys_131",
    "phys_157", "phys_158", "phys_159", "phys_160", "phys_161", "phys_162",
    "phys_181", "phys_182", "phys_183", "phys_184", "phys_185", "phys_186",
    "phys_192", "phys_193", "phys_194", "phys_195", "phys_196",
  ],
  stance: [
    "phys_025", "phys_026", "phys_027", "phys_028", "phys_029", "phys_030",
    "phys_031", "phys_032", "phys_033", "phys_034", "phys_035", "phys_036",
    "phys_037", "phys_044", "phys_045", "phys_046", "phys_047", "phys_048",
    "phys_049", "phys_125", "phys_126", "phys_127", "phys_128", "phys_129",
    "phys_130", "phys_139", "phys_140", "phys_141", "phys_142", "phys_143",
    "phys_144", "phys_151", "phys_152", "phys_153", "phys_154", "phys_155",
    "phys_156",
  ],
  dash: [
    "phys_038", "phys_039", "phys_040", "phys_041", "phys_042", "phys_043",
    "phys_057", "phys_058", "phys_060", "phys_094", "phys_104", "phys_145",
    "phys_146", "phys_147", "phys_148", "phys_149", "phys_150", "phys_168",
  ],
  scatter: [
    "phys_056", "phys_059", "phys_163", "phys_164", "phys_165", "phys_166",
    "phys_167",
  ],
};
// v3 物理新招 50 招造型：護盾/無敵格擋、毒/必中突刺、捨身
// 連段連刺、即死重劈、不死/重生蓄勢、閃避護盾疾走。
const FORM_SKILL_IDS_V3: Partial<Record<PhysicalForm, string[]>> = {
  dash: ["phys_223", "phys_224", "phys_225", "phys_226", "phys_227"],
  guard: ["phys_201", "phys_202", "phys_203", "phys_204", "phys_205", "phys_206", "phys_219", "phys_220", "phys_221", "phys_222"],
  heavy: ["phys_247", "phys_248"],
  multi: ["phys_233", "phys_234", "phys_235", "phys_236", "phys_237"],
  slash: ["phys_213", "phys_214", "phys_215", "phys_216", "phys_217", "phys_218", "phys_238", "phys_239", "phys_240", "phys_241", "phys_242", "phys_243"],
  stance: ["phys_244", "phys_245", "phys_246", "phys_249", "phys_250"],
  thrust: ["phys_207", "phys_208", "phys_209", "phys_210", "phys_211", "phys_212", "phys_228", "phys_229", "phys_230", "phys_231", "phys_232"],
};
export const PHYSICAL_FORM_BY_ID = new Map<string, PhysicalForm>(
  ([FORM_SKILL_IDS, FORM_SKILL_IDS_V3] as Record<string, string[]>[])
    .flatMap((table) => Object.entries(table)
      .flatMap(([form, ids]) => ids.map((id) => [id, form as PhysicalForm] as const))),
);
export function physicalFormOf(id: string): PhysicalForm {
  return PHYSICAL_FORM_BY_ID.get(id) ?? "slash";
}

export interface HitFx {
  /** 特效演在誰身上（被攻擊者，或補血/護盾/增益的施放者） */
  target: "player" | "opp";
  /** 施放/攻擊者 */
  caster: "player" | "opp";
  crit: boolean;
  miss: boolean;
  dmg: number;
  /** 技能事件才有；普通攻擊/反擊/閃避普攻為 undefined */
  skill?: SkillFxInfo;
  /** 全套技能特效（該技能本回合第一擊或施放）；後續連擊為小特效 */
  full?: boolean;
  /** 非傷害施放（補血/護盾/增益演在施放者、弱化演在對手） */
  cast?: boolean;
  heal?: number | null;
}

// 技能稀有度門檻（依價格分階，鏡像 server/src/budokai.ts
// rarityTier 與 budokaiUi rarityOf，改門檻要一起改）。
export const SKILL_RARITY_CAPS = [25, 45, 70, 95, 120];
export function skillTierOf(price: number): number {
  const tier = SKILL_RARITY_CAPS.findIndex((cap) => price <= cap);
  return tier === -1 ? SKILL_RARITY_CAPS.length : tier;
}

/** 演在施放者身上的技能類型；其餘（傷害/弱化/暈眩/持續傷害）演在對手。 */
const SELF_SKILL_TYPES = new Set([
  "heal", "shield", "buffAtk", "buffDef", "buffCrit", "buffEva", "counter",
  // v3：無敵/不死/閃避護盾演在施放者（重生被動由重生紀錄觸發）。
  "invincible", "undying", "dodgeShield", "revive",
]);
export const isSelfSkillType = (type: string) => SELF_SKILL_TYPES.has(type);

export interface SkillFxColors {
  /** 主色（斬擊/法陣/粒子） */
  main: string;
  /** 亮色（核心/星屑/大字漸層端） */
  sub: string;
  /** 深色（大字描邊陰影） */
  deep: string;
}

/** 元素配色（2026-12-21 玩家指示，元素為主）：光金白、暗紫黑、
 * 火紅橙、冰藍白、雷黃紫、風青綠、水藍、土琥珀、毒黃綠帶紫、
 * 血猩紅、星銀藍紫、自然綠、奧術紫粉、鋼銀白。 */
export const ELEMENT_FX_COLORS: Record<SkillElement, SkillFxColors> = {
  light: { main: "#f5c542", sub: "#fff7d6", deep: "#7a5200" },
  dark: { main: "#7c3aed", sub: "#c4b5fd", deep: "#150826" },
  fire: { main: "#ff5a2a", sub: "#ffd166", deep: "#7a1e00" },
  ice: { main: "#6fd3ff", sub: "#e6f7ff", deep: "#0c4a6e" },
  lightning: { main: "#facc15", sub: "#c4b5fd", deep: "#713f12" },
  wind: { main: "#2dd4bf", sub: "#ccfbf1", deep: "#134e4a" },
  water: { main: "#38bdf8", sub: "#bae6fd", deep: "#0c3a5e" },
  earth: { main: "#d29a4b", sub: "#f0dcc4", deep: "#5e3a10" },
  poison: { main: "#a3d635", sub: "#e9d5ff", deep: "#3f2a5e" },
  blood: { main: "#e11d48", sub: "#fda4af", deep: "#5e0a1e" },
  star: { main: "#a5b4fc", sub: "#ffffff", deep: "#312e81" },
  nature: { main: "#22c55e", sub: "#d9f99d", deep: "#14532d" },
  arcane: { main: "#c084fc", sub: "#f0abfc", deep: "#581c87" },
  steel: { main: "#cbd5e1", sub: "#ffffff", deep: "#334155" },
};

/** 元素粒子造型 class（theme.css .bdk-sfx-p-*）：光/星星屑、
 * 暗漩渦環、火焰、冰晶菱片、雷電弧、風痕、水滴、土塊、毒泡、
 * 血滴、葉片、奧術菱鑽、鋼火花。補血類型保留十字形（類型
 * 為輔）、顏色仍走元素。 */
export function elementParticleClass(element: SkillElement, type: string): string {
  if (type === "heal") return "bdk-sfx-cross";
  switch (element) {
    case "light": case "star": return "bdk-sfx-star";
    case "dark": return "bdk-sfx-p-vortex";
    case "fire": return "bdk-sfx-p-flame";
    case "ice": return "bdk-sfx-p-shard";
    case "lightning": return "bdk-sfx-p-bolt";
    case "wind": return "bdk-sfx-p-streak";
    case "water": case "blood": return "bdk-sfx-p-drop";
    case "earth": return "bdk-sfx-p-chunk";
    case "poison": return "bdk-sfx-p-bubble";
    case "nature": return "bdk-sfx-p-leaf";
    case "arcane": return "bdk-sfx-p-diamond";
    case "steel": return "bdk-sfx-p-spark";
  }
}

/** 特效配色：有元素時以元素為主（2026-12-21 玩家指示，補血/
 * 護盾/增益/弱化等類型只作造型輔助）；無元素退回舊類型配色。 */
export function skillFxColors(
  cls: "physical" | "magic", type: string, element?: SkillElement,
): SkillFxColors {
  if (element) return ELEMENT_FX_COLORS[element];
  switch (type) {
    case "heal":
      return { main: "#4ade80", sub: "#d9f99d", deep: "#14532d" };
    case "shield":
      return { main: "#38bdf8", sub: "#bae6fd", deep: "#0c4a6e" };
    case "buffAtk":
    case "buffDef":
    case "buffCrit":
    case "buffEva":
    case "counter":
      return { main: "#fbbf24", sub: "#fef3c7", deep: "#78350f" };
    case "debuffHit":
    case "debuffDef":
    case "weaken":
      return { main: "#b8a9d9", sub: "#e6def7", deep: "#3b3159" };
    case "stun":
      return { main: "#facc15", sub: "#fef9c3", deep: "#713f12" };
    case "dot":
    case "poison":
      return { main: "#a8bf6a", sub: "#e7f0c8", deep: "#3f4a1e" };
    case "invincible":
    case "revive":
      return { main: "#f5c542", sub: "#fff7d6", deep: "#7a5200" };
    case "undying":
    case "recklessCombo":
      return { main: "#e11d48", sub: "#fda4af", deep: "#5e0a1e" };
    case "deathStrike":
      return { main: "#7c3aed", sub: "#c4b5fd", deep: "#150826" };
    default: // damage / multiHit / execute / lifesteal
      return cls === "magic"
        ? { main: "#a78bfa", sub: "#93c5fd", deep: "#3b1d6e" }
        : { main: "#ff7a3c", sub: "#ffd166", deep: "#7a1e00" };
  }
}

/**
 * 從一回合的 entries 抽出演出事件。resolveSkill 以技能名查
 * 系別/類型/稀有度（查不到就當普通攻擊處理）。規則：
 * - 傷害型技能：演在被攻擊者；同技能本回合第一擊全套特效，
 *   連擊/斬殺後續擊只演小特效（避免每擊全套卡頓）。
 * - 補血/護盾/增益：演在施放者；弱化：演在對手。
 * - 技能被閃開：只演閃避＋技能名小字，不震動。
 * - 護盾反彈、持續傷害結算（sys）、吸血回血條目、暈眩/持續
 *   傷害宣告、防禦回血不另演（傷害條目本身已帶技能特效）。
 */
export function battleHitFx(
  entries: readonly BattleEntryLike[],
  resolveSkill?: (name: string) => SkillFxInfo | undefined,
): HitFx[] {
  const hits: HitFx[] = [];
  const fullShown = new Set<string>();
  for (const e of entries) {
    if (e.side === "sys") continue; // 持續傷害等系統結算
    if (e.text.includes("護盾反彈")) continue; // 反彈不是主動攻擊
    const caster = e.side;
    const foe = caster === "player" ? "opp" : "player";
    const nameMatch = /「([^」]+)」/.exec(e.text);
    const skill = nameMatch && resolveSkill ? resolveSkill(nameMatch[1] ?? "") : undefined;
    if (e.miss) {
      hits.push({ target: foe, caster, crit: false, miss: true, dmg: 0, skill, full: false });
    } else if (e.dmg !== null) {
      let full = false;
      if (skill) {
        const key = `${caster}:${skill.name}`;
        full = !fullShown.has(key);
        fullShown.add(key);
      }
      hits.push({ target: foe, caster, crit: e.crit, miss: false, dmg: e.dmg, skill, full });
    } else if (skill) {
      hits.push({
        target: isSelfSkillType(skill.type) ? caster : foe,
        caster, crit: false, miss: false, dmg: 0,
        skill, full: true, cast: true, heal: e.heal,
      });
    }
    // 無技能名的 dmg=null 條目（吸血回血/暈眩宣告/防禦等）不演出
  }
  return hits;
}

/** 每個事件的演出間隔（ms）：技能全套依稀有度拉長（普通約
 * 360ms→神話約 685ms，爆擊再加），連擊後續壓縮；整回合總長
 * 壓在約 1.6 秒內不拖節奏（倍速在呼叫端等比縮放）。 */
export function hitFxDurations(hits: readonly HitFx[]): number[] {
  const base = hits.map((h) => {
    if (h.miss) return 200;
    const tier = h.skill?.tier ?? 0;
    if (h.cast) return 360 + tier * 70;
    if (h.skill && h.full) return 360 + tier * 65 + (h.crit ? 140 : 0);
    if (h.skill) return h.crit ? 420 : 240;
    return h.crit ? 460 : 280;
  });
  const total = base.reduce((a, b) => a + b, 0);
  const cap = 1600;
  if (total <= cap) return base;
  const scale = cap / total;
  return base.map((d) => Math.max(110, Math.round(d * scale)));
}

/** 戰鬥倍速四檔 (2026-12-21 玩家指示由 1/2 倍擴為 1/2/3/4
 * 倍)：點按循環切換、記住選擇。舊存檔相容——存過的 2 照常
 * 讀 2、早期存過的 3 現在就是 3 倍，任何舊值/壞值夾進
 * 1~4 或退回 1 倍，不報錯。 */
export type BattleSpeed = 1 | 2 | 3 | 4;

export function parseBattleSpeed(saved: string | null | undefined): BattleSpeed {
  const n = Number(saved);
  if (!Number.isFinite(n)) return 1;
  const r = Math.round(n);
  return r <= 1 ? 1 : r >= 4 ? 4 : (r as BattleSpeed);
}

export function nextBattleSpeed(current: BattleSpeed): BattleSpeed {
  return current >= 4 ? 1 : ((current + 1) as BattleSpeed);
}

/** 技能粒子數：普通約 4 顆→神話約 24 顆（1/2 倍速原樣）；
 * 3 倍速約七成、4 倍速約五成半封頂，高倍速特效重疊不堆
 * 粒子，手機不卡（AQUOS sense9 基準）。 */
export function fxParticleCount(tier: number, speed = 1): number {
  const base = 4 + tier * 4;
  if (speed <= 2) return base;
  return Math.max(4, Math.round(base * (speed >= 4 ? 0.55 : 0.7)));
}

/** 手機震動模式：命中短震、爆擊長震分段；技能全套依稀有度
 * 加強（傳奇以上分段大震）、施放類輕震；閃避不震。倍速時
 * 等比縮短；3/4 倍速封頂為單段短震（最長 40ms），不分段
 * 連震（頻率節流在呼叫端）。跟大聲音開關由呼叫端決定。 */
export function hitVibratePattern(hit: HitFx, speed = 1): number | number[] | null {
  if (hit.miss) return null;
  const scale = (ms: number) => Math.max(10, Math.round(ms / speed));
  const tier = hit.skill?.tier ?? 0;
  const pattern: number | number[] = hit.cast
    ? tier <= 1
      ? scale(25)
      : tier <= 3
        ? [scale(30), scale(40), scale(35)]
        : [scale(40), scale(50), scale(60)]
    : hit.skill && hit.full
      ? hit.crit
        ? [scale(80 + tier * 8), scale(40), scale(150 + tier * 22)]
        : tier >= 4
          ? [scale(60 + tier * 10), scale(40), scale(90 + tier * 16)]
          : scale(40 + tier * 14)
      : hit.crit
        ? [scale(70), scale(40), scale(150)]
        : scale(40);
  if (speed < 3) return pattern;
  // 高倍速封頂：分段模式併成單段短震，總長夾在 12~40ms，
  // 爆擊/高稀有度仍比普攻明顯，但不會連續震不停。
  const total = Array.isArray(pattern)
    ? pattern.reduce((a, b) => a + b, 0)
    : pattern;
  return Math.min(40, Math.max(12, total));
}

/** 自動戰鬥出招 (2026-12-21 玩家指示)：補血在血量偏低時優先，
 * 護盾在沒盾且血量偏低時開，增益/弱化開場先上，斬殺等對手
 * 血量低時用，其餘攻擊型技能依價格高到低（越貴越強），
 * 無可用技能時普通攻擊。回傳 move（attack 或技能 id）。 */
export function pickAutoMove(opts: {
  skillIds: readonly string[];
  cooldowns: Readonly<Record<string, number>>;
  playerHpPct: number;
  oppHpPct: number;
  playerShield: number;
  turn: number;
  skillType: (id: string) => string | undefined;
  skillPrice: (id: string) => number;
}): string {
  const ready = opts.skillIds.filter((id) => (opts.cooldowns[id] ?? 0) <= 0);
  const byType = (t: string) =>
    ready
      .filter((id) => opts.skillType(id) === t)
      .sort((a, b) => opts.skillPrice(b) - opts.skillPrice(a))[0];
  const heal = byType("heal");
  if (heal && opts.playerHpPct < 0.55) return heal;
  // v3：不死殘血保命、無敵血量偏低擋一波（重生被動不主動選）
  const undying = byType("undying");
  if (undying && opts.playerHpPct < 0.35) return undying;
  const invincible = byType("invincible");
  if (invincible && opts.playerHpPct < 0.55) return invincible;
  const shield = byType("shield");
  if (shield && opts.playerShield <= 0 && opts.playerHpPct < 0.8) return shield;
  if (opts.turn <= 2) {
    for (const t of ["buffAtk", "buffCrit", "debuffDef", "counter", "buffEva", "buffDef", "debuffHit", "dodgeShield"]) {
      const id = byType(t);
      if (id) return id;
    }
  }
  const execute = byType("execute");
  if (execute && opts.oppHpPct < 0.5) return execute;
  let attackSkills = ready
    .filter((id) => ["damage", "multiHit", "lifesteal", "stun", "dot", "execute", "shieldStrike", "poison", "empowerStrike", "sureStrike", "recklessCombo", "weaken", "deathStrike"].includes(opts.skillType(id) ?? ""))
    .sort((a, b) => opts.skillPrice(b) - opts.skillPrice(a));
  // 即死長冷卻先留著：對手血量還高且有其他攻擊招時不亂丟。
  if (opts.oppHpPct > 0.65 && attackSkills.length > 1) {
    const held = attackSkills.filter((id) => opts.skillType(id) !== "deathStrike");
    if (held.length > 0) attackSkills = held;
  }
  if (attackSkills[0]) return attackSkills[0];
  for (const t of ["buffAtk", "buffCrit", "debuffDef", "counter", "buffEva", "buffDef", "debuffHit", "dodgeShield"]) {
    const id = byType(t);
    if (id) return id;
  }
  if (heal && opts.playerHpPct < 0.8) return heal;
  if (shield && opts.playerShield <= 0) return shield;
  return "attack";
}
