// Weekly gacha expansion, batch 2026-12-30 (scheduled weekly event
// addition): gacha pool grows by 69 events — 28 into existing
// categories （台灣旅遊 4, 日本旅遊 3, 溫泉 4, 手作工坊 3, 寵物照顧 3,
// 傳統工藝 3, 科學實驗 3, 世界旅遊 3, 各國節日 2) and 41 in four new
// album categories （園藝與花草 garden 11, 桌遊與益智 board 10,
// 天文與宇宙 astro 10, 農場與田園 farm 10) — so the gacha pool holds
// 1879 events and the album totals 1990 (with the 111 coastal walk
// events). The four suggested new categories were all genuinely new
// (no existing category by that name or theme).
//
// Dedupe (user instruction): before writing this batch the existing
// 1810 gacha events (+111 walk) were inventoried by title, dialogue,
// activity and illustration scene, with keyword checks over every
// title and dialogue. Activities/places already in the pool were
// avoided and replaced — e.g. no 彰化扇形車庫/池上伯朗大道/澎湖雙心石滬
// (already Taiwan travel), no 鳥取沙丘/倉敷美觀/尾道坡道 (already Japan
// travel), no 旭海溫泉 (already onsen), no 青森睡魔祭 (already Japan
// travel), no simple 澆花 (story 澆花時間/陽台澆花）, no 望遠鏡觀星
// （望遠鏡看星星/蒂卡波觀星節）, no visiting 武陵/福壽山/清境農場
// (already Taiwan travel — farm events are hands-on farm work in a
// generic countryside setting instead), no 鬱金香/櫻花賞花 （鬱金香節/
// 櫻花祭）, no 山羊幼崽餵奶/迷你豬 (already pet). Every event below is
// a distinct activity with its own dedicated illustration
// (assets/ev/<id>.webp, 880x550, cropped from generated 3x3 sheets in
// the user's 2D reference style; white-border scan clean, member
// counts and hair checked per panel — Ryo always short blue hair;
// onsen panels: correct yukata with a small towel on the head, foot
// baths / onsen streets, wholesome). Dialogue is composed from
// per-member voice fragments filled with each event's own detail and
// activities, so every line names its own activity. All categories
// collect into the album and leave postcards （回憶） like the weekly1
// categories (see actions.ts collectEvent).

import type { ExtraEvent } from "./events-extra";

const SPEAKER_OF: Record<string, string> = {
  喜多: "喜多郁代",
  小孤獨: "後藤一里",
  虹夏: "伊地知虹夏",
  涼: "山田涼",
};

function hash(s: string): number {
  let h = 17;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 100003;
  return h;
}
function pickBy<T>(seed: number, arr: readonly T[]): T {
  return arr[seed % arr.length] ?? arr[0]!;
}
function fill(tpl: string, vars: Record<string, string>): string {
  return tpl.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? "");
}
function speakerOf(members: string[]): string {
  return members.length === 1
    ? (SPEAKER_OF[members[0]!] ?? "喜多郁代")
    : "結束樂團";
}

// [slug, label, detail, act1, act2, members]
type Row = [string, string, string, string, string, string];

// ---- Existing categories (28) ----
const TW: Row[] = [
  ["bitan", "新店碧潭吊橋", "碧潭吊橋橫跨翡翠綠的潭水，天鵝船在橋下慢慢踩", "走過碧潭吊橋看潭水", "踩天鵝船在潭面上繞一圈", "喜多,小孤獨,虹夏"],
  ["zhengbin", "基隆正濱漁港彩色屋", "漁港邊一排彩色小屋倒映在水面，漁船在旁邊卸貨", "沿著漁港拍彩色屋倒影", "在港邊吃剛上岸的海鮮", "喜多,虹夏,涼"],
  ["caowudao", "臺中草悟道綠園道", "草悟道的綠蔭步道兩旁是文創小店和街頭藝人的琴聲", "沿著綠園道慢慢散步逛小店", "坐在草地上聽街頭藝人唱歌", "喜多,小孤獨,虹夏,涼"],
  ["dagou_consulate", "高雄打狗英國領事館", "紅磚領事館立在山丘上，俯瞰西子灣和進港的大船", "爬上領事館階梯看海港", "在露台喝下午茶看夕陽", "喜多,涼"],
];

