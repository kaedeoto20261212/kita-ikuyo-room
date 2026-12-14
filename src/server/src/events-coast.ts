// Taichung coastal （海線） walk events (2026-12-12, user request): the
// room's walk now stays inside Taichung's coastal districts — 大甲、
// 大安、外埔、清水、沙鹿、梧棲、龍井、大肚 — with 111 walk events
// over 56 scenic spots (7 per district; every spot has a first-visit
// and a revisit event, except 高美濕地 which is a single sunset
// special). Each spot has a dedicated illustration
// (client/src/assets/ev/coast_<slug>.webp) whose background is that
// spot's scenery and whose members/action match the dialogue; Kita is
// always on the walk, bandmates join in varying combos. Coast events
// are drawn only by the walk action (1h cooldown), never by the gacha
// or the free random-event trigger; they collect into the album's
// 海線散步 category and yield postcards. The old all-Taiwan walk
// places moved into the gacha pool (see lines.ts OLD_WALK_EVENTS).

import type { ExtraEvent } from "./events-extra";

// [slug, district, place, detail, activity, food, members, scene]
// detail/activity/food fill the dialogue so every line names its own
// scenery; scene is the English illustration brief used when the art
// was generated (kept here so text and image stay in sync).
export type CoastSpot = [string, string, string, string, string, string, string, string];

