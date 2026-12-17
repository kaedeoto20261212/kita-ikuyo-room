// World festivals + special activities expansion (2026-12-13, user
// request): gacha pool grows by 108 events — 各國節日 54 (18 festivals
// x 3 variants: 參加篇/體驗篇/美食篇） and 特殊活動 54 (18 special
// activities x 3 variants), from Taiwan's Dragon Boat Festival
// (dragon-boat racing + riverside barbecue), Mid-Autumn barbecue,
// Lunar New Year market, Lantern Festival and Mazu pilgrimage to
// Thailand's Songkran and Bangkok EDM festival, India's Diwali and
// Holi, Rio Carnival, Spain's La Tomatina, Mexico's Day of the Dead,
// Munich Oktoberfest (lemonade and pretzels, no alcohol), music
// festivals, balloon/fireworks/ice/light festivals and more. Each
// scene has one dedicated illustration (assets/ev/fest_<slug>.webp,
// act_<slug>.webp) drawn from the user's 2D reference: the members in
// the art, their festival clothing and actions, and the local scenery
// match the narration (Ryo always short blue hair; yukata worn
// correctly with a wide obi to the ankles). Dialogue is composed from
// per-member voice fragments filled with each scene's own detail,
// activities and food, so every line names its own festival. Both
// categories collect into the album and send postcards （回憶）; the
// music-festival activities grow 樂團/唱功 and reputation like other
// concert events (see MUSIC_ACTIVITY_SLUGS + actions.ts).

import type { ExtraEvent } from "./events-extra";

const SPEAKER_OF: Record<string, string> = {
  喜多: "喜多郁代",
  小孤獨: "後藤一里",
  虹夏: "伊地知虹夏",
  涼: "山田涼",
};

function hash(s: string): number {
  let h = 11;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 100003;
  return h;
}
function pickBy<T>(seed: number, arr: readonly T[]): T {
  return arr[seed % arr.length] ?? arr[0]!;
}
function fill(tpl: string, vars: Record<string, string>): string {
  return tpl.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? "");
}
function dialogueFor(
  members: string[],
  vars: Record<string, string>,
  seed: number,
  pools: Record<string, string[]>,
): string {
  return members
    .map((m, i) => `${m}：「${fill(pickBy(seed + i * 19, pools[m] ?? pools["喜多"]!), vars)}」`)
    .join("\n");
}
function speakerOf(members: string[]): string {
  return members.length === 1
    ? (SPEAKER_OF[members[0]!] ?? "喜多郁代")
    : "結束樂團";
}

// [slug, label, detail, act1, act2, food, members]
type SceneRow = [string, string, string, string, string, string, string];

