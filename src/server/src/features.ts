// Feature data for the room's progression systems (2026-12-12):
// coins/gacha, collection album, achievements, affection + outfits,
// daily tasks/sign-in, postcards, group chat, festival
// events, dreams and cooking. Logic lives in actions.ts.

import type { EventDef } from "./lines";

// 轉蛋一次 10 金幣（2026-12-13 使用者要求由 5 金幣調漲一倍；
// 商店道具原價同步按原比例 ×2，見下方 SHOP_ITEMS）。
export const GACHA_COST = 10;
// 金幣每日獲得無上限（2026-12-12 使用者要求取消原本每日 100 枚的
// 上限）；金幣餘額同樣無上限，互動、任務、簽到賺多少都全額入帳。
export const START_COINS = 20;

export type Category =
  | "story"
  | "taiwan"
  | "japan"
  | "onsen"
  | "concert"
  | "battle"
  | "coast"
  | "world"
  | "tour"
  | "fest"
  | "activity"
  | "mount"
  | "beach"
  | "mall"
  | "club"
  | "joint"
  | "baiyue"
  | "craft"
  | "pet"
  | "trad"
  | "sci"
  | "garden"
  | "board"
  | "astro"
  | "farm";
export const CATEGORY_LABEL: Record<Category, string> = {
  story: "劇情日常",
  taiwan: "台灣旅遊",
  japan: "日本旅遊",
  onsen: "溫泉",
  concert: "演唱會",
  battle: "對戰",
  coast: "散步",
  world: "世界旅遊",
  tour: "巡迴演唱會",
  fest: "各國節日",
  activity: "特殊活動",
  mount: "登山健行",
  beach: "海邊游泳",
  mall: "百貨購物",
  club: "夜店駐唱",
  joint: "聯合演出",
  baiyue: "台灣百岳",
  craft: "手作工坊",
  pet: "寵物照顧",
  trad: "傳統工藝",
  sci: "科學實驗",
  garden: "園藝與花草",
  board: "桌遊與益智",
  astro: "天文與宇宙",
  farm: "農場與田園",
};

export function categoryOf(def: EventDef): Category {
  // 1000-event expansion ids carry their category in the prefix.
  if (def.id.startsWith("battlewin_") || def.id.startsWith("battlelose_"))
    return "battle";
  if (def.id.startsWith("liveev_")) return "concert";
  if (def.id.startsWith("onsen3_")) return "onsen";
  if (def.id.startsWith("tw3_")) return "taiwan";
  if (def.id.startsWith("jp3_")) return "japan";
  if (def.id.startsWith("storyev_")) return "story";
  // Taichung coastal walk events (walk action only) and the old
  // all-Taiwan walk spots that moved into the gacha pool.
  if (def.id.startsWith("world_")) return "world";
  if (def.id.startsWith("tour_")) return "tour";
  if (def.id.startsWith("fest_")) return "fest";
  if (def.id.startsWith("act_")) return "activity";
  // Adventure expansion ids are <cat>_<slug>_<0-3>; the trailing
  // variant digit keeps old story ids like club_recruit in story.
  if (/^mount_.+_\d$/.test(def.id)) return "mount";
  if (/^beach_.+_\d$/.test(def.id)) return "beach";
  if (/^mall_.+_\d$/.test(def.id)) return "mall";
  if (/^club_.+_\d$/.test(def.id)) return "club";
  if (/^joint_.+_\d$/.test(def.id)) return "joint";
  if (/^baiyue_.+_\d$/.test(def.id)) return "baiyue";
  // Weekly batch 2026-12-23 ids are <cat>_<slug> with no variant digit.
  if (def.id.startsWith("craft_")) return "craft";
  if (def.id.startsWith("pet_")) return "pet";
  if (def.id.startsWith("trad_")) return "trad";
  if (def.id.startsWith("sci_")) return "sci";
  // Weekly batch 2026-12-30 new categories, same <cat>_<slug> shape.
  if (def.id.startsWith("garden_")) return "garden";
  if (def.id.startsWith("board_")) return "board";
  if (def.id.startsWith("astro_")) return "astro";
  if (def.id.startsWith("farm_")) return "farm";
  if (def.id.startsWith("coast_")) return "coast";
  if (def.id.startsWith("walkold_")) return "taiwan";
  if (def.id === "concert") return "concert";
  if (def.title.includes("溫泉")) return "onsen";
  if (def.title.includes("日本")) return "japan";
  if (
    def.title.includes("台灣") ||
    def.title.includes("四人旅遊") ||
    def.id.startsWith("tw_") ||
    def.id.startsWith("tw2_")
  )
    return "taiwan";
  return "story";
}

export type OutfitCategory =
  | "daily"
  | "world"
  | "job"
  | "stage"
  | "sport"
  | "fantasy"
  | "festival";
export const OUTFIT_CATEGORY_LABEL: Record<OutfitCategory, string> = {
  daily: "日常四季",
  world: "世界風情",
  job: "職業角色",
  stage: "舞台音樂",
  sport: "運動武道",
  fantasy: "奇幻可愛",
  festival: "節慶限定",
};


// 好感度等級 (2026-12-13 使用者要求): 上限 LV99, 越後面越難升 —
// cumulative affection points needed for level L grows as
// 3*(L-1)^1.6 (LV10≈101, LV30≈655, LV50≈1505, LV99≈4590), and
// every affection gain is halved in addAffection. Stored points are
// unchanged, so existing progress converts straight into the new
// level. Outfit needAffection is now a required LV (mapped from the
// old point thresholds proportionally onto the LV99 scale).
export const AFFECTION_MAX_LEVEL = 99;
export function affectionPointsForLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.round(3 * Math.pow(level - 1, 1.6));
}
export function affectionLevel(points: number): number {
  let lv = 1;
  while (lv < AFFECTION_MAX_LEVEL && points >= affectionPointsForLevel(lv + 1)) lv++;
  return lv;
}
export function affectionProgress(points: number): {
  level: number; points: number; into: number; need: number;
} {
  const level = affectionLevel(points);
  const base = affectionPointsForLevel(level);
  const next = level >= AFFECTION_MAX_LEVEL ? base : affectionPointsForLevel(level + 1);
  return {
    level,
    points: Math.floor(points),
    into: Math.floor(points - base),
    need: Math.max(0, next - base),
  };
}