export const COAST_SPOTS: CoastSpot[] = [
  // ---- 大甲 ----
  ["dajia_zhenlan", "大甲", "大甲鎮瀾宮", "廟埕的香火和石獅子，媽祖廟的屋脊剪黏閃閃發亮", "在廟埕合掌許願", "大甲奶油酥餅", "喜多,小孤獨,虹夏,涼",
    "ornate Taiwanese Mazu temple with colorful roof ridge sculptures, stone lions and incense smoke in the courtyard"],
  ["dajia_tiezhen", "大甲", "鐵砧山", "山頂的鄭成功雕像俯瞰大甲溪和整片海岸平原", "登上觀景台看海岸平原", "大甲芋頭冰淇淋", "喜多,虹夏",
    "hilltop viewpoint with a large hero statue, overlooking a river plain and the distant sea coast"],
  ["dajia_wenchang", "大甲", "大甲文昌祠", "紅磚書院的燕尾脊和安靜的庭院，桂花香飄過來", "在庭院裡寫祈願卡", "大甲粉腸", "喜多,小孤獨",
    "quiet red-brick Qing-dynasty academy temple with swallowtail roof ridges and a stone courtyard"],
  ["dajia_rinan_station", "大甲", "日南車站", "海線鐵道的小站，木造站房和月台外的田野好懷舊", "在月台等海線列車經過", "大甲肉圓", "喜多,涼",
    "small nostalgic wooden coastal railway station platform with rice fields and a passing local train"],
  ["dajia_songbai_port", "大甲", "松柏漁港", "小漁港的漁船排排停著，夕陽把海面染成橘色", "沿著港邊看漁船進港", "松柏港的現撈海鮮", "喜多,小孤獨,虹夏,涼",
    "small fishing harbor at sunset with colorful fishing boats moored in a row and calm orange sea"],
  ["dajia_bridge", "大甲", "大甲溪鐵橋", "舊鐵橋的鋼桁架橫跨大甲溪，河床的芒草隨風搖", "走在鐵橋旁的步道看河景", "大甲芋頭酥", "喜多,虹夏,涼",
    "old steel truss railway bridge spanning a wide river with silvergrass on the riverbed"],
  ["dajia_yongxin", "大甲", "永信醫藥文物館", "日式老建築改的文物館，庭院裡的老樹和藥草園好安靜", "逛文物館的庭院和藥草園", "大甲蔣公路夜市小吃", "喜多",
    "Japanese-style old building museum with a garden of medicinal herbs and old trees"],
  // ---- 大安 ----
  ["daan_beach", "大安", "大安海水浴場", "寬闊的沙灘和防風林，浪花一波一波打上岸", "赤腳踩浪花看海", "大安的蚵仔煎", "喜多,小孤獨,虹夏,涼",
    "wide sandy beach with gentle waves, windbreak pine forest and a lifeguard tower, sunny day"],
  ["daan_mazu_park", "大安", "大安港媽祖文化園區", "海邊的媽祖文化園區，廣場和海景連成一片", "在海邊廣場看海許願", "大安港的海鮮粥", "喜多,虹夏",
    "seaside Mazu cultural park plaza with a temple gate, lawn and ocean view behind"],
  ["daan_turtle_park", "大安", "龜殼生態公園", "生態池的荷葉和水鳥，木棧道繞著池邊慢慢走", "走木棧道看水鳥", "大安的西瓜冰沙", "喜多,小孤獨",
    "ecological pond park with lotus leaves, water birds and a wooden boardwalk"],
  ["daan_wenliao_port", "大安", "溫寮漁港", "小小的漁港藏在海岸邊，漁網和浮球堆成小山", "在港邊看漁民整理漁網", "溫寮港的烤小卷", "喜多,涼",
    "tiny hidden fishing harbor with stacked nets, buoys and small boats on a quiet coast"],
  ["daan_estuary", "大安", "大安溪出海口", "大安溪在這裡匯入臺灣海峽，沙洲和水鳥好熱鬧", "站在堤防上看河海交會", "大安的蔥油餅", "喜多,小孤獨,虹夏",
    "river estuary meeting the sea with sandbars, egrets and a levee path"],
  ["daan_egret_forest", "大安", "南埔鷺鷥林", "整片樹林住滿了鷺鷥，白色的身影在枝頭飛來飛去", "在林邊靜靜看鷺鷥歸巢", "大安的芋頭西米露", "喜多,小孤獨",
    "grove of trees filled with white egrets perched on branches at golden hour"],
  ["daan_watershield", "大安", "水蓑衣生態教育園區", "水生植物園區的池塘和解說步道，蜻蜓在水面上飛", "沿著池塘步道認水生植物", "大安的洛神花茶", "喜多,虹夏,涼",
    "aquatic plant eco garden with ponds, dragonflies and an educational boardwalk"],
  // ---- 外埔 ----
  ["waipu_wangyou_valley", "外埔", "外埔忘憂谷", "整片稻田像綠色地毯，高鐵從谷地邊緣呼嘯而過", "站在田邊看高鐵和稻浪", "外埔的葡萄冰淇淋", "喜多,小孤獨,虹夏,涼",
    "lush green rice valley with a high-speed train passing on a viaduct at the edge"],
  ["waipu_stone_park", "外埔", "外埔石頭公園", "公園裡的奇石和大草坪，小朋友的笑聲傳好遠", "在草坪上野餐看奇石", "外埔的紅龍果冰沙", "喜多,虹夏",
    "park with curious shaped rocks, big green lawn and picnic blankets"],
  ["waipu_tung_trail", "外埔", "水流東桐花步道", "桐花季步道鋪滿白色花瓣，像下了一場五月雪", "走桐花步道撿花瓣", "外埔的桐花蜜茶", "喜多,小孤獨",
    "trail covered in white tung blossom petals falling like snow, green hillside"],
  ["waipu_golden_tunnel", "外埔", "長生路黃金隧道", "無患子樹排成金色隧道，陽光從葉縫灑下來", "走在金色樹隧道下拍照", "外埔的桑葚冰淇淋", "喜多,小孤獨,虹夏,涼",
    "golden tree tunnel road with sunlight filtering through yellow-green leaves"],
  ["waipu_hujiao_market", "外埔", "虎腳庄農夫市集", "農夫市集的攤位擺滿在地蔬果，紅磚老屋好有味道", "逛市集買在地蔬果", "虎腳庄的紅藜麵包", "喜多,涼",
    "farmers market stalls with local vegetables and fruit in front of red-brick farmhouses"],
  ["waipu_wangyou_bus", "外埔", "外埔忘憂巴士", "田野邊的彩繪巴士站牌，背景是整片稻田和藍天", "跟彩繪巴士站牌合照", "外埔的火龍果汁", "喜多",
    "colorful painted bus stop art installation beside rice fields under blue sky"],
  ["waipu_hsr_view", "外埔", "忘憂谷高鐵觀景台", "觀景台俯瞰忘憂谷，高鐵列車劃過綠色谷地", "在觀景台等高鐵經過拍照", "外埔的葡萄汁", "喜多,虹夏,涼",
    "viewpoint deck overlooking a green valley as a white high-speed train speeds through"],
  // ---- 清水 ----
  ["qingshui_gaomei", "清水", "高美濕地", "夕陽把濕地水面染成金色，風車慢慢轉，招潮蟹在泥灘上揮手", "走木棧道等夕陽落下", "高美的烤香腸", "喜多,小孤獨,虹夏,涼",
    "Gaomei Wetlands boardwalk at sunset, golden reflective tidal flats, wind turbines and fiddler crabs"],
  ["qingshui_military_village", "清水", "清水眷村文化園區", "老眷村的紅磚牆和彩繪，巷子裡藏著小店和老樹", "逛眷村巷弄看彩繪牆", "清水的米糕", "喜多,小孤獨,虹夏",
    "old military dependents village with red brick walls, murals and narrow alleys"],
  ["qingshui_aofengshan", "清水", "鰲峰山公園", "山頂觀景台看清水市區和海岸線，夕陽好壯觀", "爬上觀景台看海線夕陽", "清水的擀麵", "喜多,虹夏",
    "hilltop park observatory overlooking a coastal town and the sea at sunset"],
  ["qingshui_niumatou", "清水", "牛罵頭遺址文化園區", "史前遺址的草坡和老營區建築，歷史感滿滿", "逛遺址園區的草坡和展館", "清水的杏仁茶", "喜多,小孤獨",
    "prehistoric archaeological site park with grassy mounds and old barracks buildings"],
  ["qingshui_station", "清水", "清水車站", "海線大站的站前廣場，列車進站的廣播聲好有旅行感", "在站前廣場看列車進站", "清水車站的排骨便當", "喜多,涼",
    "coastal railway station front plaza with a local train arriving at the platform"],
  ["qingshui_ghost_cave", "清水", "清水鬼洞", "防空洞改的探險步道，洞口藤蔓垂下來好神秘", "走鬼洞步道探險", "清水的粉圓冰", "喜多,小孤獨,涼",
    "mysterious old air-raid tunnel entrance covered in vines on a hillside trail"],
  ["qingshui_art_center", "清水", "港區藝術中心", "紅磚和玻璃的藝術中心，草坪上有裝置藝術", "逛展覽在草坪上休息", "清水的肉圓", "喜多,虹夏,涼",
    "arts center with red brick and glass buildings, lawn with outdoor art installations"],
  // ---- 沙鹿 ----
  ["shalu_dream_street", "沙鹿", "沙鹿夢想街", "彩繪牆和夢想標語的小巷，每面牆都好拍", "在彩繪牆前拍照打卡", "沙鹿的肉圓", "喜多,小孤獨,虹夏,涼",
    "colorful mural alley with dream-themed wall paintings and photo spots"],
  ["shalu_meiren_village", "沙鹿", "美仁里彩繪村", "整個里都是彩繪，貓咪和花朵爬滿牆面", "逛彩繪村找牆上的貓咪", "沙鹿的仙草冰", "喜多,小孤獨",
    "painted village walls with cats, flowers and countryside murals"],
  ["shalu_station", "沙鹿", "沙鹿車站", "海線車站前的街道，學生和旅人來來往往", "在車站前買點心等車", "沙鹿車站的蔥抓餅", "喜多,虹夏",
    "lively coastal train station street with students, shops and a train at the platform"],
  ["shalu_shenbo_library", "沙鹿", "沙鹿深波圖書館", "清水模建築的圖書館，落地窗外是綠意", "在圖書館窗邊看書休息", "沙鹿的紅豆餅", "喜多,小孤獨,虹夏",
    "modern concrete library building with large windows and green trees outside"],
  ["shalu_luliao_market", "沙鹿", "鹿寮成衣商圈", "成衣批發街的店家一間接一間，衣服堆成小山", "逛成衣街挑團服", "沙鹿的蚵仔麵線", "喜多,虹夏,涼",
    "wholesale clothing street with shops full of colorful clothes racks"],
  ["shalu_yuhuang_temple", "沙鹿", "沙鹿玉皇殿", "山坡上的玉皇殿俯瞰沙鹿市區，香火鼎盛", "登殿前廣場看市區風景", "沙鹿的芋圓冰", "喜多,涼",
    "hillside Jade Emperor temple overlooking a town, incense and red lanterns"],
  ["shalu_scenic_trail", "沙鹿", "沙鹿休閒景觀步道", "步道沿著山坡看海線平原和遠方的海", "走景觀步道看海線風景", "沙鹿的鳳梨冰茶", "喜多,小孤獨,虹夏,涼",
    "hillside scenic trail overlooking coastal plain, town rooftops and distant sea"],
  // ---- 梧棲 ----
  ["wuqi_fishing_port", "梧棲", "梧棲漁港", "觀光漁市的漁船和魚市場，現撈海鮮的叫賣聲好熱鬧", "逛漁市看漁船卸貨", "梧棲漁港的生魚片", "喜多,小孤獨,虹夏,涼",
    "tourist fishing port with fishing boats, seafood market stalls and seagulls"],
  ["wuqi_taichung_port", "梧棲", "臺中港", "大港的貨櫃船和起重機，港邊的風好大", "在港邊看貨櫃船進港", "梧棲的蚵仔煎", "喜多,虹夏,涼",
    "large commercial port with container ship, gantry cranes and stacked containers"],
  ["wuqi_old_street", "梧棲", "梧棲老街朝元宮", "老街的紅磚店屋和朝元宮，媽祖廟前好熱鬧", "逛老街參拜朝元宮", "梧棲老街的鹹蛋糕", "喜多,小孤獨,虹夏",
    "old street with red brick shophouses leading to a Mazu temple"],
  ["wuqi_culture_house", "梧棲", "梧棲文化出張所", "日式木造官舍改的文化館，庭院和老樹好安靜", "逛日式官舍庭院", "梧棲的芋頭冰淇淋", "喜多,小孤獨",
    "Japanese wooden official residence turned cultural house with a quiet garden"],
  ["wuqi_dingyuliao_park", "梧棲", "頂魚寮公園", "公園裡的鯨魚裝置和大草坪，海風吹得好舒服", "在鯨魚裝置旁野餐", "梧棲的海鮮粥", "喜多,虹夏",
    "seaside park with a large whale sculpture, green lawn and ocean breeze"],
  ["wuqi_outlet", "梧棲", "三井Outlet台中港", "港邊的Outlet摩天輪慢慢轉，海景和購物一次滿足", "搭摩天輪看臺中港", "Outlet的海鮮丼", "喜多,小孤獨,虹夏,涼",
    "seaside outlet mall with a Ferris wheel overlooking the harbor"],
  ["wuqi_ocean_museum", "梧棲", "臺中海洋館", "海洋館的大水槽裡魟魚游來游去，藍色光影好夢幻", "看大水槽裡的魟魚和水母", "海洋館旁的海鮮餐廳", "喜多,小孤獨,涼",
    "aquarium interior with a huge blue tank, stingrays and jellyfish glowing"],
  // ---- 龍井 ----
  ["longjing_lishui_port", "龍井", "麗水漁港", "小漁港的燈塔和漁船，夕陽下的海面閃閃發亮", "沿港邊散步看夕陽", "麗水港的烤魚", "喜多,小孤獨,虹夏,涼",
    "small fishing port with a lighthouse, boats and sparkling sunset sea"],
  ["longjing_zhukeng_trail", "龍井", "竹坑南寮步道", "步道穿過相思樹林，觀景台看大肚溪和海岸", "走步道登觀景台看溪海", "龍井的西瓜汁", "喜多,虹夏",
    "forest hiking trail with acacia trees and a viewpoint over river and coast"],
  ["longjing_station", "龍井", "龍井車站", "海線小站的月台，田野和列車構成一幅畫", "在月台看海線列車通過", "龍井車站的飯糰", "喜多,小孤獨",
    "small coastal railway station platform surrounded by fields, local train passing"],
  ["longjing_dragon_well", "龍井", "龍目井", "古井和老榕樹，傳說是龍井地名的由來", "在古井旁聽在地故事", "龍井的粉粿冰", "喜多,涼",
    "ancient stone well under a big banyan tree in a quiet village corner"],
  ["longjing_lishui_station", "龍井", "麗水驛站", "海邊的驛站咖啡和自行車道，風車在遠方轉", "在驛站休息看海喝咖啡", "麗水驛站的鬆餅", "喜多,虹夏,涼",
    "seaside rest station cafe with bicycles, coastal bike path and wind turbines"],
  ["longjing_wind_turbines", "龍井", "龍井風力發電機海岸", "一整排白色風力發電機沿著海岸轉，海浪拍打堤防", "沿海岸堤防看風車和海浪", "龍井的蚵仔湯", "喜多,小孤獨,虹夏,涼",
    "row of white wind turbines along a seawall coast with waves crashing"],
  ["longjing_wu_river_mouth", "龍井", "烏溪出海口", "烏溪匯入海峽的沙洲濕地，水鳥成群飛起", "站在堤防看水鳥和沙洲", "龍井的肉粽", "喜多,小孤獨,虹夏",
    "wide river mouth wetlands with sandbars and flocks of water birds taking off"],
  // ---- 大肚 ----
  ["dadu_huangxi_academy", "大肚", "磺溪書院", "紅磚書院的燕尾脊和庭院，文昌帝君的香火好旺", "在書院庭院寫祈願卡", "大肚的肉圓", "喜多,小孤獨,虹夏",
    "red-brick academy temple with swallowtail roofs and a peaceful courtyard"],
  ["dadu_zhuifen_station", "大肚", "追分車站", "海線鐵道的木造小站，追分成功車票是考生最愛", "買追分成功車票許願", "追分車站的便當", "喜多,小孤獨,虹夏,涼",
    "nostalgic wooden railway station with a small platform and fields, lucky ticket sign"],
  ["dadu_station", "大肚", "大肚車站", "山海線交會的車站，列車在月台間來來去去", "在月台看山海線列車交會", "大肚車站的蔥油餅", "喜多,虹夏",
    "railway junction station where mountain and coastal lines meet, trains at platforms"],
  ["dadu_great_wall_trail", "大肚", "萬里長城步道", "步道沿著稜線走，兩邊是市區和海岸的風景", "走稜線步道看山海風景", "大肚的鳳梨酥", "喜多,小孤獨,涼",
    "ridge hiking trail with views of town on one side and sea coast on the other"],
  ["dadu_blue_road", "大肚", "藍色公路華南路", "山路彎彎的藍色公路，夜晚燈火像一條藍色絲帶", "在觀景點看藍色公路夜景", "大肚的芋頭冰", "喜多,虹夏,涼",
    "winding mountain road at dusk with blue street lights curving like a ribbon"],
  ["dadu_ruijing_village", "大肚", "瑞井社區", "紅磚老屋和彩繪的社區小巷，古井和老樹好有味道", "逛瑞井社區的紅磚巷弄", "瑞井社區的古早味冰棒", "喜多,小孤獨",
    "red-brick old village alleys with murals, an old well and big trees"],
  ["dadu_estuary_wetland", "大肚", "大肚溪口濕地", "大肚溪口的濕地和招潮蟹，夕陽把泥灘染成金色", "在堤防邊看招潮蟹和夕陽", "大肚的海鮮麵", "喜多,小孤獨,虹夏,涼",
    "river mouth tidal wetland at sunset with fiddler crabs and golden mudflats"],
];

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

