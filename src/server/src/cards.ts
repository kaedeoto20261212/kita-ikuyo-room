// 抽卡收藏系統 (2026-12-13, user request): battle wins pay 1~5
// 鑽石；10 鑽石 draws one collectible card. Seven characters from
// 孤獨搖滾 (the four 結束樂團 members + 伊地知星歌 + 廣井菊里 +
// 後藤二里), 15 cards each = 105 cards: R×1, SR×2, SSR×3, UR×4,
// LR×5 per character. Rates R 70% / SR 25% / SSR 4% / UR 0.9% /
// LR 0.1% (uniform within the rarity pool). A duplicate converts to
// 保底碎片 (base R1/SR2/SSR10/UR25/LR100, scaled by how many copies
// of that same card are already held: 100+ copies pays 200% of base,
// 200+ pays 300%, +100% per further 100 copies — 2026-12-13 user
// request); at 1,000 fragments the next
// draw is guaranteed UR or LR (90/10, matching the UR:LR rate
// ratio) and 1,000 fragments are deducted. Cards are pure
// collection — no stats, no effects. Art lives in
// client/src/assets/cards/<id>.webp, framed by rarity in the UI;
// `scene` records what each card's illustration must show.
// 菊里造型（2026-12-13 使用者參考圖修正）：酒紅色短髮齊瀏海
// （下巴至肩長度）、一條側邊麻花辮垂在右肩、紫色眼睛、尖牙
// 笑容、原木色貝斯；不是深色長髮，15 張卡面已依此重製。
// 菊里卡面白邊（2026-12-13 使用者回報）：lr_4/lr_5 上方約
// y6~16 有整條嵌入白帶（不在最邊緣，只掃邊緣會漏）、
// lr_2/lr_3/ssr_1~3 頂端殘留 1~3px 白線，7 張已裁頂修正，
// 15 張複掃（全圖白列/白欄＋頂端放大目視）零殘留。

export type Rarity = "R" | "SR" | "SSR" | "UR" | "LR";

export const CARD_DRAW_COST = 10; // 鑽石 per draw
export const CARD_PITY_FRAGMENTS = 1000;

export interface RarityDef {
  id: Rarity;
  rate: number; // percent
  fragments: number; // duplicate conversion
  quality: number; // art-direction quality score (user spec)
}
export const CARD_RARITIES: RarityDef[] = [
  { id: "R", rate: 70, fragments: 1, quality: 5 },
  { id: "SR", rate: 25, fragments: 2, quality: 15 },
  { id: "SSR", rate: 4, fragments: 10, quality: 40 },
  { id: "UR", rate: 0.9, fragments: 25, quality: 80 },
  { id: "LR", rate: 0.1, fragments: 100, quality: 100 },
];
export const RARITY_ORDER: Rarity[] = ["R", "SR", "SSR", "UR", "LR"];

export interface CardCharacter {
  id: string;
  name: string;
  short: string;
  color: string;
}
export const CARD_CHARACTERS: CardCharacter[] = [
  { id: "kita", name: "喜多郁代", short: "喜多", color: "#e5484d" },
  { id: "bocchi", name: "後藤一里", short: "小孤獨", color: "#d96a9b" },
  { id: "nijika", name: "伊地知虹夏", short: "虹夏", color: "#e8a33d" },
  { id: "ryo", name: "山田涼", short: "涼", color: "#6f9fd8" },
  { id: "seika", name: "伊地知星歌", short: "星歌", color: "#b07d2b" },
  { id: "kikuri", name: "廣井菊里", short: "菊里", color: "#7c5cbf" },
  { id: "futari", name: "後藤二里", short: "二里", color: "#f28bb4" },
];