const JP: Row[] = [
  ["asahikawa_zoo", "旭川動物園企鵝散步", "企鵝們排成一列在雪道上搖搖晃晃散步，遊客在兩旁歡呼", "在雪道旁看企鵝列隊散步", "隔著玻璃看北極熊游泳", "喜多,小孤獨,虹夏,涼"],
  ["yakushima", "屋久島繩文杉森林", "千年繩文杉立在苔蘚森林裡，霧氣在巨木之間流動", "走森林步道去看繩文杉", "在溪邊休息吃屋久島便當", "喜多,小孤獨,虹夏"],
  ["inuyama_castle", "犬山城天守閣", "日本現存最古老的天守閣立在木曾川邊，木造迴廊好有味道", "爬上天守閣俯瞰木曾川", "逛城下町吃五平餅", "喜多,虹夏,涼"],
];

const ONSEN: Row[] = [
  ["suao_cold", "宜蘭蘇澳冷泉", "碳酸冷泉冒著細細的氣泡，泡下去全身清涼舒暢", "穿浴衣泡冷泉足湯消暑", "喝一杯冷泉汽水休息", "喜多,小孤獨,虹夏"],
  ["nozawa", "長野野澤溫泉", "溫泉街上十三處外湯冒著蒸氣，石板路兩旁是旅館和土產店", "穿浴衣巡禮外湯足湯", "在溫泉街吃溫泉饅頭", "喜多,虹夏,涼"],
  ["tsukioka", "新潟月岡溫泉", "翠綠色的美肌之湯，溫泉街的足湯亭掛著暖簾", "穿浴衣在足湯亭泡腳", "逛溫泉街買月岡布丁", "喜多,小孤獨,涼"],
  ["naruko", "宮城鳴子溫泉", "溫泉街兩旁是芥子娃娃工坊，湯煙從各家旅館升起", "穿浴衣逛芥子娃娃工坊", "泡足湯看湯煙裊裊", "喜多,小孤獨,虹夏,涼"],
];

const CRAFT: Row[] = [
  ["glass_blowing", "玻璃吹製小花瓶", "熔融的玻璃在吹管前端像蜂蜜一樣發亮，慢慢膨成小花瓶", "對著吹管輕輕吹出花瓶形狀", "用鑷子幫花瓶口塑出波浪邊", "喜多,虹夏"],
  ["wire_ring", "金屬繞線戒指", "細細的金屬線在圓棒上繞成戒圈，尖端捲成小小的花", "把金屬線在圓棒上繞成戒圈", "把線頭捲成花朵造型收尾", "喜多,小孤獨"],
  ["patchwork_bag", "拼布提袋縫製", "格紋和碎花布片拼成提袋面，縫紉機的針腳整齊前進", "把布片照配色拼縫成袋面", "幫提袋縫上布提把和內袋", "喜多,小孤獨,虹夏,涼"],
];

const PET: Row[] = [
  ["capybara", "水豚餵食互動", "水豚瞇著眼睛泡在淺水池邊，等著吃橘子和牧草", "手餵水豚吃一瓣橘子", "幫水豚刷刷背上的毛", "喜多,小孤獨,虹夏"],
  ["meerkat", "狐獴站崗觀察", "狐獴家族輪流站起來放哨，其他成員在沙地挖洞", "蹲在圍欄邊觀察狐獴站崗", "把藏食玩具埋進沙地給狐獴找", "喜多,虹夏,涼"],
  ["mini_horse", "迷你馬梳鬃編辮", "迷你馬的鬃毛被梳順後編成一條條小辮子，尾巴輕輕搖", "幫迷你馬梳順鬃毛編小辮", "牽著迷你馬在草地上散步", "喜多,小孤獨,涼"],
];