const FESTIVALS: SceneRow[] = [
  ["tw_dragonboat", "台灣・端午節龍舟賽", "龍舟鼓聲咚咚咚，河岸邊烤肉香和粽葉香一起飄過來", "划龍舟競渡奪旗", "在河岸邊烤肉同樂", "粽子和河岸烤肉", "喜多,小孤獨,虹夏,涼"],
  ["tw_midautumn", "台灣・中秋節烤肉賞月", "圓圓的月亮掛在屋頂上，烤肉架的炭火滋滋作響", "邊烤肉邊賞月", "提燈籠在巷子裡散步", "月餅和柚子", "喜多,小孤獨,虹夏,涼"],
  ["tw_lunarnewyear", "台灣・春節年貨大街", "大稻埕的紅燈籠一串串，年貨攤的糖果堆得像小山", "逛年貨大街挑伴手禮", "寫春聯貼福字", "糖葫蘆和年糕", "喜多,虹夏,涼"],
  ["tw_lantern", "台灣・元宵燈會", "主燈的光芒照亮整個夜空，手提燈籠在人群裡一閃一閃", "提著燈籠逛燈會", "猜燈謎拿小禮物", "熱呼呼的湯圓", "喜多,小孤獨,虹夏,涼"],
  ["tw_mazu", "台灣・大甲媽祖遶境", "鑼鼓聲和鞭炮聲交織，進香隊伍的旗幟在街道上綿延", "跟著遶境隊伍走一段路", "在路邊攤位吃點心補給", "大甲奶油酥餅", "喜多,虹夏"],
  ["jp_sakura", "日本・櫻花祭花見", "櫻花瓣像雪一樣飄落，野餐墊上鋪滿了粉紅色的春天", "在櫻花樹下花見野餐", "傍晚賞夜櫻點燈", "櫻餅和三色糰子", "喜多,小孤獨"],
  ["jp_matsuri", "日本・夏日祭典", "屋台的燈光和太鼓聲熱鬧非凡，煙火在夜空綻放", "穿浴衣逛屋台撈金魚", "在河邊看煙火大會", "章魚燒和刨冰", "喜多,小孤獨,虹夏,涼"],
  ["jp_snow", "日本・札幌雪祭", "巨大的雪雕城堡立在大通公園，雪花在燈光裡閃閃發亮", "看雪雕和冰雕作品", "玩雪滑梯和堆雪人", "札幌味噌拉麵和烤玉米", "喜多,虹夏"],
  ["th_songkran", "泰國・潑水節", "水花在陽光下閃閃發亮，整條街都是笑聲和水槍大戰", "拿水槍潑水同樂", "逛潑水節市集挑花襯衫", "芒果糯米飯", "喜多,小孤獨,涼"],
  ["in_diwali", "印度・排燈節", "一排排小油燈把夜晚點亮，彩色粉末畫的圖案在門口綻放", "點油燈祈福", "用彩粉畫蘭果麗圖案", "印度甜點拉杜", "喜多,虹夏,涼"],
  ["br_carnival", "巴西・里約嘉年華", "森巴鼓聲震天，羽毛頭飾和亮片裙在陽光下閃成一片彩虹", "跟著森巴隊伍遊行跳舞", "打森巴鼓搖沙鈴", "巴西莓果碗", "喜多,小孤獨,虹夏,涼"],
  ["es_tomatina", "西班牙・番茄節", "整條街道變成紅色的番茄海，大家戴著護目鏡笑成一團", "參加番茄大戰", "戰後沖水清洗同樂", "西班牙海鮮燉飯", "喜多,小孤獨,涼"],
  ["mx_diademuertos", "墨西哥・亡靈節", "萬壽菊的花瓣鋪成金色小路，燭光在祭壇上溫柔搖曳", "佈置祭壇獻上萬壽菊", "看亡靈節遊行花車", "亡靈麵包", "喜多,小孤獨,虹夏,涼"],
  ["de_oktoberfest", "德國・慕尼黑啤酒節", "藍白旗幟和摩天輪下，銅管樂隊的音樂讓整座廣場都在搖擺", "逛啤酒節市集坐摩天輪", "聽銅管樂隊演奏跳舞", "德國椒鹽捲餅和香腸配檸檬汽水", "喜多,虹夏,涼"],
  ["vn_tet", "越南・春節花市", "桃花和金桔盆栽排滿街道，穿奧黛的人們笑著挑花", "逛春節花市挑桃花", "學包越南粽子", "越南粽子和蜜餞", "小孤獨,涼"],
  ["us_july4", "美國・獨立日煙火野餐", "星條旗在微風裡飄揚，煙火在湖面上空一朵朵綻放", "在草地上野餐看煙火", "揮仙女棒畫光圈拍照", "熱狗和蘋果派", "喜多,小孤獨,虹夏,涼"],
  ["nl_tulip", "荷蘭・鬱金香節", "紅黃粉的鬱金香花田一望無際，風車在花海盡頭慢慢轉", "在鬱金香花田拍照", "騎腳踏車逛花田小路", "荷蘭煎餅", "喜多,小孤獨,虹夏"],
  ["kr_lantern", "韓國・首爾燃燈會", "蓮花燈的隊伍照亮清溪川，夜空被溫柔的燈光染成金色", "提蓮花燈參加遊行", "寫祈願卡掛上燈塔", "韓式松餅年糕", "喜多,虹夏"],
];