export interface OutfitDef {
  id: string;
  name: string;
  desc: string;
  unlock: string;
  category: OutfitCategory;
  needAffection?: number;
  needAchievement?: string;
  // 圖鑑收集事件數門檻。
  needCollected?: number;
  // 金幣購買價；買下後存入 owned_outfits。
  price?: number;
  // 節日限定領取期間（MM-DD，含頭尾）；領取後存入 owned_outfits。
  festivalFrom?: string;
  festivalTo?: string;
}
// 換裝共 165 套（2026-12-12 由 25 套擴充至 99 套，2026-12-13 再
// +33 套參考世界旅遊／巡迴演唱會新事件：各國傳統服飾與各巡迴城市
// 舞台服）：七大分類（日常四季／世界風情／職業角色／舞台音樂／
// 運動武道／奇幻可愛／節慶限定），解鎖方式分散在好感度、金幣購買、
// 成就、圖鑑里程碑與節日限定領取。2026-12-13 依現行經濟（轉蛋與
// 商店價格已翻倍、每日簽到 +50）把既有金幣售價同步 ×2（60~200，
// 已購買的不受影響），好感高門檻因增益減半略降（只降不升，
// 已解鎖的保留），新套裝再分散到世界／巡迴成就與圖鑑里程碑。
export const OUTFITS: OutfitDef[] = [
  { id: "school", name: "學校制服", desc: "米色針織外套＋粉紅蝴蝶結，喜多的招牌造型。", unlock: "一開始就有", category: "daily" },
  { id: "sport", name: "運動服", desc: "紅白運動外套配毛巾，體育課也要閃閃發亮！", unlock: "喜多好感 LV8", category: "sport", needAffection: 8 },
  { id: "winter", name: "冬裝圍巾", desc: "奶油色毛衣、紅圍巾與耳罩，捧著熱可可。", unlock: "喜多好感 LV11", category: "daily", needAffection: 11 },
  { id: "autumn", name: "秋日針織", desc: "芥末黃針織毛衣配格紋裙，手捧熱拿鐵逛街。", unlock: "喜多好感 LV19", category: "daily", needAffection: 19 },
  { id: "yukata", name: "夏日祭典浴衣", desc: "粉紅櫻花浴衣配寬腰帶，拿著小扇子去逛祭典。", unlock: "喜多好感 LV30", category: "world", needAffection: 30 },
  { id: "punk", name: "搖滾龐克裝", desc: "皮外套、鉚釘腰帶與紅格紋裙，抱著紅色電吉他超帥氣。", unlock: "喜多好感 LV46", category: "stage", needAffection: 46 },
  { id: "kimono", name: "和服", desc: "深紅金花和服配寬腰帶，拿著摺扇優雅登場。", unlock: "喜多好感 LV57", category: "world", needAffection: 57 },
  { id: "stage", name: "演唱會舞台裝", desc: "閃亮紅黑舞台裝、耳麥與紅色電吉他，全場最閃亮！", unlock: "喜多好感 LV67", category: "stage", needAffection: 67 },
  { id: "raincoat", name: "雨天雨衣", desc: "黃色連帽雨衣、紅雨靴與透明傘，雨天也元氣滿滿。", unlock: "180 金幣購買", category: "daily", price: 180 },
  { id: "spring", name: "春日洋裝", desc: "粉紅碎花洋裝配白外套，捧著春天的花束。", unlock: "240 金幣購買", category: "daily", price: 240 },
  { id: "pajama", name: "睡衣派對裝", desc: "粉紅星星睡衣與睡帽，抱著星星抱枕開睡衣派對。", unlock: "240 金幣購買", category: "daily", price: 240 },
  { id: "korean", name: "韓系私服", desc: "奶油色寬鬆上衣、百褶裙與小側背包，清新日常風。", unlock: "300 金幣購買", category: "daily", price: 300 },
  { id: "beach", name: "夏日海邊裝", desc: "珊瑚色防曬上衣、短褲與草帽，抱著沙灘球去玩水。", unlock: "360 金幣購買", category: "daily", price: 360 },
  { id: "coat", name: "冬日大衣", desc: "駝色長大衣、紅圍巾與耳罩，提著禮物袋出門。", unlock: "360 金幣購買", category: "daily", price: 360 },
  { id: "french", name: "法式貝雷帽裝", desc: "紅貝雷帽、條紋上衣與紅裙，抱著剛出爐的法國麵包。", unlock: "420 金幣購買", category: "world", price: 420 },
  { id: "maid", name: "女僕咖啡廳打工裝", desc: "深藍長洋裝配白色圍裙，端著草莓蛋糕招呼客人。", unlock: "480 金幣購買", category: "job", price: 480 },
  { id: "qipao", name: "旗袍風洋裝", desc: "紅色金繡旗袍風洋裝配髮髻飾品，優雅又閃亮。", unlock: "600 金幣購買", category: "world", price: 600 },
  { id: "christmas", name: "聖誕裝", desc: "紅色聖誕洋裝與聖誕帽，抱著禮物盒。", unlock: "達成成就「收藏家・10」", category: "festival", needAchievement: "collect10" },
  { id: "starry", name: "STARRY 工作圍裙", desc: "黑 T 恤配紅色工作圍裙，在 STARRY 櫃檯打工的造型。", unlock: "達成成就「陪練夥伴」", category: "job", needAchievement: "guitar10" },
  { id: "hiking", name: "登山戶外裝", desc: "綠色戶外外套、登山靴與大背包，拄著登山杖出發。", unlock: "達成成就「散步達人」", category: "sport", needAchievement: "walk10" },
  { id: "ski", name: "滑雪裝", desc: "粉紅滑雪服、雪鏡與雪板，在雪地裡閃閃發亮。", unlock: "達成成就「日本大冒險」", category: "sport", needAchievement: "japan20" },
  { id: "culture", name: "文化祭舞台裝", desc: "白襯衫、紅緞帶與格紋裙，拿著麥克風在文化祭開唱。", unlock: "圖鑑收集 30 個事件", category: "stage", needCollected: 30 },
  { id: "idol", name: "偶像打歌服", desc: "粉白荷葉邊打歌服、大蝴蝶結與耳麥，偶像喜多登場！", unlock: "圖鑑收集 80 個事件", category: "stage", needCollected: 80 },
  { id: "halloween", name: "萬聖節南瓜裝", desc: "圓滾滾南瓜裝配小巫師帽，提著糖果桶不給糖就搗蛋。", unlock: "節日限定：10/25～10/31 免費領取", category: "festival", festivalFrom: "10-25", festivalTo: "10-31" },
  { id: "birthday", name: "生日派對裝", desc: "珊瑚粉派對洋裝與派對帽，捧著草莓生日蛋糕。", unlock: "節日限定：4/18～4/21 喜多生日週免費領取", category: "festival", festivalFrom: "04-18", festivalTo: "04-21" },
  { id: "denim", name: "丹寧吊帶裙裝", desc: "牛仔吊帶裙配白T恤與帆布包，假日逛街的清爽造型。", unlock: "一開始就有", category: "daily" },
  { id: "hoodie", name: "寬鬆連帽衛衣裝", desc: "粉紅寬鬆連帽衛衣配百褶裙，耳機掛脖子，慵懶又可愛。", unlock: "一開始就有", category: "daily" },
  { id: "gingham", name: "格紋野餐洋裝", desc: "紅白格紋洋裝配草帽，提著野餐籃去草地曬太陽。", unlock: "喜多好感 LV15", category: "daily", needAffection: 15 },
  { id: "sailor", name: "夏日水手服", desc: "白上衣配深藍裙與紅領巾，清爽的夏日制服造型。", unlock: "喜多好感 LV23", category: "daily", needAffection: 23 },
  { id: "trench", name: "卡其風衣裝", desc: "卡其長風衣配格紋圍巾，拿著收好的傘走在微涼街道。", unlock: "270 金幣購買", category: "daily", price: 270 },
  { id: "overalls", name: "工裝吊帶褲裝", desc: "芥末黃吊帶褲配條紋上衣與反戴帽，元氣滿滿。", unlock: "210 金幣購買", category: "daily", price: 210 },
  { id: "floral_long", name: "碎花長裙裝", desc: "薄荷綠碎花長裙配白襯衫與寬簷帽，微風裡最閃亮。", unlock: "喜多好感 LV34", category: "daily", needAffection: 34 },
  { id: "turtleneck", name: "高領毛衣裝", desc: "酒紅高領毛衣配燈芯絨裙，捧著熱飲暖暖的。", unlock: "喜多好感 LV42", category: "daily", needAffection: 42 },
  { id: "shorts_summer", name: "檸檬夏日裝", desc: "檸檬黃T恤配白短褲與涼鞋，拿著冰棒迎接夏天。", unlock: "180 金幣購買", category: "daily", price: 180 },
  { id: "hanbok", name: "韓服", desc: "粉紅短上衣配薄荷綠長裙，髮帶飄飄，優雅的韓國傳統服。", unlock: "喜多好感 LV50", category: "world", needAffection: 50 },
  { id: "thai", name: "泰國傳統服", desc: "金粉色泰式傳統服配茉莉花串，端莊又閃亮。", unlock: "360 金幣購買", category: "world", price: 360 },
  { id: "india", name: "印度紗麗風裝", desc: "孔雀綠金邊紗麗配手鐲，捧著小油燈，異國風情滿滿。", unlock: "450 金幣購買", category: "world", price: 450 },
  { id: "mexico", name: "墨西哥刺繡洋裝", desc: "白底彩色刺繡洋裝配花冠，搖著沙鈴熱情登場。", unlock: "330 金幣購買", category: "world", price: 330 },
  { id: "british", name: "英倫格紋裝", desc: "格紋裙配深藍西裝外套與扁帽，抱著書像倫敦少女。", unlock: "喜多好感 LV27", category: "world", needAffection: 27 },
  { id: "italy", name: "威尼斯嘉年華裝", desc: "紅金嘉年華禮服配面具，彷彿走在威尼斯運河邊。", unlock: "510 金幣購買", category: "world", price: 510 },
  { id: "spain", name: "佛朗明哥舞裝", desc: "紅色圓點荷葉邊長裙配摺扇，舞步熱情又閃亮。", unlock: "480 金幣購買", category: "world", price: 480 },
  { id: "dutch", name: "荷蘭傳統裝", desc: "藍洋裝配白圍裙與蕾絲帽，木鞋踏踏，抱著鬱金香。", unlock: "喜多好感 LV38", category: "world", needAffection: 38 },
  { id: "egypt", name: "埃及風裝", desc: "白金長裙配寬領飾與金頭飾，捧著紙莎草卷軸。", unlock: "540 金幣購買", category: "world", price: 540 },
  { id: "greek", name: "希臘風洋裝", desc: "白金垂墜洋裝配月桂冠，抱著里拉琴像小小女神。", unlock: "510 金幣購買", category: "world", price: 510 },
  { id: "nordic", name: "北歐冬日裝", desc: "紅白雪花圖案毛衣配毛邊外套，提著小燈籠暖暖過冬。", unlock: "390 金幣購買", category: "world", price: 390 },
  { id: "hawaii", name: "夏威夷花襯衫裝", desc: "扶桑花襯衫配花裙與花環，抱著烏克麗麗彈唱。", unlock: "300 金幣購買", category: "world", price: 300 },
  { id: "vietnam", name: "越南奧黛", desc: "粉紅奧黛配白長褲，手拿斗笠，溫柔又優雅。", unlock: "360 金幣購買", category: "world", price: 360 },
  { id: "hanfu", name: "漢服", desc: "粉白交領漢服配寬袖長裙與髮簪，拿著團扇如畫中人。", unlock: "570 金幣購買", category: "world", price: 570 },
  { id: "miko", name: "巫女風裝", desc: "白衣配緋紅袴與髮帶，拿著御幣在神社祈福。", unlock: "圖鑑收集 60 個事件", category: "world", needCollected: 60 },
  { id: "nurse", name: "護士裝", desc: "粉白護士服配護士帽，拿著病歷板溫柔照顧大家。", unlock: "喜多好感 LV30", category: "job", needAffection: 30 },
  { id: "chef", name: "廚師裝", desc: "潔白廚師服配高帽，端著剛出爐的草莓蛋糕。", unlock: "240 金幣購買", category: "job", price: 240 },
  { id: "astronaut", name: "太空人裝", desc: "白粉太空裝抱著頭盔，夢想飛向星星的舞台。", unlock: "圖鑑收集 500 個事件", category: "job", needCollected: 500 },
  { id: "firefighter", name: "消防員裝", desc: "黃黑條紋消防衣配頭盔，拿著水槍帥氣守護大家。", unlock: "330 金幣購買", category: "job", price: 330 },
  { id: "police", name: "警察裝", desc: "深藍警察制服配帽子，敬禮守護街道安全。", unlock: "達成成就「初戰告捷」", category: "job", needAchievement: "battle_win1" },
  { id: "mail", name: "郵差裝", desc: "郵差制服背著滿滿信件的郵包，送來閃亮的信。", unlock: "210 金幣購買", category: "job", price: 210 },
  { id: "painter", name: "畫家裝", desc: "貝雷帽配顏料圍裙，拿著調色盤畫出閃亮世界。", unlock: "270 金幣購買", category: "job", price: 270 },
  { id: "scientist", name: "科學家裝", desc: "白袍配護目鏡，拿著冒泡泡的彩色試管做實驗。", unlock: "達成成就「收藏家・200」", category: "job", needAchievement: "collect200" },
  { id: "librarian", name: "圖書館員裝", desc: "針織背心配長裙與眼鏡，抱著一疊書安靜微笑。", unlock: "喜多好感 LV53", category: "job", needAffection: 53 },
  { id: "gardener", name: "園丁裝", desc: "草帽配工作圍裙，拿著澆水壺照顧向日葵。", unlock: "240 金幣購買", category: "job", price: 240 },
  { id: "baker", name: "麵包師傅裝", desc: "頭巾配圍裙，端著剛烤好的可頌香氣四溢。", unlock: "270 金幣購買", category: "job", price: 270 },
  { id: "pilot", name: "飛行員裝", desc: "深藍飛行員制服配帽子與圍巾，拿著小飛機模型。", unlock: "達成成就「回憶收藏家」", category: "job", needAchievement: "postcard10" },
  { id: "conductor_train", name: "車站站務員裝", desc: "站務員制服配白手套，指差確認列車安全出發。", unlock: "達成成就「台灣走透透」", category: "job", needAchievement: "taiwan20" },
  { id: "idol_star", name: "星空偶像打歌服", desc: "深藍星空打歌服配大蝴蝶結，星星麥克風閃閃發亮。", unlock: "圖鑑收集 120 個事件", category: "stage", needCollected: 120 },
  { id: "classical", name: "古典音樂禮服", desc: "湖水綠長禮服抱著小提琴，優雅的音樂廳造型。", unlock: "達成成就「舞台常客」", category: "stage", needAchievement: "concert20" },
  { id: "jazz", name: "爵士樂手裝", desc: "條紋背心配軟呢帽，抱著薩克斯風即興演奏。", unlock: "420 金幣購買", category: "stage", price: 420 },
  { id: "hiphop", name: "嘻哈街頭裝", desc: "寬鬆連帽外套配反戴帽與球鞋，拿著麥克風饒舌。", unlock: "390 金幣購買", category: "stage", price: 390 },
  { id: "country", name: "鄉村音樂裝", desc: "牛仔帽配格紋襯衫與木吉他，鄉村小路的歌聲。", unlock: "360 金幣購買", category: "stage", price: 360 },
  { id: "enka", name: "演歌歌手裝", desc: "紫金華麗舞台和服風禮服，拿著麥克風深情演唱。", unlock: "圖鑑收集 150 個事件", category: "stage", needCollected: 150 },
  { id: "conductor_music", name: "指揮家裝", desc: "燕尾服配領結，揮舞指揮棒帶領整個樂團。", unlock: "達成成就「嶄露頭角」", category: "stage", needAchievement: "rank_d" },
  { id: "dj", name: "DJ 電音裝", desc: "霓虹外套配大耳機，抱著黑膠唱片刷碟。", unlock: "450 金幣購買", category: "stage", price: 450 },
  { id: "metal", name: "重金屬搖滾裝", desc: "黑紅金屬裝配鉚釘手環，抱著電吉他火力全開。", unlock: "達成成就「對戰常勝軍」", category: "stage", needAchievement: "battle_win10" },
  { id: "acoustic", name: "不插電民謠裝", desc: "波西米亞洋裝配花冠，抱著木吉他輕輕哼唱。", unlock: "喜多好感 LV65", category: "stage", needAffection: 65 },
  { id: "marching", name: "鼓號樂隊裝", desc: "紅金鼓號樂隊制服配高帽，吹著小號行進。", unlock: "達成成就「卡片收藏家」", category: "stage", needAchievement: "live5" },
  { id: "opera", name: "歌劇禮服裝", desc: "酒紅金邊大禮服配小皇冠，拿著樂譜高歌。", unlock: "圖鑑收集 300 個事件", category: "stage", needCollected: 300 },
  { id: "cheerleader", name: "啦啦隊裝", desc: "紅白啦啦隊服拿著彩球，為結束樂團大聲應援。", unlock: "300 金幣購買", category: "sport", price: 300 },
  { id: "ballet", name: "芭蕾舞裝", desc: "粉紅芭蕾裙配舞鞋與髮髻蝴蝶結，優雅旋轉。", unlock: "喜多好感 LV70", category: "sport", needAffection: 70 },
  { id: "judo", name: "柔道服", desc: "潔白柔道服配黑帶，架勢十足又可愛。", unlock: "達成成就「結束樂團全員好友」", category: "sport", needAchievement: "aff_all30" },
  { id: "kendo", name: "劍道服", desc: "劍道服配袴，雙手握竹劍專注對峙。", unlock: "圖鑑收集 40 個事件", category: "sport", needCollected: 40 },
  { id: "kyudo", name: "弓道服", desc: "弓道服配袴與弓道手套，拉開長弓瞄準星星。", unlock: "喜多好感 LV73", category: "sport", needAffection: 73 },
  { id: "tennis", name: "網球裝", desc: "白網球洋裝配遮陽帽，揮拍打出閃亮一球。", unlock: "270 金幣購買", category: "sport", price: 270 },
  { id: "baseball", name: "棒球裝", desc: "棒球制服配帽子與手套，投出閃亮變化球。", unlock: "300 金幣購買", category: "sport", price: 300 },
  { id: "soccer", name: "足球裝", desc: "足球球衣配球鞋，腳邊足球準備射門。", unlock: "300 金幣購買", category: "sport", price: 300 },
  { id: "figure_skating", name: "花式滑冰裝", desc: "冰藍滑冰洋裝配冰鞋，在冰面上優雅滑行。", unlock: "達成成就「連續簽到 7 天」", category: "sport", needAchievement: "signin7" },
  { id: "magical_girl", name: "魔法少女裝", desc: "粉白魔法少女洋裝配星星魔杖，變身閃閃發亮。", unlock: "喜多好感 LV90", category: "fantasy", needAffection: 90 },
  { id: "elf", name: "精靈裝", desc: "綠色精靈洋裝配葉子斗篷，拿著發光的森林法杖。", unlock: "達成成就「夢境旅人」", category: "fantasy", needAchievement: "dream3" },
  { id: "catmaid", name: "貓耳女僕裝", desc: "貓耳配粉紅圍裙長洋裝，端著茶壺喵喵招呼。", unlock: "喜多好感 LV80", category: "fantasy", needAffection: 80 },
  { id: "bear", name: "熊熊連身睡衣", desc: "圓滾滾棕熊連身睡衣，抱著蜂蜜罐打哈欠。", unlock: "330 金幣購買", category: "fantasy", price: 330 },
  { id: "dino", name: "恐龍連身裝", desc: "綠色恐龍連身裝配背鰭尾巴，抱著恐龍蛋寶寶。", unlock: "330 金幣購買", category: "fantasy", price: 330 },
  { id: "penguin", name: "企鵝連身裝", desc: "企鵝連身裝配小翅膀，抱著小魚在冰上搖擺。", unlock: "330 金幣購買", category: "fantasy", price: 330 },
  { id: "steampunk", name: "蒸氣龐克裝", desc: "齒輪禮服配護目鏡高帽，拿著懷錶穿越時空。", unlock: "達成成就「轉蛋達人」", category: "fantasy", needAchievement: "gacha10" },
  { id: "cyberpunk", name: "賽博龐克裝", desc: "霓虹未來外套配發光護目鏡，抱著光效吉他。", unlock: "達成成就「收藏家・100」", category: "fantasy", needAchievement: "collect100" },
  { id: "furisode_newyear", name: "正月振袖裝", desc: "紅金振袖配長袖與羽毛板，新年參拜閃閃發亮。", unlock: "節日限定：1/1～1/7 新年免費領取", category: "festival", festivalFrom: "01-01", festivalTo: "01-07" },
  { id: "valentine_choco", name: "情人節巧克力裝", desc: "巧克力色洋裝配粉紅圍裙，捧著愛心巧克力盒。", unlock: "節日限定：2/10～2/15 情人節免費領取", category: "festival", festivalFrom: "02-10", festivalTo: "02-15" },
  { id: "easter_bunny", name: "復活節兔兔裝", desc: "粉彩洋裝配兔耳，提著彩蛋籃子找彩蛋。", unlock: "節日限定：3/25～4/20 復活節免費領取", category: "festival", festivalFrom: "03-25", festivalTo: "04-20" },
  { id: "dragonboat", name: "端午粽子裝", desc: "綠色節慶裝配粽子髮飾，拿著粽子與小龍舟旗。", unlock: "節日限定：5/25～6/20 端午免費領取", category: "festival", festivalFrom: "05-25", festivalTo: "06-20" },
  { id: "tanabata", name: "七夕星空浴衣", desc: "深藍星空浴衣配寬腰帶，拿著許願短冊仰望銀河。", unlock: "節日限定：7/1～7/7 七夕免費領取", category: "festival", festivalFrom: "07-01", festivalTo: "07-07" },
  { id: "midautumn", name: "中秋月兔裝", desc: "月白漢服風洋裝配兔耳，提著燈籠捧著月餅賞月。", unlock: "節日限定：9/10～10/5 中秋免費領取", category: "festival", festivalFrom: "09-10", festivalTo: "10-05" },
  { id: "thanksgiving", name: "感恩節豐收裝", desc: "秋色豐收洋裝配麥穗髮飾，捧著南瓜派感謝大家。", unlock: "節日限定：11/20～11/30 感恩節免費領取", category: "festival", festivalFrom: "11-20", festivalTo: "11-30" },
  { id: "countdown_gown", name: "跨年閃亮禮服", desc: "金色亮片禮服配派對帽，拿著倒數時鐘迎接新年。", unlock: "節日限定：12/28～1/2 跨年免費領取", category: "festival", festivalFrom: "12-28", festivalTo: "01-02" },
  // 世界巡迴擴充 +33 套（2026-12-13）：世界旅遊各國傳統服飾 15 套、
  // 巡迴演唱會各城市舞台服 12 套、其他 6 套。
  { id: "swiss_alpine", name: "瑞士阿爾卑斯裝", desc: "紅色傳統洋裝配綠圍裙與牛鈴項鍊，拿著小阿爾卑斯號，雪山下的少女。", unlock: "270 金幣購買", category: "world", price: 270 },
  { id: "iceland_knit", name: "冰島極光毛衣裝", desc: "奶油色冰島毛衣配彩色圖騰與圍巾，提著小燈籠等極光。", unlock: "喜多好感 LV36", category: "world", needAffection: 36 },
  { id: "norway_bunad", name: "挪威峽灣民族裝", desc: "深藍刺繡民族服配白圍裙與銀胸針，抱著小花束看峽灣。", unlock: "330 金幣購買", category: "world", price: 330 },
  { id: "prague_folk", name: "布拉格民俗裝", desc: "白襯衫配紅刺繡背心與碎花裙，拿著煙囪捲逛查理大橋。", unlock: "240 金幣購買", category: "world", price: 240 },
  { id: "santorini_dress", name: "聖托里尼藍白洋裝", desc: "藍白洋裝配寬簷帽，捧著藍頂教堂小模型，愛琴海的夏天。", unlock: "喜多好感 LV44", category: "world", needAffection: 44 },
  { id: "barcelona_mosaic", name: "巴塞隆納馬賽克裝", desc: "彩色馬賽克拼貼洋裝，抱著馬賽克蜥蜴娃娃，高第風的閃亮。", unlock: "300 金幣購買", category: "world", price: 300 },
  { id: "canada_maple", name: "加拿大楓葉裝", desc: "紅格紋襯衫洋裝配楓葉髮夾，拿著楓糖漿與鬆餅，露易絲湖畔早餐。", unlock: "喜多好感 LV25", category: "world", needAffection: 25 },
  { id: "peru_andean", name: "祕魯安地斯織紋裝", desc: "彩虹織紋披風裝配織紋帽，抱著羊駝娃娃站在馬丘比丘。", unlock: "達成成就「世界走透透」", category: "world", needAchievement: "world20" },
  { id: "rio_carnival", name: "里約嘉年華裝", desc: "彩色羽毛頭飾配亮片層次裙，搖著沙鈴熱情森巴。", unlock: "390 金幣購買", category: "world", price: 390 },
  { id: "bali_kebaya", name: "峇里島傳統服", desc: "蕾絲上衣配蠟染沙龍裙，髮間雞蛋花，捧著花瓣供品籃。", unlock: "喜多好感 LV52", category: "world", needAffection: 52 },
  { id: "peranakan", name: "娘惹服裝", desc: "刺繡花紋上衣配蠟染裙，提著珠繡小包，新加坡的南洋風情。", unlock: "360 金幣購買", category: "world", price: 360 },
  { id: "cambodia_sampot", name: "柬埔寨吳哥傳統服", desc: "金色絲綢傳統裙配茉莉花串，捧著蓮花看吳哥窟日出。", unlock: "圖鑑收集 250 個事件", category: "world", needCollected: 250 },
  { id: "turkey_kaftan", name: "土耳其熱氣球長袍裝", desc: "金繡長袍配熱氣球圖騰，卡帕多奇亞清晨的天空穿在身上。", unlock: "喜多好感 LV60", category: "world", needAffection: 60 },
  { id: "morocco_kaftan", name: "摩洛哥市集長袍裝", desc: "孔雀綠金繡長袍配腰帶，提著鏤空燈籠逛馬拉喀什市集。", unlock: "420 金幣購買", category: "world", price: 420 },
  { id: "manila_terno", name: "馬尼拉蝴蝶袖禮服", desc: "粉紅蝴蝶袖刺繡禮服配摺扇，菲律賓傳統禮服的優雅。", unlock: "達成成就「環遊世界」", category: "world", needAchievement: "world50" },
  { id: "taipei_arena", name: "臺北小巨蛋舞台裝", desc: "紅白閃亮舞台裝配珍珠奶茶色緞帶，抱著紅色電吉他攻蛋！", unlock: "達成成就「巡迴之路」", category: "stage", needAchievement: "tour20" },
  { id: "taichung_stage", name: "臺中主場舞台裝", desc: "暖橘太陽紋舞台裝，拿著太陽餅與紅色電吉他，臺中主場，氣勢全開！", unlock: "喜多好感 LV16", category: "stage", needAffection: 16 },
  { id: "kaohsiung_stage", name: "高雄港都舞台裝", desc: "海洋藍白水手風舞台裝配船錨胸針，港都的海風與歌聲。", unlock: "270 金幣購買", category: "stage", price: 270 },
  { id: "tokyo_dome", name: "東京巨蛋舞台裝", desc: "黑紅金星星舞台裝配耳麥，抱著紅色電吉他站上東京巨蛋。", unlock: "圖鑑收集 600 個事件", category: "stage", needCollected: 600 },
  { id: "osaka_stage", name: "大阪熱情舞台裝", desc: "橘黃祭典風舞台裝，拿著章魚燒串與紅色電吉他，熱情全開。", unlock: "240 金幣購買", category: "stage", price: 240 },
  { id: "seoul_kpop", name: "首爾韓流打歌服", desc: "粉白短外套配百褶裙與耳麥，比著愛心手勢的韓流舞台。", unlock: "喜多好感 LV48", category: "stage", needAffection: 48 },
  { id: "hongkong_coliseum", name: "香港紅館舞台裝", desc: "紅金華麗舞台裝配耳麥，抱著紅色電吉他，紅館四面台的閃亮。", unlock: "達成成就「世界巡迴」", category: "stage", needAchievement: "tour50" },
  { id: "sydney_opera", name: "雪梨歌劇院禮服", desc: "白帆層次晚禮服配復古麥克風，在歌劇院的白帆下唱搖滾。", unlock: "圖鑑收集 800 個事件", category: "stage", needCollected: 800 },
  { id: "broadway", name: "紐約百老匯裝", desc: "金黑亮片歌舞劇裝配高帽與手杖，百老匯的閃亮舞台。", unlock: "喜多好感 LV78", category: "stage", needAffection: 78 },
  { id: "paris_fashion", name: "巴黎時裝週裝", desc: "黑白千鳥格設計師洋裝配紅貝雷帽，提著小包走秀去。", unlock: "540 金幣購買", category: "stage", price: 540 },
  { id: "hollywood_redcarpet", name: "好萊塢紅毯禮服", desc: "星光紅色晚禮服，捧著金色獎盃走紅毯，閃光燈全開。", unlock: "達成成就「人氣樂團」", category: "stage", needAchievement: "rank_b" },
  { id: "stockholm_aurora", name: "斯德哥爾摩極光舞台裝", desc: "深藍舞台裝配極光漸層裙，抱著紅色電吉他，北歐的夜空在裙襬。", unlock: "達成成就「傳說巡迴」", category: "stage", needAchievement: "tour100" },
  { id: "vienna_waltz", name: "維也納華爾滋禮服", desc: "奶油金色舞會禮服抱著小提琴，金色大廳的華爾滋。", unlock: "圖鑑收集 350 個事件", category: "stage", needCollected: 350 },
  { id: "sapporo_snow", name: "札幌雪祭裝", desc: "冰藍毛邊冬裝配雪人帽，抱著吉他雪雕，雪祭的閃亮。", unlock: "節日限定：2/1～2/11 雪祭免費領取", category: "festival", festivalFrom: "02-01", festivalTo: "02-11" },
  { id: "songkran", name: "曼谷潑水節裝", desc: "彩色花襯衫配花環，拿著水槍與水缽，潑水節快樂！", unlock: "節日限定：4/10～4/16 潑水節免費領取", category: "festival", festivalFrom: "04-10", festivalTo: "04-16" },
  { id: "kiwi_onesie", name: "紐西蘭奇異鳥連身裝", desc: "圓滾滾奇異鳥連身裝配長喙帽，抱著小奇異鳥，皇后鎮的吉祥物。", unlock: "330 金幣購買", category: "fantasy", price: 330 },
  { id: "cablecar_conductor", name: "舊金山叮噹車車掌裝", desc: "復古車掌制服配帽子，搖著叮噹車鈴爬舊金山的陡坡。", unlock: "達成成就「回憶大師」", category: "job", needAchievement: "postcard30" },
  { id: "toronto_hockey", name: "多倫多冰球裝", desc: "紅白冰球球衣配冰鞋，拿著球桿與冰球，楓葉國的熱血。", unlock: "喜多好感 LV64", category: "sport", needAffection: 64 },
  // 冒險擴充 +33 套（2026-12-14）：配合登山/海邊/百貨/夜店/聯合演出
  // 五個新事件分類設計；售價 520~999 金幣，其餘以新成就/好感/圖鑑解鎖。
  { id: "fuji_sunrise", name: "富士山御來光登山裝", desc: "紅白登山外套配鳥居髮飾，拄著登山杖等御來光。", unlock: "達成成就「登山健行」", category: "sport", needAchievement: "mount10" },
  { id: "yushan_summit", name: "玉山主峰攻頂裝", desc: "深綠攻頂外套配主峰石碑吊飾，舉拳歡呼登頂臺灣最高峰。", unlock: "達成成就「群山之巔」", category: "sport", needAchievement: "mount30" },
  { id: "matterhorn_alpine", name: "馬特洪峰阿爾卑斯裝", desc: "紅格紋登山洋裝配白圍裙與牛鈴項鍊，吹著小阿爾卑斯號。", unlock: "650 金幣購買", category: "world", price: 650 },
  { id: "everest_prayerflag", name: "聖母峰經幡裝", desc: "五色經幡圍巾配彩色羽絨外套與毛帽，基地營的祈福裝。", unlock: "880 金幣購買", category: "sport", price: 880 },
  { id: "kilimanjaro_safari", name: "吉力馬札羅草原裝", desc: "卡其探險裝配望遠鏡，草原與雪峰同框的非洲屋脊。", unlock: "580 金幣購買", category: "world", price: 580 },
  { id: "huangshan_pine", name: "黃山迎客松裝", desc: "青綠漢服風登山裝配松紋摺扇，雲海松石的水墨山水。", unlock: "喜多好感 LV55", category: "world", needAffection: 55 },
  { id: "montblanc_glacier", name: "白朗峰冰河裝", desc: "冰藍毛邊羽絨洋裝配纜車吊飾，冰河上的阿爾卑斯公主。", unlock: "760 金幣購買", category: "sport", price: 760 },
  { id: "okinawa_snorkel", name: "沖繩浮潛裝", desc: "珊瑚色防曬泳裝配浮潛面鏡與蛙鞋，古宇利島的透明海。", unlock: "520 金幣購買", category: "sport", price: 520 },
  { id: "kenting_swimring", name: "墾丁泳圈裝", desc: "粉紅防曬上衣抱著粉紅泳圈，白沙灣的夏日少女。", unlock: "喜多好感 LV28", category: "daily", needAffection: 28 },
  { id: "phuket_clownfish", name: "普吉島小丑魚裝", desc: "橘白條紋防曬泳裝配小丑魚髮夾，提著沙灘小桶。", unlock: "560 金幣購買", category: "sport", price: 560 },
  { id: "bali_surf", name: "峇里島衝浪裝", desc: "扶桑花防曬上衣抱著花紋衝浪板，庫塔海灘的浪花女孩。", unlock: "達成成就「海邊游泳」", category: "sport", needAchievement: "beach10" },
  { id: "waikiki_canoe", name: "威基基獨木舟裝", desc: "海洋藍防曬裝配花環，拿著船槳準備出海。", unlock: "620 金幣購買", category: "sport", price: 620 },
  { id: "maldives_lagoon", name: "馬爾地夫潟湖裝", desc: "透明藍漸層洋裝配魟魚髮飾，捧著椰子飲料看潟湖。", unlock: "達成成就「潟湖假期」", category: "daily", needAchievement: "beach25" },
  { id: "rio_beachsoccer", name: "里約沙灘足球裝", desc: "黃綠運動泳裝抱著足球，科帕卡巴納的沙灘足球少女。", unlock: "590 金幣購買", category: "sport", price: 590 },
  { id: "taipei101_shopping", name: "台北101購物裝", desc: "綠色摩天樓紋洋裝配101髮飾，雙手提滿購物袋。", unlock: "680 金幣購買", category: "daily", price: 680 },
  { id: "ginza_window", name: "銀座櫥窗裝", desc: "黑白優雅洋裝配珍珠髮飾，提著小包逛銀座櫥窗。", unlock: "喜多好感 LV62", category: "daily", needAffection: 62 },
  { id: "myeongdong_beauty", name: "明洞美妝裝", desc: "粉紅美妝店圍裙洋裝，拿著唇膏與化妝刷招呼客人。", unlock: "540 金幣購買", category: "job", price: 540 },
  { id: "harbourcity_cruise", name: "海港城郵輪裝", desc: "海軍風洋裝配郵輪髮飾，提著購物袋看維多利亞港。", unlock: "720 金幣購買", category: "daily", price: 720 },
  { id: "lafayette_dome", name: "巴黎老佛爺穹頂裝", desc: "彩色玻璃穹頂紋禮服，拿著香水瓶的老佛爺百貨公主。", unlock: "達成成就「購物女王」", category: "world", needAchievement: "mall25" },
  { id: "fifthave_flagship", name: "第五大道旗艦裝", desc: "金黑旗艦禮服配小皇冠，提著名牌購物袋走第五大道。", unlock: "999 金幣購買", category: "daily", price: 999 },
  { id: "shimokitazawa_livehouse", name: "下北澤Live House裝", desc: "黑紅鉚釘搖滾裝抱著紅色星形電吉他，地下Live House的主唱。", unlock: "達成成就「夜店駐唱」", category: "stage", needAchievement: "club10" },
  { id: "shinsaibashi_neon", name: "心齋橋霓虹駐唱裝", desc: "霓虹粉舞台洋裝配耳機項鍊，拿著麥克風在心齋橋開唱。", unlock: "660 金幣購買", category: "stage", price: 660 },
  { id: "hongdae_graffiti", name: "弘大塗鴉俱樂部裝", desc: "塗鴉外套配螢光棒，弘大夜晚最亮的駐唱少女。", unlock: "600 金幣購買", category: "stage", price: 600 },
  { id: "xinyi_101night", name: "信義區101夜景駐唱裝", desc: "深藍星空禮服配101髮飾，在信義區夜景下深情開唱。", unlock: "喜多好感 LV70", category: "stage", needAffection: 70 },
  { id: "khaosan_stringlights", name: "考山路燈串駐唱裝", desc: "彩色燈串洋裝搖著沙鈴，曼谷考山路的熱鬧夜晚。", unlock: "570 金幣購買", category: "stage", price: 570 },
  { id: "brooklyn_underground", name: "布魯克林地下俱樂部裝", desc: "黑銀地下搖滾裝配霓虹耳機，抱著紅色電吉他。", unlock: "達成成就「夜店傳奇」", category: "stage", needAchievement: "club25" },
  { id: "stardust_legend", name: "星塵列車傳奇舞台裝", desc: "星塵銀黑長外套舞台裝，抱著紅色電吉他與傳奇同台。", unlock: "達成成就「傳奇共演」", category: "stage", needAchievement: "joint30" },
  { id: "neon_citypop", name: "霓虹海岸線City Pop裝", desc: "夕陽漸層洋裝配薩克斯風吊飾，拿著麥克風唱City Pop。", unlock: "820 金幣購買", category: "stage", price: 820 },
  { id: "blues_bigband", name: "午夜藍調大樂團裝", desc: "深藍燕尾服風舞台裝，吹著金色小號的藍調之夜。", unlock: "780 金幣購買", category: "stage", price: 780 },
  { id: "symphony_rock", name: "交響搖滾金色大廳裝", desc: "金色交響禮服拉著小提琴，交響樂團與搖滾的共演。", unlock: "圖鑑收集 1200 個事件", category: "stage", needCollected: 1200 },
  { id: "aurora_choir", name: "極光合唱團裝", desc: "極光漸層長裙配星星髮飾，捧著歌譜在極光下合唱。", unlock: "喜多好感 LV85", category: "stage", needAffection: 85 },
  { id: "idol_starlight", name: "星光少女組打歌裝", desc: "星光粉白打歌服配耳麥，比著愛心手勢的女團舞台。", unlock: "達成成就「聯合演出」", category: "stage", needAchievement: "joint10" },
  { id: "taitung_choir", name: "台東山海合唱裝", desc: "海洋藍白合唱洋裝配小米穗髮飾，提著編織籃唱山海之歌。", unlock: "640 金幣購買", category: "world", price: 640 },
];