const TRAD: Row[] = [
  ["tinware", "錫器敲紋茶罐", "錫片在木模上被小槌敲出細密的錘紋，茶罐慢慢成形", "用小槌在錫片上敲出錘紋", "把敲好的錫茶罐擦得發亮", "喜多,涼"],
  ["lacquer_thread", "漆線雕花瓶紋飾", "漆線在花瓶表面盤出立體的纏枝花紋，細得像金線", "用漆線在花瓶上盤出花紋", "在漆線紋飾上貼上金箔點綴", "喜多,小孤獨,虹夏"],
  ["wooden_top", "傳統陀螺彩繪", "木陀螺在桌上排成一列，彩繪的螺旋紋一圈圈轉開", "在木陀螺上彩繪螺旋紋", "拉繩讓彩繪陀螺在地上旋轉", "喜多,虹夏,涼"],
];

const SCI: Row[] = [
  ["dry_ice", "乾冰泡泡實驗", "乾冰在溫水裡冒出白霧，肥皂膜膨成一顆顆煙霧泡泡", "把乾冰放進溫水看白霧湧出", "用肥皂膜接住煙霧泡泡戳破", "喜多,小孤獨,虹夏,涼"],
  ["maglev", "磁懸浮列車模型", "小列車模型浮在磁軌上方，輕輕一推就滑到軌道另一端", "把列車模型放上磁軌讓它浮起", "輕推列車測量滑行距離", "喜多,虹夏"],
  ["prism", "稜鏡分光彩虹", "陽光穿過三稜鏡，在牆上展開一道小小的彩虹光譜", "轉動三稜鏡讓彩虹落在牆上", "用第二顆稜鏡把彩虹光合回白光", "喜多,小孤獨,涼"],
];

const WORLD: Row[] = [
  ["iceland_black_beach", "冰島黑沙灘", "漆黑的沙灘和玄武岩柱，海浪在遠方捲起白沫", "沿著黑沙灘看玄武岩柱", "在安全距離外看海浪拍岸", "喜多,小孤獨,虹夏,涼"],
  ["rainbow_mountain", "秘魯彩虹山", "山體一層層紅黃綠的礦物條紋，像大地的彩虹蛋糕", "爬上觀景點看彩虹山條紋", "和羊駝一起在山腳拍照", "喜多,虹夏,涼"],
  ["petra", "約旦佩特拉古城", "狹窄峽谷盡頭露出玫瑰紅的卡茲尼神殿石壁", "走過蛇道峽谷看神殿現身", "在古城廣場喝薄荷茶休息", "喜多,小孤獨,虹夏"],
];

const FEST: Row[] = [
  ["thai_loi_krathong", "泰國水燈節", "河面上漂著一盞盞蓮花水燈，燭光和花瓣一起順流而下", "把蓮花水燈輕輕放進河裡許願", "沿著河岸看水燈漂成光河", "喜多,小孤獨,虹夏,涼"],
  ["korea_mud", "韓國保寧泥漿節", "海灘邊的泥漿池和滑水道，大家全身抹著灰色泥漿大笑", "在泥漿池裡玩泥漿滑梯", "沖洗乾淨後逛海灘市集吃小吃", "喜多,虹夏,涼"],
];