// Per-member coastal-walk voice fragments. Slots: {place} {detail}
// {activity} {food}. Every line names its own scenery or food so the
// dialogue always matches the illustration and title.
const COAST_LINES: Record<string, string[]> = {
  喜多: [
    "玄音你看，{detail}！臺中海線果然閃閃發亮，{place}來對了！",
    "{place}的風吹過來好舒服，喜多氣場全開！等一下{activity}，一定超開心！",
    "哇啊，{detail}！拍照拍照，這張要當手機桌布，回去給玄音看！",
    "散步到{place}，心情自動變成晴天了呢。{food}也在等我們喔！",
    "{detail}……這種閃亮的感覺，就是海線散步的意義吧！",
    "大家快看！{detail}！我想把這一刻寫進新歌裡！",
    "{place}好棒喔，海風的味道甜甜的。玄音，下次要一起來喔！",
    "嘿嘿，{activity}之前先深呼吸——{detail}，幸福感滿分！",
    "這裡的景色像專輯封面一樣！{place}，我記住你了！",
    "海線散步就是要這樣閃閃發亮！{place}的{food}，我來了！",
  ],
  小孤獨: [
    "{detail}……人、人的聲音好多，但風景好美，我可以……",
    "{place}……比想像中安靜，海風好舒服，我、我喜歡這裡……",
    "那、那個……{activity}的時候，我可以跟在大家後面嗎……",
    "{detail}。啊、啊，腦袋裡突然浮現一段旋律……",
    "{food}……想吃。啊、不是，我是說風景很好……",
    "{detail}……這種地方，適合一個人慢慢彈吉他……",
    "我、我拍了照片……{place}的這一刻，想留下來……",
    "風、風好舒服……{place}的時間，流得好慢……",
    "{activity}……我會努力不拖大家後腿的……！",
    "回、回去之後，我要把{place}的海風寫成歌……",
  ],
  虹夏: [
    "{detail}，大家先補充水分再慢慢逛喔，海線的風很強的。",
    "{place}的行程我排好了，{activity}之後去吃{food}，完美！",
    "哇，{detail}！難怪大家都推薦{place}。",
    "拍照要排隊，大家靠過來一點，笑一個！海線的陽光最適合拍照了。",
    "{place}的風好舒服，巡演的疲勞都吹走了呢。",
    "等一下{activity}，記得防曬和補水喔，尤其是小孤獨。",
    "{food}是這裡的名物，一定要吃到才算來過{place}喔。",
    "慢慢走、慢慢看，{detail}，這就是海線散步的醍醐味。",
    "下次 Live 的歌單，說不定會被{place}的海風啟發喔。",
    "大家的表情都好棒，這趟海線散步來對了！",
  ],
  涼: [
    "……{detail}。嗯，不錯。",
    "{food}，在哪裡。……先吃再逛。",
    "……{place}的海風，有低音的感覺。",
    "拍照可以。但{food}要先買。",
    "……{detail}。適合寫一首慢歌。",
    "累了。……不過{place}，還可以再待一下。",
    "{activity}……好。但結束後要吃{food}。",
    "……海浪的聲音，很沉。喜歡。",
    "肚子餓了。{food}，兩份。",
    "……下次還來。為了{food}。",
  ],
};