// [卡名, 風味文, 插圖場景] per card, grouped by rarity in
// R(1) / SR(2) / SSR(3) / UR(4) / LR(5) order.
type CardSeed = [name: string, flavor: string, scene: string];
const SEEDS: Record<string, Record<Rarity, CardSeed[]>> = {
  kita: {
    R: [["放學後的閃亮笑容", "「今天也要閃閃發亮喔！」放學路上的喜多，笑容比夕陽還耀眼。", "放學街道，學校制服背書包揮手，簡單粉彩背景"]],
    SR: [
      ["咖啡廳的草莓聖代", "「這個超好拍的！」草莓聖代和喜多的笑容，是下午茶的最佳組合。", "明亮咖啡廳，私服捧著草莓聖代，窗邊陽光"],
      ["練團室的紅色吉他", "紅色吉他是喜多的夥伴，練團時的專注模樣也閃閃發亮。", "練團室抱紅色電吉他練習，譜架與音箱"],
    ],
    SSR: [
      ["文化祭的舞台中央", "文化祭的舞台中央，喜多的歌聲讓全校都沸騰了！", "學校文化祭舞台，主唱拿麥克風，彩帶與聚光燈"],
      ["夏日祭典的浴衣少女", "浴衣配上蘋果糖，夏日祭典的喜多比煙火還燦爛。", "夏日祭典夜晚，浴衣拿蘋果糖，燈籠與攤位"],
      ["夕陽下的主唱", "夕陽把舞台染成金色，喜多的歌聲乘著晚風傳向遠方。", "戶外舞台黃昏，抱吉他唱歌，金色夕陽"],
    ],
    UR: [
      ["星空演唱會的歌姬", "滿天星斗之下，喜多的歌聲像星光一樣灑落全場。", "星空下大型演唱會，華麗舞台裝，星光粒子"],
      ["櫻花雨中的閃亮氣場", "櫻花紛飛之中，喜多氣場全開——這就是傳說中的閃亮！", "櫻花樹下花瓣紛飛，春裝轉圈，夢幻光暈"],
      ["偶像打歌服・星光閃耀", "星光打歌服登場！喜多就是天生的偶像主唱。", "偶像打歌服在舞台中央，螢光棒海與閃光"],
      ["雨後彩虹的歌聲", "雨停了，彩虹出現了，喜多的歌聲讓天空都放晴。", "雨後街道彩虹，抱吉他仰望天空，清新光線"],
    ],
    LR: [
      ["傳說的安可曲", "安可聲浪中響起的最後一曲，將成為結束樂團的傳說。", "滿場演唱會安可，彩帶金雨，戲劇性聚光燈"],
      ["閃閃發亮的喜多氣場・全開", "喜多氣場全開！閃亮到連太陽都要戴墨鏡了！", "放射狀閃亮光芒與星星特效，元氣跳躍姿勢"],
      ["東京巨蛋的星光主唱", "站上夢想的巨蛋舞台，喜多的歌聲響徹五萬人的心。", "巨蛋級舞台，華麗禮服式舞台裝，雷射光束"],
      ["黎明前的最後一首歌", "黎明將至，唱完這首歌，我們一起迎接新的明天。", "黎明前舞台，天空漸亮，抱吉他深情演唱"],
      ["永遠閃亮的北極星", "無論在哪裡，喜多都是指引大家的北極星，永遠閃亮。", "夜空北極星光芒，星空禮服，極光與星塵"],
    ],
  },
  bocchi: {
    R: [["壁櫥裡的吉他英雄", "「這裡最安心了……」壁櫥是小孤獨的秘密基地，也是吉他英雄的誕生地。", "壁櫥裡抱吉他，粉紅運動外套，簡單背景"]],
    SR: [
      ["芒果箱的勇氣", "戴上芒果箱，勇氣就來了！……大概吧。", "頭戴紙箱（挖洞）抱吉他，練團室角落"],
      ["深夜的作詞筆記", "深夜的筆記本裡，藏著小孤獨最真實的心聲。", "深夜書桌寫筆記，檯燈暖光，吉他靠在旁邊"],
    ],
    SSR: [
      ["第一次站上舞台", "雙腿發抖也要彈下去——這是小孤獨的第一步。", "Live House舞台抱吉他，緊張但堅定，聚光燈"],
      ["下北澤的街頭彈唱", "下北澤的街角，吉他聲吸引了路人的目光。", "下北澤街道彈吉他，古著店與行人背景"],
      ["文化祭的吉他獨奏", "文化祭的吉他獨奏，全場屏息——這就是吉他英雄！", "文化祭舞台吉他獨奏，速度線與燈光特效"],
    ],
    UR: [
      ["星空下的獨奏", "星空之下，只有吉他聲和小孤獨的心跳。", "屋頂星空下獨奏，銀河與流星，夢幻氛圍"],
      ["破繭而出的旋律", "從陰角的繭裡破繭而出，旋律飛向廣闊的天空。", "光之蝴蝶與音符環繞，抱吉他仰望天空"],
      ["滿場掌聲的安可", "掌聲如雷！小孤獨紅著臉，還是彈完了安可曲。", "滿場觀眾掌聲，舞台中央抱吉他鞠躬，彩帶"],
      ["雨天窗邊的即興", "雨聲是最好的伴奏，窗邊的即興演奏只屬於今天。", "雨天窗邊彈吉他，窗上雨滴，溫暖室內光"],
    ],
    LR: [
      ["吉他英雄的傳說", "網路上的吉他英雄，終於在現實中綻放光芒。", "傳說級舞台，吉他獨奏，光芒四射與音符風暴"],
      ["陰角的光芒", "就算是陰角，也能發出屬於自己的光芒。", "黑暗中一束光照亮抱吉他的身影，戲劇對比"],
      ["全場起立的吉他獨奏", "全場起立鼓掌！這一刻，孤獨搖滾震撼了所有人。", "全場起立，舞台吉他獨奏，金色光雨"],
      ["夢想成真的舞台", "曾經只敢在壁櫥裡想像的舞台，如今就在腳下。", "夢幻大舞台，華麗演出服，煙火與星光"],
      ["孤獨搖滾的心臟", "結束樂團的心臟，就是小孤獨的吉他聲。", "心臟形光芒與音符，抱吉他閉眼沉浸演奏"],
    ],
  },
  nijika: {
    R: [["STARRY的元氣鼓手", "「大家，早安！」虹夏的元氣是結束樂團的開機音樂。", "一手舉鼓棒一手揮手，簡單明亮黃色背景（2026-12-13 重製：舊圖多一隻手）"]],
    SR: [
      ["打工少女的笑容", "在STARRY打工的虹夏，笑容是店裡的招牌。", "Live House吧檯圍裙，端著飲料微笑"],
      ["練團後的飯糰", "練團後的飯糰最好吃！虹夏的手作飯糰是團員的寶物。", "練團室休息，捧著飯糰，鼓組在身後"],
    ],
    SSR: [
      ["鼓棒飛舞的舞台", "鼓棒在空中畫出弧線，虹夏的節奏帶動全場！", "舞台打鼓，鼓棒殘影，聚光燈與汗水光芒"],
      ["夏日海邊的鼓手", "海邊的虹夏活力全開，連海浪都跟著打拍子。", "夏日海邊防曬外套，拿鼓棒敲沙灘鼓，藍天"],
      ["生日驚喜派對", "生日驚喜大成功！虹夏的笑容比蛋糕上的蠟燭還亮。", "生日派對蛋糕與氣球，驚喜開心表情"],
    ],
    UR: [
      ["夢想的節奏", "虹夏敲出的每一個節奏，都在朝夢想前進。", "夢幻舞台打鼓，音符與光粒環繞鼓組"],
      ["星光鼓組的女王", "星光鼓組前，虹夏就是節奏的女王。", "華麗鼓組與星光背景，女王般自信姿勢"],
      ["夕陽天台的約定", "天台夕陽下，虹夏和大家約定要一起站上大舞台。", "學校天台夕陽，拿鼓棒望向遠方，晚風"],
      ["全員集合的號令", "「全員集合！」虹夏一聲令下，結束樂團立刻就位。", "練團室中央舉鼓棒號令，元氣領導姿勢"],
    ],
    LR: [
      ["結束樂團的太陽", "虹夏就是結束樂團的太陽，照亮每個人的夢想。", "太陽光芒背景，舞台打鼓，燦爛笑容"],
      ["傳說的鼓聲", "傳說中的鼓聲響起，整個下北澤都為之震動。", "傳說級舞台，鼓聲衝擊波特效，金色光芒"],
      ["夢想成真的那一夜", "夢想成真的那一夜，虹夏哭著笑著敲完最後一曲。", "大舞台夜晚，感動落淚打鼓，星光與彩帶"],
      ["閃耀的節奏之心", "節奏就是虹夏的心跳，閃耀而堅定。", "心形節奏光波，華麗演出服打鼓"],
      ["我們的樂團・永遠", "「我們的樂團，要一直走下去喔！」虹夏的約定，永遠有效。", "夕陽舞台舉鼓棒，溫暖金光，堅定笑容"],
    ],
  },
  ryo: {
    R: [["冷淡帥氣的貝斯手", "「……嗯。」涼的酷，是不需要解釋的。", "抱藍色貝斯，冷淡表情，簡單背景"]],
    SR: [
      ["二手樂器店的邂逅", "在二手樂器店與命運的貝斯相遇，涼的眼睛亮了。", "二手樂器店抱貝斯，牆上掛滿吉他貝斯"],
      ["深夜作曲的靈感", "深夜的靈感最珍貴，涼的作曲筆記本從不離身。", "深夜房間寫譜，貝斯靠在身邊，檯燈光"],
    ],
    SSR: [
      ["貝斯獨奏的舞台", "貝斯獨奏響起，全場的目光都被涼吸走了。", "舞台貝斯獨奏，藍色聚光燈，酷帥姿勢"],
      ["拉麵店的滿足臉", "吃到好吃的拉麵，涼難得露出滿足的表情。", "拉麵店吃拉麵，滿足微笑，蒸氣裊裊"],
      ["酷酷的街頭時尚", "下北澤街頭，涼的穿搭永遠走在流行前面。", "下北澤街道時尚穿搭，背貝斯包走路"],
    ],
    UR: [
      ["月光下的貝斯手", "月光之下，涼的貝斯聲像夜風一樣自由。", "月夜屋頂彈貝斯，滿月與星空，藍色調"],
      ["即興貝斯的魔法", "即興演奏的涼，手指在琴弦上施展魔法。", "舞台即興貝斯，音符光流環繞，專注表情"],
      ["雪夜的旋律", "雪夜裡的旋律清冷而美麗，就像涼本人一樣。", "雪夜街道抱貝斯，雪花紛飛，圍巾大衣"],
      ["王者風範的低音", "低音一響，王者登場。涼的貝斯就是有這種氣場。", "華麗舞台，王者般站姿彈貝斯，金藍光芒"],
    ],
    LR: [
      ["傳說的貝斯之神", "傳說中的貝斯之神降臨，低音震撼整個會場。", "傳說級舞台，貝斯光芒四射，衝擊波特效"],
      ["孤高的藝術家", "孤高而自由，涼的音樂只為自己而奏。", "懸崖邊夕陽彈貝斯，孤高背影，戲劇天空"],
      ["全場沸騰的低音炮", "低音炮一出，全場沸騰！這就是山田涼的實力。", "滿場沸騰，貝斯低音波紋特效，雷射光"],
      ["星空下的獨行者", "星空下的獨行者，背著貝斯走向未知的明天。", "星空荒野背貝斯獨行，銀河橫跨天際"],
      ["永遠的酷・山田涼", "無論何時何地，山田涼永遠是最酷的那一個。", "極光背景，華麗演出服彈貝斯，冷艷氣場"],
    ],
  },
  seika: {
    R: [["STARRY的店長", "「歡迎光臨STARRY。」星歌店長今天也鎮守櫃檯。", "Live House櫃檯，長金髮，簡單背景"]],
    SR: [
      ["吧檯後的調音師", "吧檯後的星歌，耳朵比任何音響設備都敏銳。", "吧檯後擦杯子，音響設備與燈光背景"],
      ["姊姊的碎碎念", "「虹夏，記得吃飯！」星歌的碎碎念是姊姊的愛。", "店內叉腰碎碎念，傲嬌表情，溫暖光線"],
    ],
    SSR: [
      ["Live House的守護者", "STARRY的守護者星歌，守護著每個年輕樂團的夢想。", "Live House門口叉腰站立，招牌燈光"],
      ["慶功宴的主持人", "慶功宴上，星歌舉杯的模樣帥氣十足。", "慶功宴舉杯，餐桌與彩帶，開朗笑容"],
      ["妹妹的應援團長", "嘴上不說，心裡比誰都支持妹妹——這就是星歌。", "觀眾席抱臂看舞台，悄悄微笑，應援扇"],
    ],
    UR: [
      ["下北澤的夜女王", "下北澤的夜晚，星歌就是這條街的女王。", "下北澤夜街，時尚大衣，霓虹燈光"],
      ["音響室的魔法師", "調音台前的星歌，像魔法師一樣操控聲音。", "音響控制室，調音台燈光，專注側臉"],
      ["傳說樂團的推手", "無數傳說樂團的起點，都有星歌在背後推一把。", "後台走廊，海報牆，抱臂自信微笑"],
      ["星光下的姊姊", "星光之下，星歌的溫柔只給最親近的人看。", "星空下露台，柔和表情，星光粒子"],
    ],
    LR: [
      ["STARRY的傳說", "STARRY的傳說，就是伊地知星歌本人。", "傳說級Live House舞台前，華麗光芒，女王氣場"],
      ["夢想的守門人", "夢想的守門人星歌，為所有追夢者敞開大門。", "發光的大門前站立，光芒從門後湧出"],
      ["全場敬禮的店長", "演出結束，全場向星歌店長敬禮致謝。", "滿場觀眾，舞台前接受掌聲，感動微笑"],
      ["閃耀的幕後之星", "幕後之星的光芒，不輸給舞台上的任何人。", "聚光燈下的幕後身影，星塵環繞，華麗服裝"],
      ["結束樂團的第二個家", "STARRY是結束樂團的第二個家，星歌是大家的姊姊。", "溫暖的店內全景感，吧檯前溫柔笑容，金光"],
    ],
  },
  kikuri: {
    R: [["SICK HACK的貝斯手", "「喲，小鬼們！」菊里前輩登場，氣場十足。", "抱貝斯豪邁站姿，酒紅短髮齊瀏海、側邊麻花辮、紫眼尖牙笑，簡單紫色背景"]],
    SR: [
      ["下北澤的夜行者", "下北澤的夜晚是菊里的主場，自由自在。", "下北澤夜街背貝斯，霓虹與街燈"],
      ["前輩的即興演奏", "菊里的即興演奏，連本人都不知道下一秒會彈什麼。", "小舞台即興彈貝斯，陶醉表情，暖色燈光"],
    ],
    SSR: [
      ["街頭Live的傳說", "街頭Live的傳說菊里，一開口就聚集人潮。", "街頭演出抱貝斯唱歌，圍觀人群，夕陽"],
      ["夜市的豪邁笑聲", "夜市裡菊里的笑聲最響亮，豪邁又爽朗。", "夜市攤位前大笑，拿著小吃，燈籠光"],
      ["自由奔放的舞台", "自由奔放的舞台表現，這就是廣井菊里的搖滾。", "舞台跳躍彈貝斯，側邊麻花辮飛揚，彩色燈光"],
    ],
    UR: [
      ["月夜的貝斯女王", "月夜之下，菊里是貝斯的女王，君臨下北澤。", "滿月背景，華麗舞台裝彈貝斯，紫色光芒"],
      ["搖滾前輩的風範", "搖滾前輩的風範，就是把後輩當成真正的對手。", "後台走廊抱貝斯，帥氣回眸，海報背景"],
      ["星空下的即興之夜", "星空下的即興之夜，菊里的貝斯聲傳遍整個小鎮。", "星空下戶外舞台即興，流星與音符"],
      ["不羈的旋律", "不羈的旋律，不羈的人生，菊里永遠自由。", "懸崖海邊彈貝斯，海風吹起麻花辮，戲劇天空"],
    ],
    LR: [
      ["傳說的搖滾前輩", "傳說的搖滾前輩菊里，她的舞台無人能及。", "傳說級舞台，貝斯光芒，衝擊波與彩帶"],
      ["下北澤的自由之魂", "下北澤的自由之魂，就是廣井菊里。", "下北澤全景夜空，屋頂彈貝斯，城市燈火"],
      ["全場狂熱的貝斯獨奏", "貝斯獨奏讓全場狂熱，這就是菊里的實力！", "滿場狂熱，貝斯獨奏，雷射與火焰特效"],
      ["夜空中最亮的星", "夜空中最亮的星，是菊里貝斯上的反光。", "星空銀河，華麗演出服彈貝斯，星塵環繞"],
      ["永遠自由的菊里", "無論幾歲，菊里永遠自由，永遠搖滾。", "極光與星空，張開雙臂抱貝斯，自由笑容"],
    ],
  },
  futari: {
    R: [["元氣滿滿的小妹妹", "「姊姊～！」二里的元氣，是後藤家的太陽。", "粉髮小女孩揮手，日常服裝，簡單背景"]],
    SR: [
      ["和吉米亨散步", "和柴犬吉米亨散步，是二里每天最期待的事。", "公園牽柴犬散步，綠樹與陽光"],
      ["公園的盪鞦韆", "盪鞦韆盪到最高點，二里的笑聲傳遍公園。", "公園盪鞦韆，藍天白雲，開心大笑"],
    ],
    SSR: [
      ["姊姊的應援團", "「姊姊加油！」二里的應援比任何螢光棒都亮。", "觀眾席舉應援扇，興奮跳躍，舞台燈光背景"],
      ["夏日祭典的小攤販", "夏日祭典上，二里幫忙顧攤，認真又可愛。", "祭典攤位浴衣，拿棉花糖，燈籠背景"],
      ["學校的才藝表演", "學校才藝表演，二里的小小舞台大成功！", "學校舞台表演，星星裝飾，聚光燈"],
    ],
    UR: [
      ["星空下的許願", "對著流星許願：「希望姊姊的樂團大紅大紫！」", "星空下雙手合十許願，流星劃過，夢幻光"],
      ["彩虹橋的冒險", "彩虹橋的另一端有什麼呢？二里的大冒險開始了！", "彩虹橋上奔跑，雲朵與星星，童話氛圍"],
      ["櫻花樹下的野餐", "櫻花樹下野餐，二里和吉米亨分享三明治。", "櫻花樹下野餐墊，柴犬在旁，花瓣紛飛"],
      ["小小音樂家", "抱著小吉他，二里也是小小音樂家了！", "抱兒童吉他演奏，音符環繞，溫暖室內"],
    ],
    LR: [
      ["未來的大明星", "未來的舞台上，一定有二里的位置！", "夢幻大舞台，小禮服，星光與彩帶"],
      ["閃閃發亮的笑容", "二里的笑容閃閃發亮，連姊姊都被治癒了。", "放射狀閃亮光芒，燦爛笑容，星星特效"],
      ["夢想的舞台初體驗", "站上夢想的舞台，二里的眼睛比星星還亮。", "大舞台初體驗，華麗燈光，興奮揮手"],
      ["全家人的寶貝", "二里是全家人的寶貝，也是姊姊的驕傲。", "溫暖客廳抱柴犬，家人氛圍，金色暖光"],
      ["明日之星・二里", "明日之星二里，閃亮登場！敬請期待她的未來。", "星空禮服，北極星光芒，極光與星塵"],
    ],
  },
};