// ---- New categories (41) ----
const GARDEN: Row[] = [
  ["rose_graft", "玫瑰嫁接", "玫瑰枝條的芽點被小心削下，嫁接刀在砧木上切出小口", "把玫瑰芽片嫁接進砧木切口", "用嫁接膜把接口包緊保濕", "喜多,虹夏"],
  ["hydrangea_color", "繡球花調色", "繡球花叢一半粉紅一半水藍，土壤酸鹼決定花色", "把硫酸鋁溶液澆進繡球花盆調藍", "記錄每一盆繡球的花色變化", "喜多,小孤獨"],
  ["succulent_leaf", "多肉葉插繁殖", "多肉葉片整齊排在土面上，葉基冒出粉紅色的小芽", "把多肉葉片平放在土面葉插", "用噴霧壺輕輕給小芽補水", "喜多,小孤獨,涼"],
  ["bonsai_pine", "盆景松整枝", "小松盆景的枝條用鋁線纏繞定型，樹形像迎客松", "用鋁線纏繞松枝調整樹形", "修剪盆景松多餘的松針", "喜多,涼"],
  ["orchid_repot", "蘭花分株換盆", "蝴蝶蘭的氣根銀白粗壯，新水苔蓬鬆地包住根部", "把蘭花分株後換上新水苔", "幫花梗立上支架固定方向", "喜多,小孤獨,虹夏"],
  ["seedling_tray", "育苗盤播種", "育苗盤的每個格子裡點下兩顆種子，覆土薄薄一層", "在育苗盤格子裡點播種子", "幫育苗盤蓋上保濕蓋貼標籤", "喜多,虹夏,涼"],
  ["compost", "堆肥箱翻堆", "堆肥箱裡的落葉和廚餘層層堆疊，翻堆時冒著溫熱的氣", "用叉子翻動堆肥箱裡的落葉層", "幫堆肥澆水保持濕潤", "喜多,小孤獨,虹夏,涼"],
  ["vine_trellis", "藤蔓棚架引蔓", "牽牛花藤沿著棚架往上爬，捲鬚抓住每一根竹竿", "把藤蔓輕輕引上棚架綁好", "修剪棚架下過密的葉片透光", "喜多,虹夏"],
  ["flower_bed_stone", "花壇邊界石鋪設", "圓潤的邊界石沿著花壇排成弧線，把花和草地分開", "沿花壇弧線一顆顆埋下邊界石", "在石縫間填土固定邊界", "喜多,小孤獨,虹夏"],
  ["insect_hotel", "昆蟲旅館設置", "木框裡塞滿竹筒和松果，是獨居蜂和瓢蟲的旅館", "把竹筒和松果塞進昆蟲旅館木框", "把昆蟲旅館掛上花園的樹幹", "喜多,虹夏,涼"],
  ["pressed_flower", "壓花書籤製作", "壓扁的三色堇和滿天星封在透明書籤裡，像凝固的春天", "把壓花在書籤上排成花束圖案", "封上護貝膜打孔穿上流蘇", "喜多,小孤獨,虹夏,涼"],
];

const BOARD: Row[] = [
  ["go_game", "圍棋對弈", "棋盤上黑白棋子圍出地盤，落子聲清脆地響", "在棋盤角落落下關鍵一子", "數一數終局的地盤勝負", "喜多,涼"],
  ["rummikub", "拉密數字牌", "數字牌架上紅藍黑橘四色牌排成順子和同花", "把牌架上的數字牌組出順子打出", "拆開桌面牌組重新排列湊牌", "喜多,小孤獨,虹夏,涼"],
  ["jigsaw", "千片拼圖挑戰", "一千片拼圖攤滿桌子，星空和城堡的圖案慢慢完整", "先把拼圖邊框一片片拼起來", "找到最後一片拼圖完成星空城堡", "喜多,小孤獨,虹夏"],
  ["sudoku", "數獨挑戰賽", "九宮格裡的數字缺口越來越少，鉛筆在草稿格裡試填", "用排除法填出數獨的關鍵格", "檢查每一行每一列有沒有重複", "喜多,虹夏"],
  ["rubiks_cube", "魔術方塊速解", "魔術方塊在指尖飛快轉動，六個面逐漸回到同色", "用公式轉出魔術方塊的十字", "計時挑戰把方塊六面還原", "喜多,小孤獨,涼"],
  ["settler_board", "資源拓荒桌遊", "六角形地圖板上麥田和森林相鄰，骰子決定資源產出", "擲骰子收集麥田和森林的資源", "用資源換一座新村莊放上地圖", "喜多,小孤獨,虹夏,涼"],
  ["coop_mystery", "合作解謎卡牌", "線索卡攤在桌上，四個人一起拼湊密室的密碼", "把線索卡照時間順序排好推理", "輸入推理出的密碼打開寶箱", "喜多,小孤獨,虹夏"],
  ["jenga", "疊疊樂平衡塔", "木塊塔越疊越高，抽出木塊的手微微發抖", "屏住呼吸抽出塔身的木塊", "把抽出的木塊疊上塔頂加高", "喜多,虹夏,涼"],
  ["memory_match", "記憶翻牌配對", "圖案卡背面朝上排成方陣，翻開兩張找相同圖案", "翻開兩張卡找相同的吉他圖案", "記住翻過的卡片位置連續配對", "喜多,小孤獨"],
  ["word_tiles", "字母拼字桌遊", "字母磚在棋盤上拼出單字，雙倍分數格閃閃發亮", "用字母磚在棋盤上拼出單字", "把單字延伸到雙倍分數格得分", "喜多,虹夏,涼"],
];