const COAST_SOLO_LINES: string[] = [
  "玄音，我一個人來{place}散步探險！{detail}，背著吉他站在這裡，突然好想寫一首海線的歌。{food}我有幫你記下來，下次一起來吃喔！",
  "一個人的{place}之旅！{detail}，閃閃發亮到想立刻開直播分享。玄音，你在房間裡等我，我拍了好多照片回去給你看！",
  "玄音，{place}比想像中還棒！{detail}。一個人{activity}，心跳跟節拍器一樣快，這就是海線散步的感覺吧！",
];

const COAST_REVISIT_LINES: Record<string, string[]> = {
  喜多: [
    "又來到{place}了！上次的閃亮還記得清清楚楚，海線散步再訪也要閃閃發亮！",
    "{place}再訪！玄音，海線每次來都有新的發現呢！",
    "嘿嘿，{place}，我們又見面了！這次要拍更多照片回去！",
    "{place}的海風還是那麼舒服，喜多氣場自動全開！",
    "玄音，{place}果然是來幾次都不會膩的地方！",
    "這次的{place}散步，要把上次沒吃到的都補回來！",
  ],
  小孤獨: [
    "又、又來{place}了……上次的我，好像比現在更緊張一點……",
    "{place}……熟悉的海風，比較安心……",
    "上、上次在{place}拍的照片，我還留著……",
    "再訪……{place}的時間，還是流得好慢……喜歡。",
    "這、這次我有進步喔，在{place}敢自己去買東西了……",
    "又來了……{place}，請多指教……",
  ],
  虹夏: [
    "{place}再訪，這次的海線路線我排得更順了，大家跟我來！",
    "上次沒逛完的{place}，這次一次補齊喔。",
    "又來{place}了，大家的表情比上次更放鬆了呢。",
    "再訪就是要慢慢逛，{place}的每個角落都值得再看一次。",
    "上次在{place}的合照還在手機裡，這次再拍一張新的！",
    "熟悉的海線最適合充電，{place}果然是我們的能量站。",
  ],
  涼: [
    "……{place}。又來了。{food}，兩份。",
    "再訪。……上次的{food}，還想吃。",
    "……{place}的海風，還是那個低音。",
    "熟悉的地方。……不用看地圖，省力。",
    "上次沒吃到的，這次補。……{food}。",
    "……再訪{place}，為了吃的。還有海風。",
  ],
};