export interface RecipeDef {
  id: string;
  name: string;
  ingredients: string;
  effects: [number, number, number]; // energy, mood, hunger
  line: string;
}
export const RECIPES: RecipeDef[] = [
  { id: "omurice", name: "閃亮蛋包飯", ingredients: "雞蛋＋番茄醬＋白飯", effects: [6, 14, 30], line: "蛋包飯上畫了星星！{name}，這是喜多特製閃亮蛋包飯，好吃到想唱歌！" },
  { id: "ramen", name: "練團後拉麵", ingredients: "拉麵＋溏心蛋＋蔥花", effects: [8, 10, 34], line: "練團後就是要吃拉麵！熱呼呼的湯，疲勞全部融化了，謝謝{name}！" },
  { id: "strawberry", name: "草莓聖代", ingredients: "草莓＋冰淇淋＋鮮奶油", effects: [2, 18, 16], line: "草莓聖代好夢幻！酸酸甜甜的，喜多氣場直接全開啦！" },
  { id: "bento", name: "應援便當", ingredients: "白飯＋玉子燒＋小香腸", effects: [10, 12, 28], line: "便當裡的小香腸是章魚造型耶！{name}的應援，我收到了！" },
  { id: "soup", name: "暖心味噌湯", ingredients: "味噌＋豆腐＋海帶芽", effects: [12, 8, 18], line: "味噌湯暖暖的，從肚子暖到心裡……{name}，你真的好溫柔喔。" },
  { id: "pancake", name: "星星鬆餅", ingredients: "鬆餅粉＋蜂蜜＋奶油", effects: [4, 16, 22], line: "星星形狀的鬆餅！淋上蜂蜜閃閃發亮，捨不得吃……啊，還是吃掉好了！" },
];

export interface AchievementDef {
  id: string;
  name: string;
  desc: string;
}
export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "gacha1", name: "第一次轉蛋", desc: "轉一次轉蛋" },
  { id: "gacha10", name: "轉蛋達人", desc: "累計轉蛋 10 次" },
  { id: "collect10", name: "收藏家・10", desc: "圖鑑收集 10 個事件" },
  { id: "collect50", name: "收藏家・50", desc: "圖鑑收集 50 個事件" },
  { id: "collect100", name: "收藏家・100", desc: "圖鑑收集 100 個事件" },
  { id: "collect200", name: "收藏家・200", desc: "圖鑑收集 200 個事件" },
  { id: "taiwan20", name: "台灣走透透", desc: "收集 20 個台灣旅遊事件" },
  { id: "japan20", name: "日本大冒險", desc: "收集 20 個日本旅遊事件" },
  { id: "onsen5", name: "溫泉愛好者", desc: "收集 5 個溫泉事件" },
  { id: "onsen_all", name: "溫泉制霸", desc: "收集全部溫泉事件" },
  { id: "concert1", name: "四人演唱會", desc: "抽中特別事件：四人演唱會" },
  { id: "guitar10", name: "陪練夥伴", desc: "陪練 10 次" },
  { id: "walk10", name: "散步達人", desc: "散步 10 次" },
  { id: "feed10", name: "專屬主廚", desc: "餵食／料理 10 次" },
  { id: "visit10", name: "團員好友", desc: "團員來訪 10 次" },
  { id: "aff_kita50", name: "喜多的摯友", desc: "喜多好感達到 LV30" },
  { id: "aff_all30", name: "結束樂團全員好友", desc: "四人好感都達到 LV20" },
  { id: "signin7", name: "連續簽到 7 天", desc: "連續 7 天進房間" },
  { id: "postcard10", name: "回憶收藏家", desc: "收集 10 段旅遊回憶" },
  { id: "live5", name: "卡片收藏家", desc: "收集 5 張不同卡片" },
  { id: "dream3", name: "夢境旅人", desc: "做 3 次夢" },
  { id: "cook5", name: "料理小達人", desc: "親手做料理 5 次" },
  { id: "battle_win1", name: "初戰告捷", desc: "在樂團對戰中贏得第 1 場勝利" },
  { id: "battle_win10", name: "對戰常勝軍", desc: "樂團對戰累計勝利 10 場" },
  { id: "battle_win50", name: "舞台霸主", desc: "樂團對戰累計勝利 50 場" },
  { id: "rank_d", name: "嶄露頭角", desc: "樂團等級達到 D-" },
  { id: "rank_b", name: "人氣樂團", desc: "樂團等級達到 B-" },
  { id: "rank_s", name: "傳說的舞台", desc: "樂團等級達到 S-" },
  // 1000-event expansion thresholds (2026-12-12).
  { id: "collect500", name: "收藏家・500", desc: "圖鑑收集 500 個事件" },
  { id: "collect1000", name: "圖鑑全制霸", desc: "圖鑑收集 1000 個事件" },
  { id: "taiwan100", name: "台灣制霸之路", desc: "收集 100 個台灣旅遊事件" },
  { id: "japan100", name: "日本制霸之路", desc: "收集 100 個日本旅遊事件" },
  { id: "onsen30", name: "溫泉達人", desc: "收集 30 個溫泉事件" },
  { id: "concert20", name: "舞台常客", desc: "收集 20 個演唱會事件" },
  { id: "battle_collect20", name: "對戰紀錄員", desc: "收集 20 個對戰事件" },
  // Taichung coastal walk (2026-12-12).
  { id: "coast30", name: "散步家", desc: "收集 30 個散步事件" },
  // World travel + world tour expansion (2026-12-13).
  { id: "world20", name: "世界走透透", desc: "收集 20 個世界旅遊事件" },
  { id: "world50", name: "環遊世界", desc: "收集 50 個世界旅遊事件" },
  { id: "world100", name: "世界制霸之路", desc: "收集 100 個世界旅遊事件" },
  { id: "tour20", name: "巡迴之路", desc: "收集 20 個巡迴演唱會事件" },
  { id: "tour50", name: "世界巡迴", desc: "收集 50 個巡迴演唱會事件" },
  { id: "tour100", name: "傳說巡迴", desc: "收集 100 個巡迴演唱會事件" },
  { id: "collect1300", name: "收藏家・1300", desc: "圖鑑收集 1300 個事件" },
  { id: "postcard30", name: "回憶大師", desc: "收集 30 段旅遊回憶" },
  // World festivals + special activities expansion (2026-12-13).
  { id: "fest10", name: "節慶巡禮", desc: "收集 10 個各國節日事件" },
  { id: "fest25", name: "世界節日通", desc: "收集 25 個各國節日事件" },
  { id: "fest54", name: "節日全制霸", desc: "收集全部 56 個各國節日事件" },
  { id: "act10", name: "活動玩家", desc: "收集 10 個特殊活動事件" },
  { id: "act25", name: "特殊活動達人", desc: "收集 25 個特殊活動事件" },
  { id: "act54", name: "活動全制霸", desc: "收集全部 54 個特殊活動事件" },
  { id: "collect1500", name: "收藏家・1500", desc: "圖鑑收集 1500 個事件" },
  // Adventure expansion (2026-12-14): 登山/海邊/百貨/夜店/聯合.
  { id: "mount10", name: "登山新手", desc: "收集 10 個登山健行事件" },
  { id: "mount30", name: "世界名山制霸之路", desc: "收集 30 個登山健行事件" },
  { id: "beach10", name: "海邊玩家", desc: "收集 10 個海邊游泳事件" },
  { id: "beach25", name: "世界海灘巡禮", desc: "收集 25 個海邊游泳事件" },
  { id: "mall10", name: "購物達人", desc: "收集 10 個百貨購物事件" },
  { id: "mall25", name: "世界百貨巡禮", desc: "收集 25 個百貨購物事件" },
  { id: "club10", name: "駐唱歌手", desc: "收集 10 個夜店駐唱事件" },
  { id: "club25", name: "夜店駐唱女王", desc: "收集 25 個夜店駐唱事件" },
  { id: "joint10", name: "聯合演出初體驗", desc: "收集 10 個聯合演出事件" },
  { id: "joint30", name: "傳奇同台之路", desc: "收集 30 個聯合演出事件" },
  { id: "collect1700", name: "收藏家・1700", desc: "圖鑑收集 1700 個事件" },
  // Taiwan Baiyue expansion (2026-12-14): 27 peaks x 4 variants.
  { id: "baiyue10", name: "百岳新手", desc: "收集 10 個台灣百岳事件" },
  { id: "baiyue25", name: "百岳登山家", desc: "收集 25 個台灣百岳事件" },
  { id: "baiyue50", name: "百岳達人", desc: "收集 50 個台灣百岳事件" },
  { id: "collect1800", name: "收藏家・1800", desc: "圖鑑收集 1800 個事件" },
  // Weekly batch 2026-12-23: 手作工坊/寵物照顧/傳統工藝/科學實驗各20.
  { id: "craft10", name: "手作新手", desc: "收集 10 個手作工坊事件" },
  { id: "craft20", name: "手作工坊制霸", desc: "收集全部 23 個手作工坊事件" },
  { id: "pet10", name: "寵物照顧員", desc: "收集 10 個寵物照顧事件" },
  { id: "pet20", name: "毛孩守護者", desc: "收集全部 23 個寵物照顧事件" },
  { id: "trad10", name: "傳統工藝學徒", desc: "收集 10 個傳統工藝事件" },
  { id: "trad20", name: "職人之路", desc: "收集全部 23 個傳統工藝事件" },
  { id: "sci10", name: "小小科學家", desc: "收集 10 個科學實驗事件" },
  { id: "sci20", name: "實驗室制霸", desc: "收集全部 23 個科學實驗事件" },
  { id: "collect1900", name: "收藏家・1900", desc: "圖鑑收集 1900 個事件" },
  // Weekly batch 2026-12-30: 園藝與花草11/桌遊與益智10/天文與宇宙10/農場與田園10.
  { id: "garden5", name: "園藝新手", desc: "收集 5 個園藝與花草事件" },
  { id: "garden11", name: "花草守護者", desc: "收集全部 11 個園藝與花草事件" },
  { id: "board5", name: "桌遊玩家", desc: "收集 5 個桌遊與益智事件" },
  { id: "board10", name: "益智大師", desc: "收集全部 10 個桌遊與益智事件" },
  { id: "astro5", name: "觀星者", desc: "收集 5 個天文與宇宙事件" },
  { id: "astro10", name: "宇宙漫遊者", desc: "收集全部 10 個天文與宇宙事件" },
  { id: "farm5", name: "田園幫手", desc: "收集 5 個農場與田園事件" },
  { id: "farm10", name: "農場主人", desc: "收集全部 10 個農場與田園事件" },
  { id: "collect1950", name: "收藏家・1950", desc: "圖鑑收集 1950 個事件" },
  // 鑽石抽卡收藏 (2026-12-13): the 直播 tab became the 卡片
  // collection; live5 above was repurposed in place.
  { id: "card_draw1", name: "第一次抽卡", desc: "用鑽石抽一次卡" },
  { id: "card_collect10", name: "卡片收藏家・10", desc: "收集 10 張不同卡片" },
  { id: "card_collect30", name: "卡片收藏家・30", desc: "收集 30 張不同卡片" },
  { id: "card_ssr", name: "SSR入手", desc: "抽到一張 SSR 卡片" },
  { id: "card_ur", name: "UR入手", desc: "抽到一張 UR 卡片" },
  { id: "card_lr", name: "傳說入手", desc: "抽到一張 LR 卡片" },
  { id: "card_all105", name: "全卡制霸", desc: "集齊全部 440 張卡片" },
];