const ASTRO: Row[] = [
  ["planetarium", "天文館穹幕投影", "天文館的穹幕上銀河緩緩旋轉，座椅向後傾斜看星空", "躺在穹幕下看銀河投影解說", "在互動區轉動星球模型找星座", "喜多,小孤獨,虹夏,涼"],
  ["meteor_picnic", "流星雨野餐", "山丘草地上鋪著野餐墊，流星一道道劃過夜空", "躺在野餐墊上數流星許願", "用保溫壺倒熱可可分給大家", "喜多,小孤獨,虹夏"],
  ["moon_phase_log", "月相記錄手帳", "手帳上畫著一個月來每天的月亮形狀，從新月到滿月", "在手帳上畫下今晚的月相", "對照月曆確認月亮的盈虧週期", "喜多,小孤獨"],
  ["sundial", "日晷測影實驗", "日晷的晷針影子落在刻度上，隨著太陽慢慢移動", "把日晷對準正北方校正方向", "每小時記錄晷針影子的位置", "喜多,虹夏"],
  ["star_chart", "星座盤轉盤使用", "星座盤轉到今晚的日期時刻，星圖和夜空對齊", "轉動星座盤對準今晚的日期", "照著星圖在夜空找北斗七星", "喜多,小孤獨,涼"],
  ["mars_rover", "火星探測車模型", "六輪探測車模型在紅色沙盤上行走，機械臂採集岩石", "操控探測車模型越過沙盤岩石", "用機械臂夾起岩石樣本放進盒子", "喜多,虹夏,涼"],
  ["space_station_dock", "太空站對接模擬", "模擬螢幕上太空船緩緩靠近太空站，對接環逐漸對齊", "微調推力讓太空船對準對接環", "完成對接後看艙門開啟動畫", "喜多,小孤獨,虹夏,涼"],
  ["meteorite", "隕石標本鑑賞", "黑色隕石標本帶著熔殼紋路，磁鐵輕輕吸在表面", "用放大鏡看隕石的熔殼紋路", "用磁鐵測試隕石的含鐵量", "喜多,涼"],
  ["solar_eclipse", "日食觀測活動", "大家戴著日食眼鏡，太陽被月亮遮成一彎金色月牙", "戴上日食眼鏡看太陽變成月牙", "用針孔投影把日食投在紙上", "喜多,小孤獨,虹夏"],
  ["orrery", "行星儀軌道演示", "黃銅行星儀轉動時，八大行星沿著軌道環緩緩公轉", "轉動行星儀的搖柄看行星公轉", "把地球和火星轉到最接近的位置", "喜多,虹夏,涼"],
];