export interface CardDef {
  id: string;
  characterId: string;
  character: string;
  rarity: Rarity;
  name: string;
  flavor: string;
  scene: string;
}

export const CARDS: CardDef[] = CARD_CHARACTERS.flatMap((ch) =>
  RARITY_ORDER.flatMap((rarity) =>
    (SEEDS[ch.id]?.[rarity] ?? []).map(([name, flavor, scene], i) => ({
      id: `${ch.id}_${rarity.toLowerCase()}_${i + 1}`,
      characterId: ch.id,
      character: ch.name,
      rarity,
      name,
      flavor,
      scene,
    })),
  ),
);

export function rarityDef(rarity: Rarity): RarityDef {
  return CARD_RARITIES.find((r) => r.id === rarity) ?? CARD_RARITIES[0]!;
}

// One draw: rarity by rate (or the pity guarantee: UR 90% / LR 10%,
// the UR:LR rate ratio), then uniform within that rarity's pool
// across all seven characters.
export function drawCardDef(rand: () => number, pity: boolean): CardDef {
  let rarity: Rarity;
  if (pity) {
    rarity = rand() < 0.9 ? "UR" : "LR";
  } else {
    const roll = rand() * 100;
    let acc = 0;
    rarity = "R";
    for (const r of CARD_RARITIES) {
      acc += r.rate;
      if (roll < acc) {
        rarity = r.id;
        break;
      }
    }
  }
  const pool = CARDS.filter((c) => c.rarity === rarity);
  return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))] ??
    CARDS[0]!;
}