export interface TaskDef {
  id: string;
  label: string;
  kind: string;
  target: number;
}
// Daily task coin reward (2026-12-13): each task pays a random
// 10~99 coins (was a flat +3/+2), rolled per day + task in
// todaysTasks (server/src/actions.ts) so the amount shown in the
// UI is exactly what claiming pays.
// 2027-01-02 每日任務增加到隨機 10 個（原本 3 個），一次只
// 出現 3 個，完成並領取後才補下一個進來。任務池同步擴充
// （休息／老虎機／刮刮樂／商店購物／練團室／消消樂），每天
// 從池中隨機排 10 個成佇列，種類天天不同。池中不放一天只能
// 做一次的玩法（如塔羅），免得先做了、任務後出現卻整天卡住。
export const TASK_POOL: TaskDef[] = [
  { id: "t_feed", label: "餵食或料理 1 次", kind: "feed", target: 1 },
  { id: "t_gacha", label: "轉蛋 1 次", kind: "gacha", target: 1 },
  { id: "t_visit", label: "邀請團員來訪 1 次", kind: "visit", target: 1 },
  { id: "t_chat", label: "和喜多聊天 2 次", kind: "chat", target: 2 },
  { id: "t_guitar", label: "陪練 1 次", kind: "guitar", target: 1 },
  { id: "t_walk", label: "散步 1 次", kind: "walk", target: 1 },
  { id: "t_event", label: "完成 1 個隨機事件", kind: "event", target: 1 },
  { id: "t_group", label: "在團員群組聊天回覆 1 次", kind: "group", target: 1 },
  { id: "t_card", label: "抽卡 1 次", kind: "card", target: 1 },
  { id: "t_battle", label: "樂團對戰 1 次", kind: "battle", target: 1 },
  { id: "t_rest", label: "讓喜多休息 1 次", kind: "rest", target: 1 },
  { id: "t_slot", label: "老虎機轉 1 次", kind: "slot", target: 1 },
  { id: "t_scratch", label: "刮刮樂刮完 1 張", kind: "scratch", target: 1 },
  { id: "t_shop", label: "在商店買 1 件道具", kind: "shop", target: 1 },
  { id: "t_rhythm", label: "練團室演奏完 1 首歌", kind: "rhythm", target: 1 },
  { id: "t_match3", label: "消消樂打完 1 場", kind: "match3", target: 1 },
];

// Group chat scripts (200 topics since 2026-12-16) live in
// ./groupChats.ts.

export interface FestivalDef {
  id: string;
  name: string;
  from: string; // MM-DD
  to: string;
  deco: string;
  title: string;
  dialogue: string;
  choices: [{ label: string; reply: string; effects: [number, number, number] },
            { label: string; reply: string; effects: [number, number, number] }];
}
export const FESTIVALS: FestivalDef[] = [
  { id: "newyear", name: "新年", from: "01-01", to: "01-03", deco: "#e8a33d",
    title: "節日限定：新年快樂！",
    dialogue: "{name}，新年快樂！新的一年，結束樂團也要閃閃發亮！我們一起許願吧！",
    choices: [
      { label: "許願樂團大紅", reply: "願望寫好了！今年一定要讓更多人聽見我們的歌！", effects: [4, 16, 0] },
      { label: "一起吃年糕湯", reply: "年糕湯熱呼呼的，新年的味道！{name}，今年也請多多指教喔！", effects: [6, 12, 14] }] },
  { id: "valentine", name: "情人節", from: "02-14", to: "02-14", deco: "#ec4899",
    title: "節日限定：情人節巧克力",
    dialogue: "{name}，今天是情人節喔！我做了巧克力……是感謝的巧克力，謝謝你一直陪著我！",
    choices: [
      { label: "開心收下", reply: "嘿嘿，{name}喜歡就好！裡面有星星形狀的喔，閃閃發亮！", effects: [2, 18, 10] },
      { label: "回送小禮物", reply: "哇，{name}也有準備！好開心，今天是閃亮的情人節！", effects: [2, 20, 6] }] },
  { id: "kita_birthday", name: "喜多生日", from: "04-21", to: "04-21", deco: "#e5484d",
    title: "節日限定：喜多郁代生日！",
    dialogue: "{name}，今天是我的生日喔！團員們準備了驚喜，你也要陪我一起慶祝，對吧？",
    choices: [
      { label: "唱生日快樂歌", reply: "謝謝{name}！這是我聽過最閃亮的生日快樂歌！", effects: [2, 22, 4] },
      { label: "送上生日蛋糕", reply: "草莓蛋糕！{name}最懂我了！新的一歲也要閃閃發亮！", effects: [4, 20, 14] }] },
  { id: "summer_festival", name: "夏日祭典", from: "08-01", to: "08-31", deco: "#2e7d8c",
    title: "節日限定：夏日祭典",
    dialogue: "夏日祭典開始了！浴衣、炒麵、蘋果糖，晚上還有煙火！{name}，我們一起去逛吧！",
    choices: [
      { label: "一起看煙火", reply: "煙火在夜空綻放，像星星一樣！和{name}一起看，特別閃亮！", effects: [-2, 20, -2] },
      { label: "逛攤位吃炒麵", reply: "炒麵加蘋果糖，祭典的味道！小孤獨還撈到了金魚呢！", effects: [-2, 16, 16] }] },
  { id: "halloween", name: "萬聖節", from: "10-31", to: "10-31", deco: "#7c6bb0",
    title: "節日限定：萬聖節派對",
    dialogue: "不給糖就搗蛋！{name}，我扮的是閃亮小魔女喔，帽子上有星星！",
    choices: [
      { label: "給她糖果", reply: "哇，好多糖果！小魔女喜多心滿意足，閃閃發亮！", effects: [2, 16, 10] },
      { label: "一起扮裝拍照", reply: "合照拍好了！今年的萬聖節，我們是最閃亮的組合！", effects: [0, 18, 2] }] },
  { id: "christmas", name: "聖誕節", from: "12-24", to: "12-25", deco: "#22a06b",
    title: "節日限定：聖誕快樂！",
    dialogue: "聖誕快樂，{name}！聖誕樹的燈飾閃閃發亮，我們來交換禮物吧！",
    choices: [
      { label: "交換禮物", reply: "我收到的是星星吊飾！{name}，謝謝你，我會一直帶著的！", effects: [2, 20, 4] },
      { label: "一起吃聖誕蛋糕", reply: "草莓聖誕蛋糕！和{name}一起過的聖誕節，最閃亮了！", effects: [4, 18, 14] }] },
];

export function festivalOn(monthDay: string): FestivalDef | null {
  return FESTIVALS.find((f) => monthDay >= f.from && monthDay <= f.to) ?? null;
}

export const DREAMS = [
  { id: "dream_stage", title: "夢境：武道館舞台", image: "concert",
    text: "夢裡，結束樂團站上了武道館的舞台。燈光亮起的瞬間，四個人相視而笑——「我們做到了！」台下{name}的應援聲，聽得一清二楚。" },
  { id: "dream_sea", title: "夢境：星空下的海邊", image: "tw_pingtung",
    text: "夢裡大家在星空下的海邊彈吉他，海浪聲是天然的節拍器。小孤獨輕輕哼著新歌，虹夏打著拍子，涼睡著了。" },
  { id: "dream_cake", title: "夢境：草莓蛋糕山", image: "snack",
    text: "夢裡有一座草莓蛋糕山！喜多爬到山頂插上小旗子：「這裡是喜多氣場的最高點！」醒來時肚子咕嚕叫。" },
  { id: "dream_train", title: "夢境：環島小火車", image: "tw_chiayi",
    text: "夢裡四個人搭著小火車環島，每一站都下車吃點心、拍合照。車窗外的風景閃閃發亮，像一首還沒寫完的歌。" },
  { id: "dream_onsen", title: "夢境：雲端溫泉", image: "jp_onsen_hakone",
    text: "夢裡的溫泉在雲端上，泡著足湯看星星。虹夏說：「巡演結束後，我們真的去泡溫泉吧。」大家一起點頭。" },
];

export const AFFECTION_CHAT_LINES = [
  "{name}，有你在身邊，我覺得自己比星星還閃亮喔。這句話只對你說！",
  "偷偷告訴你，我把{name}的名字寫進新歌的歌詞裡了……嘿嘿，秘密喔。",
  "每次進房間看到{name}，我的心情就會自動變成晴天呢。",
];

// ---- Band rank + battle (2026-12-12; curve redone 2026-12-18) -------
// Rank ladder E- … SSS+. A rank is reached only when BOTH the hidden
// battle experience and the visible reputation (聲望） meet the
// thresholds. (A fans threshold was added and then removed again
// on 2026-12-13 at the user's request — fans are display + battle
// growth only, never a rank gate.)
//
// 2026-12-18 curve redo (user's design targets): at a 55% win rate
// against same-rank rivals, using all 72 battle charges a day
// (one per 20 minutes), the expected time from E- is S- in 30 days,
// SS- in 90, SSS- in 365, SSS in 730 and SSS+ in 1,825. The old
// curve could not get there at all: win rewards grew ×1.55/×1.5 per
// rank while the loss deduction (a % of the current rank's
// threshold, doubled) grew with thresholds at ~×2 per rank, so
// past A- the expected experience change at 55% went negative and
// SSS+ sat at ~321B experience.
//
// The new curve is derived backwards from the targets:
//  - Win rewards keep their shape (×1.55 exp / ×1.5 rep per rival
//    rank, random 0.8~1.4, +30% per rank the rival sits above us)
//    with bigger bases: exp 100 × 1.55^rivalRank, rep
//    48 × 1.5^rivalRank (means 110 / 52.8 at E-, since the random
//    factor averages 1.1).
//  - A loss deducts both exp and rep at 60~100% (mean 80%) of the
//    same-rank win reward's mean — no longer a % of the threshold,
//    so the deduction can never outgrow the reward. At 55% the
//    expected net per battle is therefore
//    (0.55 - 0.45 × 0.8) = 0.19 of the win mean at every rank:
//    exp +20.9 × 1.55^rank, rep +10.032 × 1.5^rank, always
//    positive (break-even win rate 0.8/1.8 ≈ 44.4%). Coins are
//    still never deducted; fans/coins/diamonds are unchanged.
//  - Each rank segment is allotted a number of days at that net
//    rate (RANK_SEGMENT_DAYS below: the E-…A+ climb shares 30 days
//    growing ×1.35 per rank, S-…S+ share the next 60 growing ×1.6,
//    SS-…SS+ share the next 275 growing ×1.6, then SSS-→SSS takes
//    365 and SSS→SSS+ 1,095), and the thresholds are the cumulative
//    expected gains: threshold[i+1] = threshold[i] +
//    72 × days[i] × net[i]. Experience and reputation use the same
//    day allotment, so the two bars climb in lockstep and neither
//    lags the other. Resulting thresholds: S- exp 10,472,716 /
//    rep 3,276,327; SS- 131,142,943 / 36,965,157; SSS-
//    2,190,713,467 / 558,089,246; SSS 7,644,991,954 /
//    1,873,100,061; SSS+ 33,007,386,919 / 7,790,648,728.
//    Verified by expectation (exact by construction) and by Monte
//    Carlo (300 runs, independent battles, opponent = current
//    rank, rank can drop): mean days to S-/SS-/SSS-/SSS/SSS+
//    31.4 / 91.9 / 367.3 / 732.5 / 1,829.4 — within ~5% of target.
// Existing saves keep their rank: migration 0033 snapshots the
// rank held under the old thresholds into pet_state.rank_floor
// (taking the max with the earlier grandfathered floor), so the
// curve change never demotes anyone; balances that already meet a
// higher new threshold simply promote. Ranks above the floor can
// still be lost to loss deductions, as before.
export interface RankDef {
  label: string;
  exp: number; // battle experience required
  rep: number; // reputation （聲望） required
}
// Battle win reward bases (2026-12-18): a win pays
// round(BASE × GROWTH^rivalRank × random(0.8~1.4) × upset), where
// upset is +30% per rank the rival sits above ours. The random
// factor's mean is BATTLE_WIN_RANDOM_MEAN, so the mean same-rank
// win reward is BASE × 1.1 × GROWTH^rank; a loss deducts
// random(0.6~1.0) of that mean at our own rank (mean 80%).
export const BATTLE_WIN_EXP_BASE = 100;
export const BATTLE_WIN_EXP_GROWTH = 1.55;
export const BATTLE_WIN_REP_BASE = 48;
export const BATTLE_WIN_REP_GROWTH = 1.5;
export const BATTLE_WIN_RANDOM_MEAN = 1.1;
// Fans （粉絲數） are not a rank threshold (the user briefly added
// one on 2026-12-13, then removed it the same day): they are a
// display stat that grows by winning battles, in proportion to
// the rival's rank (5 × 1.33^rivalRank, random 0.8~1.4, +30% per
// rank the rival sits above ours; see battle in actions.ts), and
// never decrease. Migration 0025 credited existing saves a fans
// count matching the rank they already held; that credit stays.
const RANK_LABELS = [
  "E-", "E", "E+", "D-", "D", "D+", "C-", "C", "C+", "B-", "B", "B+",
  "A-", "A", "A+", "S-", "S", "S+", "SS-", "SS", "SS+", "SSS-", "SSS",
  "SSS+",
];
// Days allotted to climb from rank i to rank i+1 at a 55% win rate
// against same-rank rivals using all 72 charges a day (see the
// derivation above). Blocks: E-→S- 30 days, S-→SS- 60, SS-→SSS-
// 275, SSS-→SSS 365, SSS→SSS+ 1,095.
function segmentDaysBlock(count: number, totalDays: number, growth: number): number[] {
  const weights = Array.from({ length: count }, (_, i) => Math.pow(growth, i));
  const sum = weights.reduce((a, b) => a + b, 0);
  return weights.map((w) => (totalDays * w) / sum);
}
export const RANK_SEGMENT_DAYS: number[] = [
  ...segmentDaysBlock(15, 30, 1.35), // E- … A+ → S- (30 days)
  ...segmentDaysBlock(3, 60, 1.6), // S- … S+ → SS- (90 days)
  ...segmentDaysBlock(3, 275, 1.6), // SS- … SS+ → SSS- (365 days)
  365, // SSS- → SSS (730 days)
  1095, // SSS → SSS+ (1,825 days)
];
// Expected net gain per battle at 55% vs a same-rank rival:
// 0.55 × winMean - 0.45 × (0.8 × winMean) = 0.19 × winMean.
const RANK_NET_COEFF = 0.55 - 0.45 * 0.8;
export const RANKS: RankDef[] = (() => {
  const ranks: RankDef[] = [{ label: RANK_LABELS[0]!, exp: 0, rep: 0 }];
  let exp = 0;
  let rep = 0;
  for (let i = 0; i < RANK_SEGMENT_DAYS.length; i++) {
    const days = RANK_SEGMENT_DAYS[i]!;
    exp += 72 * days * RANK_NET_COEFF * BATTLE_WIN_EXP_BASE
      * BATTLE_WIN_RANDOM_MEAN * Math.pow(BATTLE_WIN_EXP_GROWTH, i);
    rep += 72 * days * RANK_NET_COEFF * BATTLE_WIN_REP_BASE
      * BATTLE_WIN_RANDOM_MEAN * Math.pow(BATTLE_WIN_REP_GROWTH, i);
    ranks.push({ label: RANK_LABELS[i + 1]!, exp: Math.round(exp), rep: Math.round(rep) });
  }
  return ranks;
})();