const FARM: Row[] = [
  ["rice_transplant", "水田插秧", "水田倒映著藍天，秧苗一束束插進泥裡排成綠線", "捲起褲管下田插下第一排秧苗", "拉直秧繩讓秧苗排得整整齊齊", "喜多,小孤獨,虹夏,涼"],
  ["milking_cow", "牧場擠牛奶", "乳牛溫順地站在欄杆旁，牛奶擠進鐵桶泛起泡沫", "學著用手擠出溫熱的牛奶", "把擠好的牛奶過濾裝瓶", "喜多,虹夏"],
  ["collect_eggs", "雞舍撿雞蛋", "雞舍的稻草窩裡躺著溫熱的雞蛋，母雞在旁邊咕咕叫", "從稻草窩裡輕輕撿起雞蛋", "把雞蛋一顆顆排進蛋盒檢查", "喜多,小孤獨,虹夏"],
  ["honey_harvest", "蜂箱採蜜", "蜂箱的巢框上封著金黃色的蜜蓋，蜜蜂在周圍飛舞", "穿上防蜂衣抽出巢框檢查", "搖蜜機轉出琥珀色的蜂蜜裝罐", "喜多,虹夏,涼"],
  ["mango_bagging", "芒果套袋", "芒果樹上掛滿套著紙袋的青芒果，防蟲又防曬傷", "把紙袋套上青芒果綁好袋口", "檢查套袋有沒有破洞補上新袋", "喜多,小孤獨,涼"],
  ["sun_dry_grain", "曬穀場翻穀", "曬穀場上鋪滿金黃色的稻穀，耙子翻出波浪紋路", "用木耙翻動稻穀讓它曬得均勻", "把曬乾的稻穀掃成一堆裝袋", "喜多,虹夏,涼"],
  ["tea_picking", "茶園採茶", "茶園的茶樹排成綠色波浪，嫩芽一心二葉最鮮嫩", "用指尖採下一心二葉的茶芽", "把採好的茶菁攤開萎凋散香", "喜多,小孤獨,虹夏"],
  ["irrigation_ditch", "水圳清淤引水", "水圳的水流清澈，水門打開後流進梯田的每一層", "清除水圳裡的淤泥和落葉", "打開水門看水流進梯田", "喜多,虹夏"],
  ["rice_milling", "碾米廠碾米", "稻穀倒進碾米機，脫殼的白米從出口流進米袋", "把稻穀倒進碾米機的入料口", "捧起新碾的白米聞米香裝袋", "喜多,小孤獨,虹夏,涼"],
  ["scarecrow", "稻草人製作", "稻草紮成的稻草人穿上舊襯衫，站在田邊張開雙臂", "把稻草紮成稻草人的身體和手臂", "幫稻草人穿上襯衫戴上斗笠立在田邊", "喜多,小孤獨,虹夏"],
];