const ACTIVITIES: SceneRow[] = [
  ["th_edm", "泰國・曼谷電音節", "DJ 台的雷射光束劃破夜空，重低音震得地板都在跳", "跟著電音節奏跳舞揮螢光棒", "戴耳機聽 DJ 現場刷碟", "泰式炒河粉和椰子冰淇淋", "喜多,小孤獨,虹夏,涼"],
  ["tw_megaport", "台灣・高雄大港開唱", "港邊舞台的海風吹著旗幟，吉他聲和歡呼聲一起衝上天", "在港邊舞台前跟著音樂跳", "逛音樂祭市集買周邊", "高雄海鮮和木瓜牛奶", "喜多,小孤獨,虹夏,涼"],
  ["jp_fujirock", "日本・富士搖滾音樂祭", "森林裡的舞台被綠意包圍，山風把歌聲吹向雲端", "在森林舞台前聽搖滾樂團", "搭纜車上山看音樂祭全景", "音樂祭咖哩飯", "喜多,小孤獨,虹夏"],
  ["uk_glastonbury", "英國・草地音樂祭", "帳篷和旗幟鋪滿綠色山丘，主舞台的燈光像星星落在草地上", "穿雨靴在草地上聽音樂", "逛音樂祭營地和市集", "英式炸魚薯條", "喜多,小孤獨,虹夏"],
  ["kr_kpop", "韓國・首爾 K-POP 音樂祭", "應援手燈匯成一片光海，舞台上的舞步整齊得像鼓點", "揮應援手燈跟著喊應援", "學 K-POP 舞蹈動作", "韓式炸雞和辣炒年糕", "喜多,虹夏"],
  ["tw_balloon", "台灣・台東熱氣球嘉年華", "清晨的鹿野高台上，彩色熱氣球一顆顆升上粉紅色的天空", "看熱氣球升空拍照", "搭繫留熱氣球升空看縱谷", "鹿野紅烏龍茶和釋迦冰淇淋", "喜多,小孤獨,虹夏,涼"],
  ["tw_penghu_fireworks", "台灣・澎湖海上花火節", "煙火在海面上空綻放，倒影和浪花一起閃閃發亮", "在海邊看海上煙火", "逛花火節市集吃小吃", "澎湖黑糖糕和仙人掌冰", "喜多,小孤獨"],
  ["ca_winterlude", "加拿大・渥太華冰雪節", "冰雕在陽光下像水晶一樣透明，運河冰道上全是溜冰的人", "看冰雕比賽作品", "在運河冰道上溜冰", "楓糖太妃糖和熱可可", "喜多,虹夏,涼"],
  ["au_vivid", "澳洲・雪梨繽紛燈光節", "歌劇院的白帆被彩色燈光投影染成流動的畫布", "看歌劇院燈光投影秀", "沿港灣散步看燈光裝置", "澳洲肉派和扁白咖啡", "喜多,小孤獨,虹夏,涼"],
  ["tw_sand", "台灣・福隆沙雕藝術季", "沙灘上立著一座座精緻沙雕城堡，海浪在旁邊輕輕拍打", "看沙雕作品拍照", "堆自己的小沙堡", "福隆便當和石花凍", "喜多,小孤獨,涼"],
  ["id_kite", "印尼・峇里島風箏節", "巨大的傳統風箏在海風裡升空，鼓聲和歡呼聲此起彼落", "放傳統大風箏", "看風箏隊伍競賽遊行", "峇里島沙嗲和椰子水", "喜多,虹夏"],
  ["us_marathon", "美國・紐約馬拉松應援", "跑者像河流一樣穿過街道，路邊的加油聲和鈴鐺聲響成一片", "在路邊舉牌為跑者應援", "到終點迎接跑者歡呼", "紐約貝果和熱咖啡", "喜多,小孤獨,虹夏,涼"],
  ["au_surf", "澳洲・黃金海岸衝浪嘉年華", "浪花一波波捲上沙灘，彩色衝浪板排在救生塔旁邊", "學衝浪站上浪板", "看衝浪比賽為選手歡呼", "澳洲漢堡和芒果冰沙", "喜多,涼"],
  ["ch_ski", "瑞士・阿爾卑斯滑雪節", "纜車在雪山間穿梭，滑雪道像白色緞帶鋪向山下小鎮", "滑雪下山看雪景", "搭纜車上山頂觀景", "瑞士起司火鍋和熱巧克力", "喜多,小孤獨,虹夏,涼"],
  ["nz_stargazing", "紐西蘭・蒂卡波觀星節", "銀河橫跨湖面上空，星星多到像撒了一把鑽石", "躺在湖邊看銀河", "用望遠鏡找南十字星", "紐西蘭羊肉派和熱茶", "喜多,小孤獨"],
  ["in_holi", "印度・侯麗節色彩大戰", "彩色粉末在空中飛舞，每個人都變成行走的彩虹", "互相灑彩粉同樂", "跟著鼓聲跳舞慶祝春天", "印度甜點和芒果拉昔", "喜多,小孤獨,虹夏,涼"],
  ["fr_fashionweek", "法國・巴黎時裝週", "伸展台的燈光閃閃發亮，艾菲爾鐵塔在窗外當背景", "看時裝秀學台步", "逛時裝週快閃店挑配件", "巴黎可頌和馬卡龍", "喜多,虹夏,涼"],
  ["jp_awadance", "日本・德島阿波舞祭", "連隊的舞者踩著輕快步伐，太鼓和三味線的節奏讓街道都在跳舞", "穿法被跟著連隊跳阿波舞", "在路邊看阿波舞遊行", "德島拉麵和鳴門金時地瓜甜點", "喜多,小孤獨,虹夏,涼"],
];