const ACTIVITY_REPLIES = [
  "{activity}的時候笑聲停不下來，這一站閃閃發亮，已經寫進我們的海線散步筆記裡了！",
  "一起{activity}，拍了好多照片！玄音，回去一張一張給你看喔！",
  "{activity}大成功！{place}的這一刻，要當作寶物收藏起來！",
  "慢慢地{activity}，心情也跟著放鬆了。海線散步就是要這樣！",
  "{activity}的時候，大家的表情都好棒，這趟來對了！",
  "玄音，{activity}的感想只有一句話：下次還要一起來！",
];
const FOOD_REPLIES = [
  "{food}好好吃！海線散步就是要這樣慢慢享受，玄音下次也要一起來喔！",
  "吃到{food}的瞬間，大家一起發出了幸福的聲音！",
  "{food}果然是{place}的名物，涼前輩已經想買第二份了。",
  "熱呼呼的{food}，疲勞都融化了。美食就是散步的閃亮時刻！",
  "{food}的味道要記下來，回去寫進海線散步筆記的第一頁！",
  "玄音，{food}我幫你試吃過了，滿分！下次一起來吃！",
];
const REVISIT_REPLIES_A = [
  "再訪{place}，熟悉的海線風景還是那麼閃亮，這次的回憶也要好好收藏！",
  "和上次一樣開心，甚至更開心！{place}果然是我們的能量站。",
  "玄音，再訪的感想是：海線的好地方來幾次都不會膩！",
  "這次在{place}拍的照片，要和上次的放在一起比較呢。",
];
const REVISIT_REPLIES_B = [
  "{food}還是那個味道！再訪就是要吃這一味，玄音下次一起來！",
  "吃到{food}的瞬間，上次的回憶全部回來了，好幸福！",
  "{food}果然不會讓人失望，涼前輩已經在看第二份了。",
  "再訪{place}的理由有一半是{food}，這是大家的共識。",
];