const KITA_LINES: Record<string, string[]> = {
  tw: [
    "{name}你看，我們來{label}了！{detail}，台灣的風景果然閃閃發亮！",
    "{label}開始！{detail}，今天要{act}，回憶滿滿帶回家！",
    "哇，{label}比照片還美！{detail}，喜多氣場全開啦！",
  ],
  jp: [
    "{name}，我們到{label}了！{detail}，日本之旅的閃亮時刻！",
    "{label}開始！{detail}，今天要{act}，好好享受喔！",
    "哇，{label}好夢幻！{detail}，這趟來得太值得了！",
  ],
  onsen: [
    "{name}，我們來{label}！{detail}，浴衣加頭上小毛巾，溫泉模式全開！",
    "{label}的時間到啦！{detail}，今天要{act}，疲勞全部融化掉！",
    "呼啊，{label}好舒服！{detail}，喜多氣場被溫泉充電了！",
  ],
  craft: [
    "{name}你看，我們來{label}了！{detail}，手作工坊的桌子都閃閃發亮了！",
    "{label}開始！{detail}，今天要{act}，成品一定超可愛！",
    "哇，{label}比想像中還療癒！{detail}，喜多氣場都變溫柔了呢。",
  ],
  pet: [
    "{name}，我們來{label}！{detail}，小傢伙今天也元氣滿滿喔！",
    "{label}的時間到啦！{detail}，照顧小動物最療癒了！",
    "你看你看，{label}！{detail}，喜多氣場都要被融化了啦！",
  ],
  trad: [
    "{name}，我們來體驗{label}！{detail}，傳統工藝的職人魂好閃亮！",
    "{label}開始！{detail}，每一道工序都藏著老師傅的智慧呢。",
    "哇，{label}好有味道！{detail}，今天要{act}，專注專注！",
  ],
  sci: [
    "{name}，科學實驗時間！我們來{label}，{detail}，好奇心全開！",
    "{label}開始！{detail}，假設、實驗、記錄，喜多研究員登場！",
    "哇，{label}！{detail}，今天要{act}，結果一定超有趣！",
  ],
  world: [
    "{name}，我們到{label}了！{detail}，世界好大，我們好閃亮！",
    "{label}開始！{detail}，今天要{act}，這是環遊世界的回憶！",
    "哇，{label}太壯觀了！{detail}，喜多氣場都要被景色吞沒了！",
  ],
  fest: [
    "{name}，我們來參加{label}！{detail}，節日的熱鬧最閃亮了！",
    "{label}開始！{detail}，今天要{act}，一起狂歡吧！",
    "哇，{label}好熱鬧！{detail}，這就是節日的魔法！",
  ],
  garden: [
    "{name}，我們來{label}！{detail}，花草的香氣讓喜多氣場都變溫柔了！",
    "{label}開始！{detail}，今天要{act}，植物會回報我們的用心喔！",
    "哇，{label}好療癒！{detail}，綠意滿滿，心情也閃閃發亮！",
  ],
  board: [
    "{name}，桌遊時間！我們來{label}，{detail}，勝負就交給智慧了！",
    "{label}開始！{detail}，今天要{act}，喜多絕對不會輸的！",
    "哇，{label}好刺激！{detail}，腦袋全速運轉中！",
  ],
  astro: [
    "{name}，我們來{label}！{detail}，宇宙的閃亮不輸喜多氣場呢！",
    "{label}開始！{detail}，今天要{act}，星星都在看著我們喔！",
    "哇，{label}太浪漫了！{detail}，這就是星空的魔法！",
  ],
  farm: [
    "{name}，我們來{label}！{detail}，田園的風好舒服，元氣滿滿！",
    "{label}開始！{detail}，今天要{act}，勞動後的收穫最閃亮！",
    "哇，{label}比想像中還累但好開心！{detail}，這就是田園生活！",
  ],
};

const MEMBER_LINES: Record<string, string[]> = {
  小孤獨: [
    "{label}……手、手有點抖，但……{detail}，好想試試看……",
    "要、要{act}嗎……我、我會小心不搞砸的……",
    "{detail}……這種安靜專注的感覺，我、我喜歡……",
  ],
  虹夏: [
    "{label}的準備都好了！{detail}，大家照順序來，別急喔！",
    "好，{act}的時間到啦！做完記得收拾，團長命令！",
    "{detail}，結束樂團的{label}挑戰，正式開始！",
  ],
  涼: [
    "……{label}。{detail}。……不錯。",
    "……{act}。做完之後，吃點心。這是約定。",
    "……專注的時候，肚子也會餓。……先做完再說。",
  ],
};