// Music-festival activities: completing one grows 樂團/唱功 and adds
// reputation, like the tour/concert events.
export const MUSIC_ACTIVITY_SLUGS = new Set([
  "th_edm",
  "tw_megaport",
  "jp_fujirock",
  "uk_glastonbury",
  "kr_kpop",
]);

const LINES: Record<string, string[]>[] = [
  { // 參加篇
    喜多: [
      "{name}，我們來參加{label}了！{detail}，閃閃發亮到眼睛都睜不開！",
      "哇——{label}比想像中還熱鬧！{detail}，快一起{act1}！",
      "{label}開幕啦！{detail}，喜多氣場全開，今天要玩個痛快！",
      "第一次參加{label}！{detail}，這一頁要寫進旅行筆記的最前面！",
    ],
    小孤獨: [
      "{label}……人、人好多，但{detail}，好漂亮……",
      "嗚、嗚哇，{label}好熱鬧……{detail}，心跳跟鼓聲一樣快……",
      "{detail}……這種氣氛，好像新歌的副歌……",
    ],
    虹夏: [
      "{label}到啦！{detail}，大家先集合拍照，別走散喔！",
      "行程表完美！{label}的{detail}，比預期還棒，先{act1}吧！",
      "結束樂團的{label}之旅，正式開始！{detail}！",
    ],
    涼: [
      "……{label}。{detail}。……不錯。",
      "……{detail}。適合寫一首低音很沉的歌。",
      "……到了。{label}的空氣，聞起來很熱鬧。……喜歡。",
    ],
  },
  { // 體驗篇
    喜多: [
      "{label}體驗時間！我們來{act2}，{name}也一起來嘛！",
      "光看不過癮！在{label}{act2}，閃閃發亮的回憶又多一個！",
      "{detail}，這種時候就是要{act2}，喜多氣場全開啦！",
    ],
    小孤獨: [
      "要、要{act2}嗎……有點緊張，但……想試試看……",
      "{label}的體驗……{act2}的時候，手都在抖，但好開心……",
      "跟、跟大家一起{act2}，好像沒那麼可怕了……",
    ],
    虹夏: [
      "體驗行程開始！{label}就是要{act2}才算來過！",
      "大家跟上，{act2}的時間到啦，{detail}，氣氛剛剛好！",
      "{label}的精華就是{act2}，{name}準備好相機了嗎？",
    ],
    涼: [
      "……{act2}。然後吃飯。這是約定。",
      "……{label}，體驗一下。……意外地好玩。",
      "……{detail}。{act2}，不錯。",
    ],
  },
  { // 美食篇
    喜多: [
      "來{label}就是要吃{food}！{name}，節慶就是要這樣閃閃發亮地吃！",
      "{food}上桌啦！在{label}吃這個，幸福感直接爆表！",
      "美食巡禮到{label}！{food}的香氣，喜多氣場都餓了！",
    ],
    小孤獨: [
      "{food}……好、好好吃……排隊值得了……",
      "在{label}吃{food}……這種幸福，要寫進歌詞……",
      "人、人好多的攤位……但{food}太好吃了，原諒它……",
    ],
    虹夏: [
      "{label}美食站！{food}是必吃清單第一名，大家開動！",
      "查過了，{label}最好吃的{food}就是這攤！",
      "吃飽才有力氣繼續玩{label}，{food}先來一份！",
    ],
    涼: [
      "……{food}。再來一份。",
      "……{label}的{food}。可以為了這個再來一次。",
      "……好吃。{name}的那份，我先幫忙吃掉。",
    ],
  },
];