// Rank from thresholds, floored at the grandfathered rank
// (pet_state.rank_floor, migrations 0019/0020/0033) so a threshold
// change never demotes an existing band.
export function rankIndexOf(
  battleExp: number,
  reputation: number,
  rankFloor = 0,
): number {
  let idx = 0;
  for (let i = 0; i < RANKS.length; i++) {
    const r = RANKS[i]!;
    if (battleExp >= r.exp && reputation >= r.rep) idx = i;
  }
  return Math.max(idx, Math.min(RANKS.length - 1, Math.max(0, rankFloor)));
}

// Rival bands for the concert battle (50 bands since 2026-12-13,
// expanded from 24 at the user's request). Names/genres/emblems are
// invented for the room — genres nod to real-world styles, but no
// real band's name or logo is copied. Each band carries an emblem
// shape id + two colours + a motto: the client draws the emblem as
// SVG and shows the band's five members （主唱/吉他手/貝斯手/鼓手/
// 支持者） as pale grey-white silhouette poses wearing that emblem during the
// position duels. Stats are generated from the rival's rank at
// battle time; per-position strengths are seeded from the band name
// (see the duel assessment in actions.ts), so e.g. one band may
// field a fearsome drummer but a shaky vocalist.
export interface RivalBand {
  name: string;
  genre: string;
  emblem: string; // SVG shape id, drawn client-side (battleUi.tsx)
  color: string; // primary band colour (aura / emblem)
  color2: string; // secondary colour (gradient partner)
  motto: string; // one-line band slogan shown on the VS screen
}
export const RIVAL_BANDS: RivalBand[] = [
  { name: "星屑節拍", genre: "流行搖滾", emblem: "star", color: "#f5b942", color2: "#7a4fd0", motto: "把星星敲成節拍！" },
  { name: "午夜汽水", genre: "City Pop", emblem: "soda", color: "#38b6d3", color2: "#274b8f", motto: "午夜的氣泡不會睡" },
  { name: "霓虹貓耳", genre: "電子流行", emblem: "cat", color: "#ff5fa2", color2: "#5b2ee5", motto: "喵嗚——電波全開！" },
  { name: "放學後天文社", genre: "青春搖滾", emblem: "comet", color: "#5b8def", color2: "#2b2a6b", motto: "放學後，往銀河出發" },
  { name: "藍色電車", genre: "獨立搖滾", emblem: "train", color: "#3f7fbf", color2: "#1d3557", motto: "下一站，未知" },
  { name: "草莓電波", genre: "偶像流行", emblem: "heart", color: "#ff6b8a", color2: "#c22e5c", motto: "草莓味的應援電波" },
  { name: "黑膠唱片行", genre: "爵士融合", emblem: "vinyl", color: "#c98a4b", color2: "#3b2a20", motto: "轉速 33⅓，心跳加速" },
  { name: "暴走便當盒", genre: "龐克", emblem: "bolt", color: "#f2d13d", color2: "#22252b", motto: "午休時間暴走中！" },
  { name: "月台的貓", genre: "民謠", emblem: "moon", color: "#e8dcc3", color2: "#54607e", motto: "在月台等一首歌" },
  { name: "彩虹階梯", genre: "流行", emblem: "rainbow", color: "#ff8a5c", color2: "#7a4fd0", motto: "一步一階，唱上彩虹" },
  { name: "深海廣播", genre: "夢幻流行", emblem: "wave", color: "#2ea6a0", color2: "#123a5e", motto: "從海底播送給你" },
  { name: "熱血啦啦隊", genre: "應援搖滾", emblem: "flame", color: "#f2603d", color2: "#8f1d1d", motto: "應援聲量就是戰鬥力！" },
  { name: "櫻花前線", genre: "青春流行", emblem: "flower", color: "#ffb7cd", color2: "#d1608a", motto: "櫻花開到哪，唱到哪" },
  { name: "故障機器人", genre: "電子搖滾", emblem: "gear", color: "#9fb4c7", color2: "#31404f", motto: "錯誤代碼：心動" },
  { name: "蜂蜜檸檬水", genre: "清新流行", emblem: "sun", color: "#f7c948", color2: "#e07b39", motto: "酸酸甜甜，剛剛好" },
  { name: "夜市人生", genre: "台式搖滾", emblem: "lantern", color: "#e5484d", color2: "#7a1f2b", motto: "夜市開張，熱鬧開唱" },
  { name: "銀河鐵道", genre: "太空搖滾", emblem: "rocket", color: "#8f7ff0", color2: "#241b4d", motto: "終點站是銀河盡頭" },
  { name: "布丁軍團", genre: "可愛流行", emblem: "bubble", color: "#f2c14e", color2: "#b5651d", motto: "布丁搖搖，軍團出擊" },
  { name: "暴風雨前夕", genre: "金屬", emblem: "rain", color: "#7d8aa5", color2: "#232a38", motto: "暴風雨來之前，先咆哮" },
  { name: "舊書店的午後", genre: "不插電民謠", emblem: "leaf", color: "#7fae5a", color2: "#3d5a2e", motto: "在舊書頁裡唱歌" },
  { name: "閃電五連鞭", genre: "高速龐克", emblem: "bolt", color: "#ffe14d", color2: "#5c3d99", motto: "快！再快！閃電五連！" },
  { name: "溫泉旅館組合", genre: "昭和歌謠", emblem: "onsen", color: "#e08a5c", color2: "#6b3a2a", motto: "泡完湯，唱首老歌" },
  { name: "量子糾纏", genre: "實驗電子", emblem: "atom", color: "#4dd0c4", color2: "#1d2b6b", motto: "你聽見的，是兩個我" },
  { name: "傳說中的學姊團", genre: "全能搖滾", emblem: "crown", color: "#f5d76e", color2: "#8a5a1d", motto: "學姊的舞台，不容挑戰" },
  // --- 26 more (2026-12-13): real-world style flavours, original names
  { name: "黑曜石聖殿", genre: "死亡金屬", emblem: "skull", color: "#b8c4d4", color2: "#14161c", motto: "低吼是我們的禱告" },
  { name: "薔薇十字", genre: "視覺系搖滾", emblem: "rose", color: "#d42b4f", color2: "#2b1020", motto: "華麗到最後一秒" },
  { name: "午夜藍調酒吧", genre: "藍調", emblem: "moon", color: "#4a6fa5", color2: "#16233d", motto: "藍調配威士忌，剛好" },
  { name: "放克跳跳糖", genre: "放克", emblem: "dice", color: "#ff9f1c", color2: "#7a2e8f", motto: "節奏在舌尖跳舞" },
  { name: "島嶼微風", genre: "雷鬼", emblem: "leaf", color: "#58b368", color2: "#e0b13d", motto: "慢慢來，風會帶路" },
  { name: "西部牛仔帽", genre: "鄉村", emblem: "sun", color: "#d99a4e", color2: "#6e4520", motto: "夕陽下唱一首鄉愁" },
  { name: "地下鐵塗鴉", genre: "嘻哈", emblem: "spray", color: "#3ddc97", color2: "#20242e", motto: "韻腳是我們的武器" },
  { name: "首爾霓虹夢", genre: "K-POP風", emblem: "diamond", color: "#ff7ad9", color2: "#4a2ee5", motto: "刀群舞與高音一起來" },
  { name: "演歌一本道", genre: "演歌", emblem: "wave", color: "#c4453c", color2: "#40262a", motto: "一首歌，唱盡人生" },
  { name: "衝浪板夏日", genre: "衝浪搖滾", emblem: "wave", color: "#2ec4b6", color2: "#f2d13d", motto: "浪來了就衝！" },
  { name: "車庫裡的噪音", genre: "車庫搖滾", emblem: "gear", color: "#c7cdd6", color2: "#4a4f57", motto: "粗糙，才是真實" },
  { name: "噪音花園", genre: "噪音搖滾", emblem: "flower", color: "#a5d66d", color2: "#33401f", motto: "在噪音裡開花" },
  { name: "迷宮組曲", genre: "前衛搖滾", emblem: "key", color: "#b388ff", color2: "#2e1a47", motto: "拍號？我們自己定" },
  { name: "哥德玫瑰園", genre: "哥德搖滾", emblem: "rose", color: "#8e6bbf", color2: "#17121f", motto: "黑暗裡的玫瑰最美" },
  { name: "鋼鐵工廠", genre: "工業金屬", emblem: "gear", color: "#e06c3d", color2: "#26262b", motto: "機器與心跳同頻" },
  { name: "合成器浪潮", genre: "合成器浪潮", emblem: "grid", color: "#ff5c8a", color2: "#1b2a6b", motto: "霓虹夕陽，電子海浪" },
  { name: "里約午後茶", genre: "巴薩諾瓦", emblem: "sun", color: "#7fc96b", color2: "#2e6b4f", motto: "輕輕搖，慢慢唱" },
  { name: "紅裙佛朗明哥", genre: "佛朗明哥", emblem: "flame", color: "#e5383b", color2: "#571c1c", motto: "裙擺轉出火焰" },
  { name: "凱爾特豎琴", genre: "凱爾特民謠", emblem: "leaf", color: "#4fae7a", color2: "#1e4034", motto: "風笛與豎琴的約定" },
  { name: "極光守夜人", genre: "北歐民謠", emblem: "snow", color: "#7fe0d4", color2: "#1d3a5f", motto: "在極光下守夜歌唱" },
  { name: "烏克麗麗海灘", genre: "夏威夷", emblem: "flower", color: "#ffb35c", color2: "#2ea6a0", motto: "海風把歌吹過來" },
  { name: "寶萊塢大歌舞", genre: "寶萊塢風", emblem: "diamond", color: "#f2b33d", color2: "#a11c5c", motto: "全場一起跳起來！" },
  { name: "非洲鼓圈", genre: "非洲節奏", emblem: "sun", color: "#e07b39", color2: "#5c2e1a", motto: "鼓聲連起所有人" },
  { name: "爵士貓咖啡館", genre: "爵士", emblem: "cat", color: "#d9a05b", color2: "#3a2a1a", motto: "即興，是貓的本能" },
  { name: "交響金屬騎士團", genre: "交響金屬", emblem: "wing", color: "#cfd8ec", color2: "#3a3f6b", motto: "管弦與重金屬齊鳴" },
  { name: "錨與海鷗", genre: "船歌民謠", emblem: "anchor", color: "#5ca8d3", color2: "#1d3a4d", motto: "起錨，唱著出航" },
];

export const BATTLE_WIN_LINES = [
  "贏了！{name}你聽到了嗎，觀眾的歡呼聲！結束樂團又往前一步了！",
  "對戰勝利！副歌唱完的那一刻，我就知道我們贏了！",
  "太閃亮了！這場演唱會對決，是結束樂團的勝利喔！",
  "贏啦！小孤獨的吉他、虹夏的鼓、涼前輩的貝斯，還有我的歌聲，完美配合！",
];
export const BATTLE_LOSE_LINES = [
  "輸了……不過對手真的好強。{name}，下次我們一定贏回來！",
  "唔，這次被比下去了。沒關係，回去加倍練團，下次閃亮復仇！",
  "輸了有點不甘心……但聽到那麼棒的演出，我們也學到了很多呢。",
  "這次先讓給他們！結束樂團的進化，才正要開始喔！",
];

// Events whose completion counts as a concert performance: finishing
// one grows 樂團 and 唱功. The four-person concert special event grows
// them more. (The old 直播小劇場 was replaced by the 卡片
// collection on 2026-12-13; see server/src/cards.ts.)
export const CONCERT_EVENT_IDS = new Set([
  "concert",
  "starry_first_live",
  "starry_encore",
  "starry_rain_live",
  "starry_dream_stage",
  "starry_audition",
  "starry_after_live",
  "school_festival_live",
  "school_festival_rehearsal",
  "culture_festival",
  "livestream_prep",
  "song_request",
  "goodnight_live",
  "daily_stream_guitar",
  "song_rap_part",
  "member_bocchi_street",
  "member_bocchi_fan",
  "work_customer_request",
]);