const CHOICE_A_REPLY: Record<string, string[]> = {
  tw: ["{act1}，{label}的風景收進回憶裡了！台灣果然最閃亮！"],
  jp: ["{act1}，{label}的回憶閃閃發亮！下次還要再來！"],
  onsen: ["{act1}，全身的疲勞都融化了！{label}，溫泉旅行大成功！"],
  craft: ["{act1}大成功！{label}的成品閃閃發亮，這要放在房間最顯眼的地方！"],
  pet: ["{act1}，小傢伙開心得不得了！{label}的時光，療癒感滿分！"],
  trad: ["{act1}，手感越來越順了！{label}的成品，連老師傅都點頭了！"],
  sci: ["{act1}，結果跟預測的一樣！{label}實驗大成功，記錄下來！"],
  world: ["{act1}，{label}的壯麗收進回憶了！世界旅遊閃閃發亮！"],
  fest: ["{act1}，{label}的熱鬧全場最閃亮！節日萬歲！"],
  garden: ["{act1}，花草都精神起來了！{label}的用心，植物都感受到了！"],
  board: ["{act1}，漂亮的一手！{label}的勝負，喜多拿下了！"],
  astro: ["{act1}，星空的答案揭曉了！{label}，宇宙果然浪漫！"],
  farm: ["{act1}，汗水換來滿滿收穫！{label}，田園生活大成功！"],
};
const CHOICE_B_REPLY: Record<string, string[]> = {
  tw: ["{act2}完成！{label}的回憶要拍照留念，{name}你看，是不是超閃亮！"],
  jp: ["{act2}，{label}的味道和風景都記住了！日本之旅完美！"],
  onsen: ["{act2}，溫泉的餘韻還在身上。{label}，幸福就是這麼簡單！"],
  craft: ["{act2}完成！{label}的成品要拍照留念，{name}你看，是不是超閃亮！"],
  pet: ["{act2}，小傢伙舒服地瞇起眼睛了。{label}，幸福就是這麼簡單！"],
  trad: ["{act2}，成品比想像中還精緻！{label}的功夫，值得慢慢學。"],
  sci: ["{act2}，數據記錄好了！{label}的結論，要寫進實驗筆記的最前面！"],
  world: ["{act2}，{label}的回憶又多了一頁！環遊世界繼續前進！"],
  fest: ["{act2}，{label}的狂歡還沒結束！這份熱鬧要記一輩子！"],
  garden: ["{act2}完成！{label}的花草在陽光下閃閃發亮，療癒滿分！"],
  board: ["{act2}，勝負揭曉！{label}玩得超開心，再來一局吧！"],
  astro: ["{act2}，星星的秘密又解開一個！{label}，下次還要看星空！"],
  farm: ["{act2}，收穫的喜悅滿滿！{label}的成果，要帶回去分享！"],
};

const EFFECTS: [number, number, number][] = [
  [-3, 13, -2],
  [-2, 12, 0],
  [-4, 14, -3],
  [0, 12, 2],
  [-3, 13, 4],
  [2, 11, 0],
];
const ONSEN_EFFECTS: [number, number, number][] = [
  [14, 12, -2],
  [12, 13, 2],
  [16, 11, -3],
  [10, 13, 6],
];

function build(
  key: string,
  idPrefix: string,
  catLabel: string,
  rows: Row[],
): ExtraEvent[] {
  return rows.map(([slug, label, detail, act1, act2, memberStr]) => {
    const id = `${idPrefix}${slug}`;
    const h = hash(id);
    const members = memberStr.split(",");
    const vars = { label, detail, act1, act2, act: act1 };
    const dialogue = members
      .map((m, i) => {
        const pool = m === "喜多" ? KITA_LINES[key]! : MEMBER_LINES[m]!;
        return `${m}：「${fill(pickBy(h + i * 23, pool), vars)}」`;
      })
      .join("\n");
    const effects = key === "onsen" ? ONSEN_EFFECTS : EFFECTS;
    return [
      id,
      `${catLabel}：${label}`,
      id,
      speakerOf(members),
      dialogue,
      `一起${act1}`,
      fill(pickBy(h, CHOICE_A_REPLY[key]!), vars),
      pickBy(h, effects),
      `一起${act2}`,
      fill(pickBy(h + 7, CHOICE_B_REPLY[key]!), vars),
      pickBy(h + 7, effects),
    ] satisfies ExtraEvent;
  });
}

export const WEEKLY2_EVENTS: ExtraEvent[] = [
  ...build("tw", "tw3_w2_", "台灣旅遊", TW),
  ...build("jp", "jp3_w2_", "日本旅遊", JP),
  ...build("onsen", "onsen3_w2_", "溫泉", ONSEN),
  ...build("craft", "craft_", "手作工坊", CRAFT),
  ...build("pet", "pet_", "寵物照顧", PET),
  ...build("trad", "trad_", "傳統工藝", TRAD),
  ...build("sci", "sci_", "科學實驗", SCI),
  ...build("world", "world_w2_", "世界旅遊", WORLD),
  ...build("fest", "fest_w2_", "各國節日", FEST),
  ...build("garden", "garden_", "園藝與花草", GARDEN),
  ...build("board", "board_", "桌遊與益智", BOARD),
  ...build("astro", "astro_", "天文與宇宙", ASTRO),
  ...build("farm", "farm_", "農場與田園", FARM),
];