// Duplicate-fragment multiplier from copies of the same card held
// BEFORE this draw: under 100 copies pays the base value (100%),
// 100-199 pays 200%, 200-299 pays 300%, and so on (+100% per 100
// copies, no cap). E.g. an R card already held 100 times converts
// a duplicate to 1 x 200% = 2 fragments; at 200 copies, 1 x 300% = 3.
export function duplicateFragmentMultiplier(ownedBefore: number): number {
  return 1 + Math.floor(Math.max(0, ownedBefore) / 100);
}

export interface DrawSettlement {
  isNew: boolean;
  ownedCount: number; // copies held after this draw
  fragmentsGain: number; // duplicate conversion (0 for a new card)
  fragmentsBase: number; // rarity base value before the multiplier
  fragmentsMultiplier: number; // 1 = 100%, 2 = 200%, ... (0 if new)
  fragmentsAfter: number;
  pityTriggered: boolean;
}

// Settle one drawn card against the collection: a pity draw first
// spends 1,000 fragments, then a duplicate adds its conversion
// value back. The card itself is always kept (count increments).
export function settleCardDraw(
  owned: Record<string, number>,
  fragments: number,
  card: CardDef,
  pity: boolean,
): DrawSettlement {
  const before = owned[card.id] ?? 0;
  const isNew = before === 0;
  const fragmentsBase = rarityDef(card.rarity).fragments;
  const fragmentsMultiplier = isNew
    ? 0
    : duplicateFragmentMultiplier(before);
  const fragmentsGain = fragmentsBase * fragmentsMultiplier;
  const fragmentsAfter =
    fragments - (pity ? CARD_PITY_FRAGMENTS : 0) + fragmentsGain;
  return {
    isNew,
    ownedCount: before + 1,
    fragmentsGain,
    fragmentsBase,
    fragmentsMultiplier,
    fragmentsAfter,
    pityTriggered: pity,
  };
}

export function parseOwnedCards(raw: string | null): Record<string, number> {
  if (!raw) return {};
  try {
    const v: unknown = JSON.parse(raw);
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    const out: Record<string, number> = {};
    for (const [k, n] of Object.entries(v as Record<string, unknown>)) {
      if (typeof n === "number" && n > 0) out[k] = Math.floor(n);
    }
    return out;
  } catch {
    return {};
  }
}