// ---- Shop (2026-12-12; repriced 2026-12-13) ------------------------------
// 80 one-use items (2026-12-24 +30: 四人好感15/團練7/唱功8，見下方) bought with coins and used immediately (30 original
// plus 20 guitar items added 2026-12-13 at the user's request —
// consumables/accessories cheap with small 吉他 gains, gear and
// lessons pricier with bigger ones, roughly 14 coins per base 吉他
// point at the cheap end rising to ~20+ for premium gear, in line
// with the original guitar items). Effects are
// deliberately small (ability base +1~8 total, hidden battle exp
// +5~50, reputation +2~15) so they help maintenance against the daily
// decay without trivialising rank thresholds (SSS+ stays
// near-unreachable). Since the ability cap rose to 9,999
// (2026-12-13), the ability amounts below are bases: the actual gain
// scales with the current stat (see shopStatGain in actions.ts) and
// the shelf label shows the actual amount.
// `price` is the base price （原價）: on 2026-12-13 every base price was
// doubled in proportion to the gacha cost doubling (5 → 10 coins), so
// base prices now span 18–180. The shelf shows 8 items per
// 300-minute slot (continuous cycle, see shopSlot in actions.ts —
// changed from every 6 hours on 2026-12-13), seeded by the slot,
// but the price
// actually charged （現價） now fluctuates once per Taipei day
// (-33%…+33% by item and day, stable all day) with no minimum or
// maximum amount clamp (see actions.ts shopSlot/shopShelf).
export interface ShopItemDef {
  id: string;
  name: string;
  desc: string;
  price: number;
  effects: {
    band?: number;
    vocal?: number;
    guitar?: number;
    exp?: number;
    rep?: number;
    energy?: number;
    mood?: number;
    hunger?: number;
    // 好感點數 (2026-12-24)：實際增加點數（不經 addAffection 減半，
    // 售價已按實際點數定），上限 LV99 對應點數封頂、貨架顯示實際量。
    affKita?: number;
    affBocchi?: number;
    affNijika?: number;
    affRyo?: number;
    affAll?: number;
  };
  line: string;
}
export const SHOP_ITEMS: ShopItemDef[] = [
  { id: "honey_lemon", name: "STARRY 特製蜂蜜檸檬水", desc: "虹夏特調，潤喉又提神，唱歌前必備。", price: 30, effects: { vocal: 3, mood: 6 }, line: "蜂蜜檸檬水好好喝！喉嚨潤潤的，歌聲都變閃亮了！" },
  { id: "nijika_onigiri", name: "虹夏的手作飯糰", desc: "練團休息時間的定番，鮭魚口味。", price: 24, effects: { hunger: 25, energy: 6, mood: 4 }, line: "虹夏的飯糰！吃完元氣滿滿，練團繼續加油！" },
  { id: "ryo_strings", name: "涼的二手貝斯弦", desc: "涼前輩換下來的弦，低音依然沉穩。", price: 40, effects: { band: 3 }, line: "涼前輩的貝斯弦，聲音好沉穩！樂團的低音更穩了！" },
  { id: "bocchi_notes", name: "小孤獨的練習筆記", desc: "密密麻麻的吉他練習紀錄，滿滿的努力。", price: 70, effects: { guitar: 5 }, line: "小孤獨的筆記好詳細！照著練，吉他進步了好多！" },
  { id: "kita_hairpin", name: "喜多的閃亮髮夾", desc: "星星造型的髮夾，喜多氣場加倍。", price: 50, effects: { vocal: 2, rep: 3, mood: 8 }, line: "新髮夾！{name}，怎麼樣，有沒有更閃閃發亮？" },
  { id: "flyer", name: "Live House 傳單", desc: "在下北澤街頭發傳單，宣傳結束樂團。", price: 20, effects: { rep: 4 }, line: "傳單發完了！好多人說下次要來看我們的演出喔！" },
  { id: "studio_coupon", name: "錄音室優惠券", desc: "STARRY 錄音室一小時，錄下新歌 Demo。", price: 80, effects: { band: 5, vocal: 3 }, line: "錄音室的時間好珍貴！新歌的 Demo 錄好了，超閃亮！" },
  { id: "fan", name: "粉絲應援扇", desc: "寫著「結束樂團」的應援扇，台下搖起來。", price: 36, effects: { rep: 5, mood: 5 }, line: "應援扇好可愛！看到台下搖著它，唱歌更有力量了！" },
  { id: "onsen_egg", name: "溫泉蛋禮盒", desc: "溫泉街名物，蛋黃半熟剛剛好。", price: 44, effects: { energy: 10, hunger: 15, mood: 6 }, line: "溫泉蛋熱呼呼的！疲勞都融化了，謝謝{name}！" },
  { id: "guitar_oil", name: "吉他保養油", desc: "擦亮吉他，音色也跟著閃亮。", price: 56, effects: { guitar: 4 }, line: "吉他擦得亮晶晶！音色都變清脆了，好開心！" },
  { id: "metronome_battery", name: "節拍器電池", desc: "節拍器復活，節奏練習繼續。", price: 24, effects: { guitar: 2, band: 1 }, line: "節拍器滴答滴答，節奏感回來了！" },
  { id: "encore_score", name: "安可曲譜面", desc: "新編的安可曲樂譜，全員一起練。", price: 90, effects: { band: 4, vocal: 4, guitar: 2 }, line: "安可曲的譜面好棒！下次演出一定要唱這首！" },
  { id: "starry_soda", name: "STARRY 特調蘇打", desc: "藍色蘇打配冰淇淋，夏天的味道。", price: 28, effects: { mood: 10, energy: 4 }, line: "特調蘇打好好喝！心情閃閃發亮！" },
  { id: "drumstick", name: "虹夏的備用鼓棒", desc: "虹夏親選的鼓棒，鼓點更俐落。", price: 60, effects: { band: 4 }, line: "虹夏的新鼓棒，鼓點變得好俐落！樂團的節奏更穩了！" },
  { id: "pick_set", name: "彩色撥片組", desc: "七彩撥片，每首歌換一個顏色。", price: 32, effects: { guitar: 3 }, line: "彩色撥片好可愛！彈吉他的心情都變好了！" },
  { id: "vocal_tea", name: "潤喉草本茶", desc: "演出前喝一杯，嗓子狀態滿分。", price: 36, effects: { vocal: 4 }, line: "草本茶暖暖的，嗓子狀態滿分！今天的歌聲超閃亮！" },
  { id: "poster", name: "樂團海報印刷券", desc: "印一疊結束樂團的海報，貼滿下北澤。", price: 64, effects: { rep: 8 }, line: "海報貼出去了！結束樂團的名字，越來越多人知道了！" },
  { id: "sns_boost", name: "社群貼文推廣", desc: "把演出影片推廣給更多人看。", price: 100, effects: { rep: 12 }, line: "影片的觀看數衝上去了！好多新粉絲留言說喜歡我們！" },
  { id: "guitar_lesson", name: "樂器行體驗課", desc: "吉他老師一對一指導一小時。", price: 120, effects: { guitar: 6, band: 2 }, line: "老師教了好多技巧！吉他又進步了，謝謝{name}！" },
  { id: "vocal_lesson", name: "聲樂體驗課", desc: "聲樂老師指導發聲與共鳴。", price: 120, effects: { vocal: 6 }, line: "發聲方法學到了！歌聲變得更閃亮、更響亮了！" },
  { id: "rehearsal", name: "練團室加時券", desc: "練團室延長一小時，全員加練。", price: 110, effects: { band: 6 }, line: "加練一小時！大家的默契又變好了，結束樂團進化中！" },
  { id: "curry", name: "慶功咖哩飯", desc: "演出後的慶功定番，熱呼呼一大盤。", price: 48, effects: { hunger: 30, mood: 8, energy: 6 }, line: "慶功咖哩飯！吃飽了，下次演出也要閃閃發亮！" },
  { id: "pudding", name: "布丁塔", desc: "便利商店的夢幻甜點，焦糖香氣。", price: 30, effects: { mood: 12, hunger: 10 }, line: "布丁塔好好吃！幸福感滿分，喜多氣場全開！" },
  { id: "energy_drink", name: "能量飲料", desc: "熬夜練團的救星，精神百倍。", price: 40, effects: { energy: 20, mood: 3 }, line: "精神來了！今晚練團到最後一刻都沒問題！" },
  { id: "earplug", name: "演唱會耳塞", desc: "保護耳朵，聽得更清楚每個音。", price: 44, effects: { band: 2, vocal: 2 }, line: "戴上耳塞，每個音都聽得好清楚！配合更默契了！" },
  { id: "cable", name: "高級導線", desc: "雜音消失，吉他音色純淨閃亮。", price: 76, effects: { guitar: 5, band: 1 }, line: "新導線音色好純淨！吉他的聲音閃閃發亮！" },
  { id: "mic_windscreen", name: "麥克風防噴罩", desc: "錄音必備，歌聲更乾淨。", price: 52, effects: { vocal: 4, band: 1 }, line: "歌聲錄起來好乾淨！{name}，下次直播唱給你聽！" },
  { id: "ticket", name: "觀摩演唱會門票", desc: "去看前輩樂團的演出，偷學舞台技巧。", price: 140, effects: { exp: 35, rep: 6, band: 3 }, line: "前輩的演出好震撼！學到了好多舞台技巧，下次對戰更有把握了！" },
  { id: "contest_fee", name: "樂團比賽報名費", desc: "報名下北澤樂團大賽，挑戰強敵。", price: 180, effects: { exp: 50, rep: 10 }, line: "報名成功！結束樂團要在大賽上閃閃發亮，{name}要來應援喔！" },
  { id: "lucky_charm", name: "舞台幸運御守", desc: "神社的音樂御守，保佑演出順利。", price: 96, effects: { exp: 20, rep: 5, mood: 8 }, line: "幸運御守掛在吉他包上了！感覺下次對戰會贏呢！" },
  // Guitar items (2026-12-13, +20): all raise 吉他； price and gain
  // follow the description — consumables and small accessories are
  // cheap with a small gain, gear and lessons cost more and give
  // more. They join the same random shelf rotation as the rest.
  { id: "spare_strings", name: "備用吉他弦組", desc: "整組新弦備著，斷弦也不怕，換上音色立刻回來。", price: 28, effects: { guitar: 2 }, line: "新弦換上了！聲音清脆閃亮，彈起來好順手！" },
  { id: "anti_slip_pick", name: "防滑撥片", desc: "表面有防滑紋路，激動刷弦也不會飛出去。", price: 18, effects: { guitar: 1, mood: 3 }, line: "撥片握得好穩！刷弦刷得超開心，不怕飛走了！" },
  { id: "capo", name: "變調夾", desc: "夾上琴頸輕鬆轉調，伴奏歌曲一把罩。", price: 42, effects: { guitar: 3 }, line: "變調夾好好用！什麼調的歌都能伴奏了，閃閃發亮！" },
  { id: "chord_handbook", name: "和弦速查手冊", desc: "常用和弦指法一查就懂，練歌不卡關。", price: 44, effects: { guitar: 3 }, line: "原來這個和弦這樣按！手冊太方便了，練歌順順的！" },
  { id: "clip_tuner", name: "夾式調音器", desc: "夾在琴頭就能調音，演出前快速校準。", price: 48, effects: { guitar: 3, band: 1 }, line: "音準調得剛剛好！大家的聲音合在一起更好聽了！" },
  { id: "star_strap", name: "星星吉他背帶", desc: "閃亮星星圖案的背帶，站著彈也穩穩的。", price: 54, effects: { guitar: 3, mood: 6 }, line: "星星背帶好可愛！{name}你看，是不是超級閃閃發亮？" },
  { id: "neck_care", name: "琴頸保養組", desc: "指板檸檬油加擦琴布，琴頸滑順好按弦。", price: 42, effects: { guitar: 3 }, line: "指板擦得滑滑亮亮的！按弦好輕鬆，手指都不痛了！" },
  { id: "string_height_setup", name: "弦距調整服務", desc: "樂器行師傅調整弦距，按弦省力、音準更穩。", price: 62, effects: { guitar: 4 }, line: "弦距調好之後按弦好輕鬆！快速樂句也跟得上了！" },
  { id: "practice_playlist", name: "小孤獨的練習曲清單", desc: "小孤獨親選的練習曲目，照順序練功力大增。", price: 58, effects: { guitar: 4 }, line: "照著小孤獨的清單練，手指越來越靈活了！謝謝{name}！" },
  { id: "kita_lucky_pick", name: "喜多的幸運撥片", desc: "印著星星的限定撥片，拿著就覺得會彈得很好。", price: 72, effects: { guitar: 4, mood: 8, rep: 2 }, line: "幸運撥片！感覺今天的吉他會閃閃發亮，粉絲也會變多喔！" },
  { id: "metronome_app", name: "節拍器 App 高級版", desc: "各種拍號與節奏型都有，練節奏的神隊友。", price: 68, effects: { guitar: 4, band: 1 }, line: "節奏型好豐富！跟著練，樂團的律動也變穩了！" },
  { id: "humidity_kit", name: "吉他加濕保養包", desc: "濕度計加加濕包，保護木吉他不乾裂變形。", price: 56, effects: { guitar: 4, mood: 2 }, line: "吉他被好好照顧著，音色也穩定了。謝謝{name}這麼細心！" },
  { id: "silent_practice", name: "靜音練琴耳機組", desc: "接上耳機半夜也能練琴，不吵鄰居。", price: 86, effects: { guitar: 5, energy: 4 }, line: "半夜練琴也不怕吵到人了！安靜的夜晚，吉他聲好清楚！" },
  { id: "restring_lesson", name: "換弦教學課", desc: "老師手把手教換弦與基本保養，一次學會。", price: 88, effects: { guitar: 6 }, line: "換弦學會了！以後自己就能保養吉他，感覺變厲害了！" },
  { id: "fingerstyle_course", name: "指彈入門課程", desc: "不用撥片，用手指彈出豐富的音色層次。", price: 98, effects: { guitar: 6, mood: 4 }, line: "指彈的音色好溫柔！彈給{name}聽，好不好？" },
  { id: "ryo_pedal", name: "涼的二手破音效果器", desc: "涼前輩淘汰的效果器，破音依然帶勁。", price: 112, effects: { guitar: 6, mood: 4 }, line: "涼前輩的效果器！破音好帥，搖滾魂燃起來了！" },
  { id: "delay_pedal", name: "延遲效果器", desc: "回聲層層疊疊，獨奏空間感直接拉滿。", price: 126, effects: { guitar: 6, band: 2 }, line: "延遲效果好夢幻！獨奏聽起來像在演唱會現場一樣！" },
  { id: "audio_interface", name: "錄音介面入門款", desc: "吉他接電腦錄音，練習成果聽得一清二楚。", price: 142, effects: { guitar: 7, band: 2 }, line: "錄下來回放才發現好多細節！進步的方向更清楚了！" },
  { id: "shred_camp", name: "速彈訓練營", desc: "一整天的速彈特訓，手指速度與準度大躍進。", price: 152, effects: { guitar: 8, mood: 4 }, line: "速彈訓練好刺激！手指快到要冒煙了，但超有成就感！" },
  { id: "guitar_masterclass", name: "名師吉他大師班", desc: "知名吉他手親自指導，技巧與樂理一次打通。", price: 180, effects: { guitar: 8, rep: 4 }, line: "大師的指導太震撼了！感覺吉他又往前跨了一大步！" },
  // 好感/團練/唱功道具 (2026-12-24 玩家指示 +30，共 80 種)：
  // 四人好感單人專屬各 3 階（+10/+25/+60 點）＋全員 3 階
  // （每人 +6/+14/+20 點），團練（樂團）7 種、唱功 8 種基礎
  // +2~8 沿用 shopStatGain 比例放大。售價 28~180 與既有道具
  // 同帶，沿用 300 分鐘貨架與每日物價浮動；好感封頂 LV99。
  { id: "kita_star_sticker", name: "喜多的星星貼紙包", desc: "閃亮星星貼紙，喜多貼在吉他盒上超開心。", price: 36, effects: { affKita: 10, mood: 4 }, line: "星星貼紙！{name}你看，吉他盒變得閃閃發亮了！" },
  { id: "kita_cheer_towel", name: "喜多氣場應援毛巾", desc: "印著喜多笑臉的應援毛巾，Live 必備。", price: 84, effects: { affKita: 25, mood: 6 }, line: "應援毛巾！下次 Live 台下揮起來，我會看見{name}的！" },
  { id: "kita_front_row", name: "喜多專屬前排應援席", desc: "STARRY 最前排的位置，離喜多最近的地方。", price: 170, effects: { affKita: 60, rep: 4, mood: 8 }, line: "{name}在最前排！唱歌的時候我一直看著你喔，閃閃發亮！" },
  { id: "bocchi_mango_charm", name: "芒果箱造型小吊飾", desc: "小小芒果箱吊飾，一里看到會心一笑。", price: 36, effects: { affBocchi: 10 }, line: "小孤獨收到芒果箱吊飾，躲在箱子裡偷偷笑了呢！" },
  { id: "bocchi_box_cushion", name: "小孤獨的紙箱小窩坐墊", desc: "紙箱造型坐墊，給一里專屬的安全角落。", price: 84, effects: { affBocchi: 25, mood: 4 }, line: "小孤獨窩在紙箱坐墊裡，看起來超安心，謝謝{name}！" },
  { id: "bocchi_hero_pick_case", name: "吉他英雄限定撥片收藏盒", desc: "紀念吉他英雄的撥片盒，一里的寶物。", price: 170, effects: { affBocchi: 60, guitar: 2 }, line: "小孤獨抱著撥片盒，臉紅紅地說會好好珍惜的！" },
  { id: "nijika_drumstick_keyring", name: "虹夏的鼓棒鑰匙圈", desc: "迷你鼓棒鑰匙圈，虹夏掛在包包上。", price: 36, effects: { affNijika: 10 }, line: "虹夏把鼓棒鑰匙圈掛上包包了，笑得好開心！" },
  { id: "nijika_shift_juice", name: "虹夏打工特調果汁", desc: "STARRY 打工時虹夏親手調的果汁，捧場一下。", price: 84, effects: { affNijika: 25, energy: 6 }, line: "虹夏的特調果汁好好喝！她說{name}捧場她超開心！" },
  { id: "nijika_celebration_bento", name: "虹夏的手作慶功便當", desc: "虹夏親手做的慶功便當，滿滿心意。", price: 170, effects: { affNijika: 60, hunger: 15, mood: 6 }, line: "虹夏的慶功便當！吃完大家都元氣滿滿，謝謝{name}！" },
  { id: "ryo_bass_gummy", name: "涼的貝斯造型軟糖", desc: "貝斯造型的軟糖，涼前輩默默收下。", price: 36, effects: { affRyo: 10 }, line: "涼前輩把貝斯軟糖收進口袋，說了聲「……不錯」。" },
  { id: "ryo_used_record", name: "涼前輩的二手唱片", desc: "涼會喜歡的二手唱片，品味保證。", price: 84, effects: { affRyo: 25, mood: 4 }, line: "涼前輩盯著唱片看了好久，眼睛都在發亮呢！" },
  { id: "ryo_full_meal", name: "涼的草食系大餐招待券", desc: "請涼吃一頓像樣的，告別草食生活一天。", price: 170, effects: { affRyo: 60, hunger: 20, mood: 6 }, line: "涼前輩吃得好滿足，說{name}是「……好人」喔！" },
  { id: "band_photo_frame", name: "結束樂團四人合照相框", desc: "四人合照放進相框，擺在 STARRY 櫃檯。", price: 72, effects: { affAll: 6, mood: 6 }, line: "四人合照擺出來了！大家看著照片都笑了，閃閃發亮！" },
  { id: "band_hotpot_party", name: "STARRY 慶功火鍋派對", desc: "演出後在 STARRY 圍爐吃火鍋，四人一起。", price: 148, effects: { affAll: 14, hunger: 20, mood: 8 }, line: "慶功火鍋好熱鬧！四個人圍在一起，感情變更好了！" },
  { id: "band_live_bouquet", name: "下北澤 Live 大成功花束", desc: "獻給結束樂團的大花束，慶祝演出成功。", price: 180, effects: { affAll: 20, rep: 6, mood: 10 }, line: "好大的花束！四個人一起抱著花，{name}，謝謝你一直支持我們！" },
  { id: "band_sync_metronome", name: "四人同步節拍練習", desc: "四個人跟著節拍器一起練，默契從節奏開始。", price: 30, effects: { band: 2 }, line: "四個人節奏對齊了！團練的默契又進步了！" },
  { id: "band_morning_studio", name: "STARRY 練團室晨練券", desc: "早上包下練團室，清晨的團練最專注。", price: 46, effects: { band: 3 }, line: "晨練結束！清晨的 STARRY 好安靜，練起來超專注！" },
  { id: "band_rhythm_section", name: "鼓與貝斯律動特訓", desc: "虹夏與涼的節奏組特訓，律動穩如磐石。", price: 64, effects: { band: 4 }, line: "鼓和貝斯的律動好穩！樂團的根基更扎實了！" },
  { id: "band_arrange_workshop", name: "結束樂團編曲工作坊", desc: "四個人一起編曲，把新歌磨到閃亮。", price: 84, effects: { band: 5 }, line: "編曲工作坊收穫滿滿！新歌的編排變得超閃亮！" },
  { id: "band_rehearsal_video", name: "Live 彩排全程錄影檢討", desc: "彩排錄下來逐段檢討，舞台表現再升級。", price: 106, effects: { band: 6 }, line: "看著彩排錄影檢討，大家的舞台默契又進步了！" },
  { id: "band_joint_practice", name: "下北澤聯合練團日", desc: "和下北澤其他樂團聯合練團，互相刺激成長。", price: 132, effects: { band: 7 }, line: "聯合練團好刺激！學到好多，結束樂團進化中！" },
  { id: "band_training_camp", name: "結束樂團合宿集訓", desc: "兩天一夜合宿集訓，團練強度拉滿。", price: 164, effects: { band: 8, mood: 6 }, line: "合宿集訓結束！四個人的默契，已經閃閃發亮到不行了！" },
  { id: "vocal_warmup_candy", name: "喜多的發聲暖嗓糖", desc: "練唱前含一顆，嗓子暖起來再開唱。", price: 28, effects: { vocal: 2 }, line: "暖嗓糖甜甜的！嗓子暖好了，開唱囉！" },
  { id: "vocal_mic_test", name: "STARRY 舞台麥克風試唱", desc: "在 STARRY 舞台上試唱，熟悉舞台音場。", price: 44, effects: { vocal: 3 }, line: "站在舞台上試唱，聲音傳得好遠，超閃亮！" },
  { id: "vocal_breathing_card", name: "主唱呼吸法練習卡", desc: "腹式呼吸練習卡，長音穩穩唱完。", price: 50, effects: { vocal: 3, mood: 4 }, line: "呼吸法練好了！長音唱得又穩又亮，謝謝{name}！" },
  { id: "vocal_harmony_tape", name: "和聲疊唱練習帶", desc: "跟著練習帶疊和聲，主唱層次更豐富。", price: 66, effects: { vocal: 4 }, line: "和聲疊上去好好聽！歌聲變得更有層次了！" },
  { id: "vocal_high_note", name: "喜多高音突破特訓", desc: "專攻高音的特訓，副歌飆上去。", price: 88, effects: { vocal: 5 }, line: "高音飆上去了！副歌閃閃發亮，{name}聽見了嗎！" },
  { id: "vocal_livehouse_seat", name: "Live House 駐唱觀摩席", desc: "近距離看駐唱主唱演出，偷學唱功與台風。", price: 116, effects: { vocal: 6, rep: 3 }, line: "駐唱主唱好厲害！學到好多唱法，下次演出用給你看！" },
  { id: "vocal_master_lesson", name: "聲樂名師一對一指導", desc: "名師親自調整發聲，唱功大躍進。", price: 140, effects: { vocal: 7 }, line: "名師的指導太厲害了！歌聲整個不一樣了，閃閃發亮！" },
  { id: "vocal_studio_day", name: "喜多專屬錄音室主唱日", desc: "包下錄音室一整天，只錄喜多的主唱。", price: 172, effects: { vocal: 8, band: 2 }, line: "錄了一整天主唱！成品超閃亮，{name}一定要第一個聽！" },
];