function comboLabel(members: string[]): string {
  if (members.length === 1) return "喜多單人";
  if (members.length === 2) return "兩人";
  if (members.length === 3) return "三人";
  return "四人";
}

function dialogueFor(
  members: string[],
  vars: Record<string, string>,
  seed: number,
  pools: Record<string, string[]>,
): string {
  if (members.length === 1) {
    return `喜多：「${fill(pickBy(seed, COAST_SOLO_LINES), vars)}」`;
  }
  return members
    .map((m, i) => `${m}：「${fill(pickBy(seed + i * 13, pools[m] ?? pools["喜多"]!), vars)}」`)
    .join("\n");
}

function effectsFor(seed: number): [[number, number, number], [number, number, number]] {
  return [
    [-(3 + (seed % 5)), 12 + (seed % 5), -(seed % 4)],
    [-(seed % 3), 10 + (seed % 4), 10 + (seed % 7)],
  ];
}

function coastEvent(spot: CoastSpot, revisit: boolean): ExtraEvent {
  const [slug, district, place, detail, activity, food, memberStr] = spot;
  const members = memberStr.split(",");
  const id = revisit ? `coast_${slug}_r1` : `coast_${slug}`;
  const seed = hash(id);
  const vars = { place, detail, activity, food };
  const special = slug === "qingshui_gaomei";
  const title = special
    ? `海線散步・${district}夕陽特別篇：${place}`
    : `海線散步・${district}・${comboLabel(members)}：${place}${revisit ? "再訪" : ""}`;
  const speaker =
    members.length === 1 ? (SPEAKER_OF[members[0]!] ?? "喜多郁代") : "結束樂團";
  const [aEffects, bEffects] = effectsFor(seed);
  return [
    id,
    title,
    `coast_${slug}`,
    speaker,
    dialogueFor(members, vars, seed, revisit ? COAST_REVISIT_LINES : COAST_LINES),
    `一起${activity}`,
    fill(pickBy(seed + 3, revisit ? REVISIT_REPLIES_A : ACTIVITY_REPLIES), vars),
    aEffects,
    `品嚐${food}`,
    fill(pickBy(seed + 5, revisit ? REVISIT_REPLIES_B : FOOD_REPLIES), vars),
    bEffects,
  ];
}

// 56 spots: first visit for all + revisit for all but 高美濕地
// (single sunset special) = 111 coastal walk events.
export const COAST_EVENTS: ExtraEvent[] = [
  ...COAST_SPOTS.map((s) => coastEvent(s, false)),
  ...COAST_SPOTS.filter((s) => s[0] !== "qingshui_gaomei").map((s) =>
    coastEvent(s, true),
  ),
];