const VARIANTS = ["", "・體驗篇", "・美食篇"];

function sceneEvents(
  rows: SceneRow[],
  idPrefix: string,
  titlePrefix: string,
): ExtraEvent[] {
  const out: ExtraEvent[] = [];
  for (const [slug, label, detail, act1, act2, food, memberStr] of rows) {
    const members = memberStr.split(",");
    for (let v = 0; v < 3; v++) {
      const id = `${idPrefix}_${slug}_${v}`;
      const h = hash(id);
      const vars = { label, detail, act1, act2, food };
      const act = v === 1 ? act2 : act1;
      out.push([
        id,
        `${titlePrefix}：${label}${VARIANTS[v]}`,
        `${idPrefix}_${slug}`,
        speakerOf(members),
        dialogueFor(members, vars, h, LINES[v]!),
        v === 2 ? `一起品嚐${food}` : `一起${act}`,
        v === 2
          ? `${food}好好吃！${label}的味道要記一輩子，{name}下次也要一起來喔！`
          : v === 1
            ? `${act2}的時候笑聲停不下來，${label}的體驗閃閃發亮，已經寫進我們的旅行筆記了！`
            : `${act1}大成功！${label}的熱鬧和笑聲，就是這趟旅程最閃亮的一頁！`,
        [-(3 + (h % 5)), 14 + (h % 5), -(h % 4)],
        v === 2 ? `再逛逛${label}` : `品嚐${food}`,
        v === 2
          ? `吃飽後慢慢逛${label}，${detail}，幸福就是這麼簡單！`
          : `${food}好好吃！節慶就是要這樣慢慢享受，{name}下次也要一起來喔！`,
        [-(h % 3), 12 + (h % 4), 11 + (h % 7)],
      ]);
    }
  }
  return out;
}

export const FESTIVAL_EVENTS: ExtraEvent[] = [
  ...sceneEvents(FESTIVALS, "fest", "各國節日"),
  ...sceneEvents(ACTIVITIES, "act", "特殊活動"),
];