// Room decos （佈置， 2026-12-18): purchasable room background art —
// left side a window view, right side the interior, same composition
// as the default room. Fixed price 1,000 coins each; like shop items
// a random subset (1~4, seeded by the 300-minute shop slot) is on the
// shelf each slot (3~5 of the 11-deco catalog, then 5~7 of 21
// after 10 more decos were added later on 2026-12-18; catalog grew to 101 on 2026-12-21 with 80 more, shelf stays 5~7).
// Bought decos are owned forever and can be equipped
// any time; the original room stays free as the default deco. Add new
// decos to ROOM_DECOS (plus the client image map) to extend the pool.
export const ROOM_DECO_PRICE = 1000;
export interface RoomDecoDef {
  id: string;
  name: string;
  desc: string;
  line: string;
}
export const DEFAULT_ROOM_DECO: RoomDecoDef = {
  id: "default",
  name: "臺中窗景少女樂手房",
  desc: "高樓層落地窗俯瞰臺中市景，電吉他、唱片架與粉色床鋪。",
  line: "回到原本的房間了！臺中的窗景看著最安心，{name}，歡迎回家！",
};
export const ROOM_DECOS: RoomDecoDef[] = [
  { id: "taipei", name: "台北窗景樂團房", desc: "落地窗外是台北市景與台北101，房裡是深藍牆海報牆、霓虹吉他燈與音箱疊牆的樂團風。", line: "哇，窗外看得到台北101！房間變成樂團風了，{name}，我們在台北也要閃閃發亮！" },
  { id: "alishan", name: "阿里山雲海山間小屋", desc: "窗外是阿里山雲海日出與神木，房裡是暖爐、木桌椅與格紋床鋪的山間小屋。", line: "阿里山的雲海日出好美！小木屋暖暖的，{name}，我們一起在山頂看日出吧！" },
  { id: "hokkaido", name: "北海道雪原少女房", desc: "窗外是北海道雪原、白樺林與雪山，房裡是薰衣草色少女風：蕾絲窗簾、白色梳妝台與兔子玩偶。", line: "北海道的雪原好夢幻！房間變成薰衣草色少女風了，{name}，我們一起窩在這裡看雪吧！" },
  { id: "tokyo", name: "東京窗景時尚女孩房", desc: "落地窗外是東京市景與東京鐵塔，房裡是黑白金時尚更衣室：洋裝衣架、包包鞋架與大理石梳妝台。", line: "窗外是東京鐵塔！房間變成時尚女孩的更衣室了，{name}，今天也要打扮得閃閃發亮喔！" },
  { id: "akihabara", name: "秋葉原窗景宅女房", desc: "窗外是秋葉原電器街與電車，房裡是三螢幕電競桌、粉色電競椅與滿牆公仔展示櫃。", line: "秋葉原到了！三螢幕加滿牆公仔，{name}，這裡是宅女的天堂，今晚一起打遊戲吧！" },
  { id: "kaohsiung", name: "高雄港都海洋房", desc: "落地窗外是高雄港、貨櫃船與85大樓，房裡是深藍海洋風：船舵、衝浪板與藤編椅。", line: "高雄港的海景好開闊！房間變成海洋風了，{name}，我們看著貨櫃船一起吹海風吧！" },
  { id: "hualien", name: "花蓮窗景山海房", desc: "窗外是太平洋與清水斷崖的海岸公路，房裡是石紋牆、漂流木層架與藤編吊椅的山海風。", line: "花蓮的山海好壯觀！太平洋就在窗外，{name}，坐在吊椅上看海最療癒了！" },
  { id: "rainstorm", name: "暴雨窗景溫暖避雨房", desc: "窗外狂風暴雨、雨痕爬滿玻璃，房裡是墨綠沙發、暖黃燈光與熱可可的溫暖避雨角落。", line: "外面下著大暴雨，房裡暖暖的！{name}，我們窩在沙發上喝熱可可，等雨停吧！" },
  { id: "typhoon", name: "颱風天備糧小窩", desc: "窗外颱風狂吹、棕櫚樹被吹彎，玻璃貼了膠帶，房裡備好泡麵、罐頭、手電筒與棉被堡壘。", line: "颱風天要乖乖待在家！泡麵和手電筒都備好了，{name}，我們在棉被堡壘裡躲颱風吧！" },
  { id: "snow", name: "下雪天暖爐小屋", desc: "窗外雪花紛飛、松林與雪村，房裡是白磚壁爐、搖椅與厚毛毯的冬日小屋。", line: "下雪了！壁爐燒得暖暖的，{name}，我們裹著毛毯一起看窗外的雪吧！" },
  { id: "camping", name: "山林露營帳篷小屋", desc: "窗外是山林營地、帳篷與湖畔營火，房裡是帆布帳篷天花板、油燈與格紋床鋪的豪華露營風。", line: "山林露營開始囉！窗外有帳篷和營火，{name}，我們在帳篷小屋裡彈吉他唱歌吧！" },
  { id: "kyoto", name: "京都窗景和風房", desc: "窗外是京都五重塔、紅楓與町家屋頂，房裡是榻榻米、矮桌茶具與藍染被褥的和風房。", line: "京都的五重塔和紅楓好美！榻榻米上喝茶最療癒，{name}，我們一起慢慢品茶吧！" },
  { id: "seoul", name: "首爾窗景韓系房", desc: "落地窗外是首爾塔、漢江與首爾市景，房裡是奶油色韓系咖啡廳風：粉色床鋪、拱形鏡與梳妝台。", line: "窗外看得到首爾塔和漢江！房間變成韓系咖啡廳風了，{name}，今天也要拍美美的照片喔！" },
  { id: "paris", name: "巴黎窗景法式房", desc: "落地窗外是巴黎艾菲爾鐵塔與鋅頂建築，房裡是法式公寓：粉色貴妃椅、金框鏡、大理石壁爐與人字拼木地板。", line: "巴黎！窗外就是艾菲爾鐵塔，{name}，我們在法式房間裡吃可頌配咖啡吧！" },
  { id: "newyork", name: "紐約窗景Loft房", desc: "工業風大窗外是曼哈頓摩天樓與帝國大廈，房裡是紅磚牆 Loft：皮沙發、黑鐵層架與唱片機。", line: "紐約曼哈頓就在窗外！紅磚 Loft 好帥，{name}，我們在這裡放唱片開派對吧！" },
  { id: "venice", name: "威尼斯運河義式房", desc: "拱形窗外是威尼斯運河、貢多拉與彩色宮殿，房裡是陶土色義式公寓：亞麻沙發、木書櫃與穆拉諾玻璃花瓶。", line: "威尼斯運河耶！貢多拉從窗外划過去了，{name}，我們一起看著運河吃檸檬塔吧！" },
  { id: "okinawa", name: "沖繩海景海島房", desc: "窗外是沖繩翡翠色大海、白沙灘、紅瓦屋頂與石獅子，房裡是白與水藍的海島房：三線琴與琉球玻璃。", line: "沖繩的海是翡翠色的！石獅子在窗外守護我們，{name}，彈三線琴唱歌吧！" },
  { id: "kenting", name: "墾丁海景南島房", desc: "窗外是墾丁白沙灘、太平洋、棕櫚樹與遠處燈塔，房裡是波希米亞衝浪旅店風：衝浪板與編織壁飾。", line: "墾丁的海好藍，燈塔在遠方！{name}，衝浪板都準備好了，我們去海邊玩吧！" },
  { id: "yushan", name: "玉山窗景登山小屋", desc: "窗外是玉山主峰稜線、殘雪與雲海，房裡是登山小屋：上下舖、攀登繩索、背包牆與小火爐。", line: "玉山主峰就在窗外，雲海在腳下！{name}，裝備都備好了，我們一起攻頂吧！" },
  { id: "jiufen", name: "九份窗景老街茶屋", desc: "木格窗外是九份山城、紅燈籠老街與遠方太平洋，房裡是懷舊茶屋：木茶桌、陶壺、紅燈籠與綠玻璃檯燈。", line: "九份的紅燈籠亮起來了，山城好美！{name}，我們在茶屋裡喝茶看海吧！" },
  { id: "sunmoonlake", name: "日月潭窗景湖畔木屋", desc: "落地窗外是日月潭翡翠湖面、拉魯島小塔與層層青山，房裡是湖畔木屋：木牆、鼠尾草綠床鋪與書桌茶壺。", line: "日月潭的湖面好平靜，青山圍繞！{name}，我們在湖畔木屋裡慢慢喝茶吧！" },
  { id: "aquarium", name: "海底水族窗", desc: "窗外是海底水族窗的風景，房裡是配合主題的溫馨少女房。", line: "哇，海底水族窗！{name}，換上這個佈置，心情都亮起來了！" },
  { id: "bali", name: "峇里島藤編房", desc: "窗外是峇里島藤編房的風景，房裡是配合主題的溫馨少女房。", line: "哇，峇里島藤編房！{name}，換上這個佈置，心情都亮起來了！" },
  { id: "bamboo", name: "竹林禪意房", desc: "窗外是竹林禪意房的風景，房裡是配合主題的溫馨少女房。", line: "哇，竹林禪意房！{name}，換上這個佈置，心情都亮起來了！" },
  { id: "castle", name: "城堡公主房", desc: "窗外是城堡公主房的風景，房裡是配合主題的溫馨少女房。", line: "哇，城堡公主房！{name}，換上這個佈置，心情都亮起來了！" },
  { id: "farm", name: "田園農場", desc: "窗外是田園農場的風景，房裡是配合主題的溫馨少女房。", line: "哇，田園農場！{name}，換上這個佈置，心情都亮起來了！" },
  { id: "fuji", name: "富士山溫泉旅館", desc: "窗外是富士山溫泉旅館的風景，房裡是配合主題的溫馨少女房。", line: "哇，富士山溫泉旅館！{name}，換上這個佈置，心情都亮起來了！" },
  { id: "greenhouse", name: "溫室花房", desc: "窗外是溫室花房的風景，房裡是配合主題的溫馨少女房。", line: "哇，溫室花房！{name}，換上這個佈置，心情都亮起來了！" },
  { id: "hongkong", name: "香港維港摩登房", desc: "窗外是香港維港摩登房的風景，房裡是配合主題的溫馨少女房。", line: "哇，香港維港摩登房！{name}，換上這個佈置，心情都亮起來了！" },
  { id: "library", name: "古典圖書館", desc: "窗外是古典圖書館的風景，房裡是配合主題的溫馨少女房。", line: "哇，古典圖書館！{name}，換上這個佈置，心情都亮起來了！" },
  { id: "london", name: "倫敦英倫圖書房", desc: "窗外是倫敦英倫圖書房的風景，房裡是配合主題的溫馨少女房。", line: "哇，倫敦英倫圖書房！{name}，換上這個佈置，心情都亮起來了！" },
  { id: "observatory", name: "星空天文台（夜景）", desc: "窗外是星空天文台（夜景）的風景，房裡是配合主題的溫馨少女房。", line: "哇，星空天文台（夜景）！{name}，換上這個佈置，心情都亮起來了！" },
  { id: "osaka", name: "大阪道頓堀霓虹音樂房", desc: "窗外是大阪道頓堀霓虹音樂房的風景，房裡是配合主題的溫馨少女房。", line: "哇，大阪道頓堀霓虹音樂房！{name}，換上這個佈置，心情都亮起來了！" },
  { id: "penghu", name: "澎湖玄武岩", desc: "窗外是澎湖玄武岩的風景，房裡是配合主題的溫馨少女房。", line: "哇，澎湖玄武岩！{name}，換上這個佈置，心情都亮起來了！" },
  { id: "provence", name: "普羅旺斯薰衣草石屋", desc: "窗外是普羅旺斯薰衣草石屋的風景，房裡是配合主題的溫馨少女房。", line: "哇，普羅旺斯薰衣草石屋！{name}，換上這個佈置，心情都亮起來了！" },
  { id: "retrocafe", name: "復古喫茶店", desc: "窗外是復古喫茶店的風景，房裡是配合主題的溫馨少女房。", line: "哇，復古喫茶店！{name}，換上這個佈置，心情都亮起來了！" },
  { id: "sakura", name: "櫻花河畔粉房", desc: "窗外是櫻花河畔粉房的風景，房裡是配合主題的溫馨少女房。", line: "哇，櫻花河畔粉房！{name}，換上這個佈置，心情都亮起來了！" },
  { id: "santorini", name: "聖托里尼愛琴海白藍房", desc: "窗外是聖托里尼愛琴海白藍房的風景，房裡是配合主題的溫馨少女房。", line: "哇，聖托里尼愛琴海白藍房！{name}，換上這個佈置，心情都亮起來了！" },
  { id: "sunflower", name: "向日葵鄉村房", desc: "窗外是向日葵鄉村房的風景，房裡是配合主題的溫馨少女房。", line: "哇，向日葵鄉村房！{name}，換上這個佈置，心情都亮起來了！" },
  { id: "tainan", name: "台南老屋", desc: "窗外是台南老屋的風景，房裡是配合主題的溫馨少女房。", line: "哇，台南老屋！{name}，換上這個佈置，心情都亮起來了！" },
  { id: "taroko", name: "太魯閣峽谷", desc: "窗外是太魯閣峽谷的風景，房裡是配合主題的溫馨少女房。", line: "哇，太魯閣峽谷！{name}，換上這個佈置，心情都亮起來了！" },
  { id: "banff", name: "加拿大班夫", desc: "窗外是加拿大班夫的高山雲海，房裡是暖木山屋風：木牆、暖燈與格紋床鋪。", line: "加拿大班夫的雲海就在窗外！{name}，我們在山屋裡看雲海翻騰吧！" },
  { id: "bhutan", name: "不丹虎穴寺", desc: "窗外是不丹虎穴寺的高山雲海，房裡是暖木山屋風：木牆、暖燈與格紋床鋪。", line: "不丹虎穴寺的雲海就在窗外！{name}，我們在山屋裡看雲海翻騰吧！" },
  { id: "dolomites", name: "義大利多洛米蒂", desc: "窗外是義大利多洛米蒂的高山雲海，房裡是暖木山屋風：木牆、暖燈與格紋床鋪。", line: "義大利多洛米蒂的雲海就在窗外！{name}，我們在山屋裡看雲海翻騰吧！" },
  { id: "everest", name: "尼泊爾喜馬拉雅", desc: "窗外是尼泊爾喜馬拉雅的高山雲海，房裡是暖木山屋風：木牆、暖燈與格紋床鋪。", line: "尼泊爾喜馬拉雅的雲海就在窗外！{name}，我們在山屋裡看雲海翻騰吧！" },
  { id: "grandteton", name: "美國大提頓", desc: "窗外是美國大提頓的高山雲海，房裡是暖木山屋風：木牆、暖燈與格紋床鋪。", line: "美國大提頓的雲海就在窗外！{name}，我們在山屋裡看雲海翻騰吧！" },
  { id: "hallstatt", name: "奧地利哈爾施塔特", desc: "窗外是奧地利哈爾施塔特的高山雲海，房裡是暖木山屋風：木牆、暖燈與格紋床鋪。", line: "奧地利哈爾施塔特的雲海就在窗外！{name}，我們在山屋裡看雲海翻騰吧！" },
  { id: "huangshan", name: "中國黃山", desc: "窗外是中國黃山的高山雲海，房裡是暖木山屋風：木牆、暖燈與格紋床鋪。", line: "中國黃山的雲海就在窗外！{name}，我們在山屋裡看雲海翻騰吧！" },
  { id: "iceland", name: "冰島火山", desc: "窗外是冰島火山的高山雲海，房裡是暖木山屋風：木牆、暖燈與格紋床鋪。", line: "冰島火山的雲海就在窗外！{name}，我們在山屋裡看雲海翻騰吧！" },
  { id: "kamikochi", name: "日本上高地", desc: "窗外是日本上高地的高山雲海，房裡是暖木山屋風：木牆、暖燈與格紋床鋪。", line: "日本上高地的雲海就在窗外！{name}，我們在山屋裡看雲海翻騰吧！" },
  { id: "machupicchu", name: "秘魯馬丘比丘", desc: "窗外是秘魯馬丘比丘的高山雲海，房裡是暖木山屋風：木牆、暖燈與格紋床鋪。", line: "秘魯馬丘比丘的雲海就在窗外！{name}，我們在山屋裡看雲海翻騰吧！" },
  { id: "matterhorn", name: "瑞士馬特洪峰", desc: "窗外是瑞士馬特洪峰的高山雲海，房裡是暖木山屋風：木牆、暖燈與格紋床鋪。", line: "瑞士馬特洪峰的雲海就在窗外！{name}，我們在山屋裡看雲海翻騰吧！" },
  { id: "montblanc", name: "法國白朗峰", desc: "窗外是法國白朗峰的高山雲海，房裡是暖木山屋風：木牆、暖燈與格紋床鋪。", line: "法國白朗峰的雲海就在窗外！{name}，我們在山屋裡看雲海翻騰吧！" },
  { id: "newzealand", name: "紐西蘭南阿爾卑斯", desc: "窗外是紐西蘭南阿爾卑斯的高山雲海，房裡是暖木山屋風：木牆、暖燈與格紋床鋪。", line: "紐西蘭南阿爾卑斯的雲海就在窗外！{name}，我們在山屋裡看雲海翻騰吧！" },
  { id: "norwayfjord", name: "挪威峽灣", desc: "窗外是挪威峽灣的高山雲海，房裡是暖木山屋風：木牆、暖燈與格紋床鋪。", line: "挪威峽灣的雲海就在窗外！{name}，我們在山屋裡看雲海翻騰吧！" },
  { id: "olympus", name: "希臘奧林帕斯", desc: "窗外是希臘奧林帕斯的高山雲海，房裡是暖木山屋風：木牆、暖燈與格紋床鋪。", line: "希臘奧林帕斯的雲海就在窗外！{name}，我們在山屋裡看雲海翻騰吧！" },
  { id: "patagonia", name: "智利百內", desc: "窗外是智利百內的高山雲海，房裡是暖木山屋風：木牆、暖燈與格紋床鋪。", line: "智利百內的雲海就在窗外！{name}，我們在山屋裡看雲海翻騰吧！" },
  { id: "pyrenees", name: "西班牙庇里牛斯", desc: "窗外是西班牙庇里牛斯的高山雲海，房裡是暖木山屋風：木牆、暖燈與格紋床鋪。", line: "西班牙庇里牛斯的雲海就在窗外！{name}，我們在山屋裡看雲海翻騰吧！" },
  { id: "sapa", name: "越南沙壩", desc: "窗外是越南沙壩的高山雲海，房裡是暖木山屋風：木牆、暖燈與格紋床鋪。", line: "越南沙壩的雲海就在窗外！{name}，我們在山屋裡看雲海翻騰吧！" },
  { id: "seoraksan", name: "韓國雪嶽山", desc: "窗外是韓國雪嶽山的高山雲海，房裡是暖木山屋風：木牆、暖燈與格紋床鋪。", line: "韓國雪嶽山的雲海就在窗外！{name}，我們在山屋裡看雲海翻騰吧！" },
  { id: "zhangjiajie", name: "中國張家界", desc: "窗外是中國張家界的高山雲海，房裡是暖木山屋風：木牆、暖燈與格紋床鋪。", line: "中國張家界的雲海就在窗外！{name}，我們在山屋裡看雲海翻騰吧！" },
  { id: "altai", name: "俄羅斯阿爾泰", desc: "窗外是俄羅斯阿爾泰的樹海深山與大雨，玻璃爬滿雨痕，房裡暖光木屋風。", line: "外面是俄羅斯阿爾泰的暴雨樹海，房裡暖暖的！{name}，我們窩著聽雨聲吧！" },
  { id: "amazon", name: "巴西亞馬遜", desc: "窗外是巴西亞馬遜的樹海深山與大雨，玻璃爬滿雨痕，房裡暖光木屋風。", line: "外面是巴西亞馬遜的暴雨樹海，房裡暖暖的！{name}，我們窩著聽雨聲吧！" },
  { id: "borneo", name: "馬來西亞婆羅洲", desc: "窗外是馬來西亞婆羅洲的樹海深山與大雨，玻璃爬滿雨痕，房裡暖光木屋風。", line: "外面是馬來西亞婆羅洲的暴雨樹海，房裡暖暖的！{name}，我們窩著聽雨聲吧！" },
  { id: "choco", name: "哥倫比亞喬科", desc: "窗外是哥倫比亞喬科的樹海深山與大雨，玻璃爬滿雨痕，房裡暖光木屋風。", line: "外面是哥倫比亞喬科的暴雨樹海，房裡暖暖的！{name}，我們窩著聽雨聲吧！" },
  { id: "daintree", name: "澳洲丹翠", desc: "窗外是澳洲丹翠的樹海深山與大雨，玻璃爬滿雨痕，房裡暖光木屋風。", line: "外面是澳洲丹翠的暴雨樹海，房裡暖暖的！{name}，我們窩著聽雨聲吧！" },
  { id: "ecuador", name: "厄瓜多雲霧林", desc: "窗外是厄瓜多雲霧林的樹海深山與大雨，玻璃爬滿雨痕，房裡暖光木屋風。", line: "外面是厄瓜多雲霧林的暴雨樹海，房裡暖暖的！{name}，我們窩著聽雨聲吧！" },
  { id: "georgia", name: "喬治亞高加索", desc: "窗外是喬治亞高加索的樹海深山與大雨，玻璃爬滿雨痕，房裡暖光木屋風。", line: "外面是喬治亞高加索的暴雨樹海，房裡暖暖的！{name}，我們窩著聽雨聲吧！" },
  { id: "hyrcanian", name: "伊朗赫卡尼亞", desc: "窗外是伊朗赫卡尼亞的樹海深山與大雨，玻璃爬滿雨痕，房裡暖光木屋風。", line: "外面是伊朗赫卡尼亞的暴雨樹海，房裡暖暖的！{name}，我們窩著聽雨聲吧！" },
  { id: "ireland", name: "愛爾蘭威克洛", desc: "窗外是愛爾蘭威克洛的樹海深山與大雨，玻璃爬滿雨痕，房裡暖光木屋風。", line: "外面是愛爾蘭威克洛的暴雨樹海，房裡暖暖的！{name}，我們窩著聽雨聲吧！" },
  { id: "kachin", name: "緬甸克欽", desc: "窗外是緬甸克欽的樹海深山與大雨，玻璃爬滿雨痕，房裡暖光木屋風。", line: "外面是緬甸克欽的暴雨樹海，房裡暖暖的！{name}，我們窩著聽雨聲吧！" },
  { id: "khaosok", name: "泰國考索", desc: "窗外是泰國考索的樹海深山與大雨，玻璃爬滿雨痕，房裡暖光木屋風。", line: "外面是泰國考索的暴雨樹海，房裡暖暖的！{name}，我們窩著聽雨聲吧！" },
  { id: "madagascar", name: "馬達加斯加", desc: "窗外是馬達加斯加的樹海深山與大雨，玻璃爬滿雨痕，房裡暖光木屋風。", line: "外面是馬達加斯加的暴雨樹海，房裡暖暖的！{name}，我們窩著聽雨聲吧！" },
  { id: "monteverde", name: "哥斯大黎加雲霧林", desc: "窗外是哥斯大黎加雲霧林的樹海深山與大雨，玻璃爬滿雨痕，房裡暖光木屋風。", line: "外面是哥斯大黎加雲霧林的暴雨樹海，房裡暖暖的！{name}，我們窩著聽雨聲吧！" },
  { id: "papua", name: "巴布亞高地", desc: "窗外是巴布亞高地的樹海深山與大雨，玻璃爬滿雨痕，房裡暖光木屋風。", line: "外面是巴布亞高地的暴雨樹海，房裡暖暖的！{name}，我們窩著聽雨聲吧！" },
  { id: "pontic", name: "土耳其龐蒂克", desc: "窗外是土耳其龐蒂克的樹海深山與大雨，玻璃爬滿雨痕，房裡暖光木屋風。", line: "外面是土耳其龐蒂克的暴雨樹海，房裡暖暖的！{name}，我們窩著聽雨聲吧！" },
  { id: "scotland", name: "蘇格蘭高地", desc: "窗外是蘇格蘭高地的樹海深山與大雨，玻璃爬滿雨痕，房裡暖光木屋風。", line: "外面是蘇格蘭高地的暴雨樹海，房裡暖暖的！{name}，我們窩著聽雨聲吧！" },
  { id: "sierramadre", name: "菲律賓馬德雷", desc: "窗外是菲律賓馬德雷的樹海深山與大雨，玻璃爬滿雨痕，房裡暖光木屋風。", line: "外面是菲律賓馬德雷的暴雨樹海，房裡暖暖的！{name}，我們窩著聽雨聲吧！" },
  { id: "sinharaja", name: "斯里蘭卡辛哈拉加", desc: "窗外是斯里蘭卡辛哈拉加的樹海深山與大雨，玻璃爬滿雨痕，房裡暖光木屋風。", line: "外面是斯里蘭卡辛哈拉加的暴雨樹海，房裡暖暖的！{name}，我們窩著聽雨聲吧！" },
  { id: "sumatra", name: "印尼蘇門答臘", desc: "窗外是印尼蘇門答臘的樹海深山與大雨，玻璃爬滿雨痕，房裡暖光木屋風。", line: "外面是印尼蘇門答臘的暴雨樹海，房裡暖暖的！{name}，我們窩著聽雨聲吧！" },
  { id: "westernghats", name: "印度西高止", desc: "窗外是印度西高止的樹海深山與大雨，玻璃爬滿雨痕，房裡暖光木屋風。", line: "外面是印度西高止的暴雨樹海，房裡暖暖的！{name}，我們窩著聽雨聲吧！" },
  { id: "chiayi", name: "嘉義檜意森活村", desc: "窗外是嘉義檜意森活村的市區郊區風景，房裡是溫馨台式小房：木桌、暖燈與粉色床鋪。", line: "窗外是嘉義檜意森活村耶！{name}，我們一起慢慢逛、慢慢看風景吧！" },
  { id: "chishang", name: "台東池上", desc: "窗外是台東池上的市區郊區風景，房裡是溫馨台式小房：木桌、暖燈與粉色床鋪。", line: "窗外是台東池上耶！{name}，我們一起慢慢逛、慢慢看風景吧！" },
  { id: "cingjing", name: "南投清境", desc: "窗外是南投清境的市區郊區風景，房裡是溫馨台式小房：木桌、暖燈與粉色床鋪。", line: "窗外是南投清境耶！{name}，我們一起慢慢逛、慢慢看風景吧！" },
  { id: "daxi", name: "桃園大溪", desc: "窗外是桃園大溪的市區郊區風景，房裡是溫馨台式小房：木桌、暖燈與粉色床鋪。", line: "窗外是桃園大溪耶！{name}，我們一起慢慢逛、慢慢看風景吧！" },
  { id: "gaomei", name: "台中高美濕地", desc: "窗外是台中高美濕地的市區郊區風景，房裡是溫馨台式小房：木桌、暖燈與粉色床鋪。", line: "窗外是台中高美濕地耶！{name}，我們一起慢慢逛、慢慢看風景吧！" },
  { id: "greenisland", name: "綠島", desc: "窗外是綠島的市區郊區風景，房裡是溫馨台式小房：木桌、暖燈與粉色床鋪。", line: "窗外是綠島耶！{name}，我們一起慢慢逛、慢慢看風景吧！" },
  { id: "hsinchu", name: "新竹南寮", desc: "窗外是新竹南寮的市區郊區風景，房裡是溫馨台式小房：木桌、暖燈與粉色床鋪。", line: "窗外是新竹南寮耶！{name}，我們一起慢慢逛、慢慢看風景吧！" },
  { id: "keelung", name: "基隆正濱漁港", desc: "窗外是基隆正濱漁港的市區郊區風景，房裡是溫馨台式小房：木桌、暖燈與粉色床鋪。", line: "窗外是基隆正濱漁港耶！{name}，我們一起慢慢逛、慢慢看風景吧！" },
  { id: "kinmen", name: "金門", desc: "窗外是金門的市區郊區風景，房裡是溫馨台式小房：木桌、暖燈與粉色床鋪。", line: "窗外是金門耶！{name}，我們一起慢慢逛、慢慢看風景吧！" },
  { id: "lanyu", name: "蘭嶼", desc: "窗外是蘭嶼的市區郊區風景，房裡是溫馨台式小房：木桌、暖燈與粉色床鋪。", line: "窗外是蘭嶼耶！{name}，我們一起慢慢逛、慢慢看風景吧！" },
  { id: "lukang", name: "彰化鹿港", desc: "窗外是彰化鹿港的市區郊區風景，房裡是溫馨台式小房：木桌、暖燈與粉色床鋪。", line: "窗外是彰化鹿港耶！{name}，我們一起慢慢逛、慢慢看風景吧！" },
  { id: "matsu", name: "馬祖芹壁", desc: "窗外是馬祖芹壁的市區郊區風景，房裡是溫馨台式小房：木桌、暖燈與粉色床鋪。", line: "窗外是馬祖芹壁耶！{name}，我們一起慢慢逛、慢慢看風景吧！" },
  { id: "meinong", name: "高雄美濃", desc: "窗外是高雄美濃的市區郊區風景，房裡是溫馨台式小房：木桌、暖燈與粉色床鋪。", line: "窗外是高雄美濃耶！{name}，我們一起慢慢逛、慢慢看風景吧！" },
  { id: "miaoli", name: "苗栗三義龍騰斷橋", desc: "窗外是苗栗三義龍騰斷橋的市區郊區風景，房裡是溫馨台式小房：木桌、暖燈與粉色床鋪。", line: "窗外是苗栗三義龍騰斷橋耶！{name}，我們一起慢慢逛、慢慢看風景吧！" },
  { id: "pingtung", name: "屏東東港", desc: "窗外是屏東東港的市區郊區風景，房裡是溫馨台式小房：木桌、暖燈與粉色床鋪。", line: "窗外是屏東東港耶！{name}，我們一起慢慢逛、慢慢看風景吧！" },
  { id: "tamsui", name: "新北淡水", desc: "窗外是新北淡水的市區郊區風景，房裡是溫馨台式小房：木桌、暖燈與粉色床鋪。", line: "窗外是新北淡水耶！{name}，我們一起慢慢逛、慢慢看風景吧！" },
  { id: "wulai", name: "新北烏來", desc: "窗外是新北烏來的市區郊區風景，房裡是溫馨台式小房：木桌、暖燈與粉色床鋪。", line: "窗外是新北烏來耶！{name}，我們一起慢慢逛、慢慢看風景吧！" },
  { id: "xiaoliuqiu", name: "小琉球", desc: "窗外是小琉球的市區郊區風景，房裡是溫馨台式小房：木桌、暖燈與粉色床鋪。", line: "窗外是小琉球耶！{name}，我們一起慢慢逛、慢慢看風景吧！" },
  { id: "yilan", name: "宜蘭龜山島", desc: "窗外是宜蘭龜山島的市區郊區風景，房裡是溫馨台式小房：木桌、暖燈與粉色床鋪。", line: "窗外是宜蘭龜山島耶！{name}，我們一起慢慢逛、慢慢看風景吧！" },
  { id: "yunlin", name: "雲林北港", desc: "窗外是雲林北港的市區郊區風景，房裡是溫馨台式小房：木桌、暖燈與粉色床鋪。", line: "窗外是雲林北港耶！{name}，我們一起慢慢逛、慢慢看風景吧！" },
];
