// Travel/onsen expansion to 1000 events (2026-12-12, user request):
// Taiwan travel 93 -> 250, Japan travel 90 -> 250, onsen 17 -> 67.
// New places (36 TW + 36 JP + 18 onsen) each have a dedicated
// local-scenery illustration generated from the user's 2D reference
// (assets/ev/<id>.webp, member combo in the art matches the dialogue;
// onsen art: correct yukata, towel on head, foot baths). The rest are
// "revisit" events at existing places reusing that place's correct
// illustration with the same travelling members, new dialogue and
// choices. Dialogue is composed from per-member voice fragments with
// place-specific details so every line names its own scenery, activity
// and food.

import type { ExtraEvent } from "./events-extra";
import { EXTRA_EVENTS } from "./events-extra";
import { TRAVEL_EVENTS } from "./events-travel";

// [id, place, scene, detail, activity, food, members]
type PlaceRow = [string, string, string, string, string, string, string];

const NEW_TW: PlaceRow[] = [
  ["tw3_maokong", "貓空纜車", "mountain", "纜車滑過綠油油的茶園，臺北盆地在腳下慢慢展開", "搭纜車上山喝茶", "貓空鐵觀音冰淇淋", "喜多,小孤獨"],
  ["tw3_dadaocheng", "大稻埕迪化街", "oldstreet", "紅磚洋樓和南北貨的香氣，霞海城隍廟前好熱鬧", "逛迪化街買乾貨", "大稻埕的草莓大福", "喜多,虹夏,涼"],
  ["tw3_shilin", "士林夜市", "nightmarket", "大雞排的香氣和遊戲攤的燈光，夜市的人潮像演唱會", "從大雞排吃起", "士林大雞排", "喜多,小孤獨,虹夏,涼"],
  ["tw3_laomei", "老梅綠石槽", "sea", "退潮時整片海岸鋪滿綠色海藻，像大自然的地毯", "沿著海岸看綠石槽", "石門的肉粽", "喜多,涼"],
  ["tw3_keelung", "基隆廟口夜市", "nightmarket", "廟口的黃色燈籠下，鼎邊銼的蒸氣香噴噴", "逛廟口吃小吃", "基隆鼎邊銼", "喜多,小孤獨,虹夏"],
  ["tw3_heping", "基隆和平島", "sea", "海蝕平台和豆腐岩，遠方的基隆嶼浮在海面上", "走環山步道看海", "和平島的石花凍", "虹夏,涼"],
  ["tw3_daxi", "桃園大溪老街", "oldstreet", "巴洛克牌樓老街，豆干香和木藝店的木頭香混在一起", "逛老街吃豆干", "大溪豆干", "喜多,虹夏"],
  ["tw3_shimen_dam", "石門水庫", "lake", "大壩和湖光山色，遊艇在碧綠的水面上慢慢開", "搭船遊湖看大壩", "石門活魚三吃", "喜多,小孤獨,虹夏,涼"],
  ["tw3_hsinchu", "新竹城隍廟", "temple", "廟埕小吃攤一字排開，香火和米粉香一起飄", "參拜後逛廟埕小吃", "新竹米粉配貢丸湯", "喜多,小孤獨"],
  ["tw3_nanzhuang", "苗栗南庄老街", "oldstreet", "桂花巷的香氣和洗衫坑，山城老街慢慢逛最舒服", "走桂花巷喝桂花茶", "南庄桂花冰鎮湯圓", "喜多,小孤獨,虹夏,涼"],
  ["tw3_huoyanshan", "苗栗火炎山", "mountain", "紅土峽谷像火焰一樣，夕陽下整座山都在發光", "在觀景台看峽谷", "三義的客家擂茶", "小孤獨"],
  ["tw3_miyahara", "臺中宮原眼科", "city", "紅磚老建築裡的冰淇淋店，書牆和吊燈像哈利波特場景", "排隊吃冰淇淋", "宮原眼科的鳳梨酥冰淇淋", "喜多,小孤獨,虹夏,涼"],
  ["tw3_shenji", "臺中審計新村", "city", "老宿舍改的文創市集，彩繪牆和手作小店好逛", "逛文創市集拍照", "審計新村的泡芙", "喜多,虹夏"],
  ["tw3_luce", "東海大學路思義教堂", "garden", "薄殼建築的教堂立在綠草地上，陽光從縫隙灑進來", "在教堂前草地野餐", "東海的鮮乳冰淇淋", "喜多,小孤獨"],
  ["tw3_baguashan", "彰化八卦山大佛", "temple", "大佛俯瞰彰化平原，夕陽把天空染成橘紅色", "登上觀景台看夕陽", "彰化肉圓", "喜多,小孤獨,虹夏,涼"],
  ["tw3_puli", "南投埔里酒廠", "museum", "酒甕牆和紹興酒香，試吃酒蛋和酒香冰淇淋", "逛酒廠試吃", "埔里紹興酒蛋", "涼"],
  ["tw3_hehuanshan", "合歡山武嶺", "mountain", "臺灣公路最高點，雲海在腳下翻湧，星空近得像伸手可及", "在武嶺牌樓拍照", "清境的羊奶饅頭", "喜多,小孤獨,虹夏,涼"],
  ["tw3_huwei", "雲林虎尾糖廠", "railway", "五分車載著甘蔗慢慢開，糖廠的煙囪冒著白煙", "看五分車進站", "虎尾糖廠冰棒", "小孤獨"],
  ["tw3_hinoki", "嘉義檜意森活村", "oldstreet", "日式木造宿舍群，檜木香和文創小店的燈光好溫暖", "逛日式宿舍群", "嘉義火雞肉飯", "喜多,小孤獨,虹夏,涼"],
  ["tw3_south_palace", "故宮南院", "museum", "湖邊的現代博物館建築，橋和水面倒映成一幅畫", "逛展覽看翠玉白菜", "嘉義的豆花", "喜多,涼"],
  ["tw3_blueprint", "臺南藍晒圖文創園區", "city", "藍白線條的牆面像建築藍圖，夜晚打燈後更夢幻", "跟藍晒牆拍照", "臺南的布丁冰沙", "喜多,小孤獨"],
  ["tw3_yuguang", "臺南漁光島", "sea", "防風林和安靜的沙灘，夕陽沉進臺灣海峽", "在沙灘看夕陽", "安平的蚵仔煎", "喜多,虹夏"],
  ["tw3_formosa", "高雄美麗島站", "city", "光之穹頂的彩色玻璃，捷運站變成藝術殿堂", "在光之穹頂下拍照", "六合夜市的木瓜牛奶", "喜多,小孤獨,虹夏,涼"],
  ["tw3_weiwuying", "高雄衛武營", "city", "波浪屋頂的藝文中心，草地上有人野餐放風箏", "在草地野餐聽街頭藝人", "衛武營旁的丹丹漢堡", "小孤獨,涼"],
  ["tw3_shengli", "屏東勝利星村", "oldstreet", "日式眷村老屋改的文創聚落，紅磚牆和老樹好有味道", "逛眷村小店", "勝利星村的冰淇淋", "喜多,虹夏,涼"],
  ["tw3_aquarium", "屏東海生館", "animal", "巨大的海底隧道，鯨鯊和魟魚從頭頂游過", "走海底隧道看鯨鯊", "車城的綠豆蒜", "喜多,小孤獨,虹夏,涼"],
  ["tw3_luodong", "宜蘭羅東夜市", "nightmarket", "羊肉湯的香氣和蔥油餅攤前長長的隊伍", "排隊吃蔥油餅", "羅東的羊肉湯", "喜多,涼"],
  ["tw3_jimmy", "宜蘭幾米公園", "city", "繪本場景變成公園，提著行李的男孩雕像好可愛", "跟幾米雕像拍照", "宜蘭的鴨賞", "喜多,小孤獨"],
  ["tw3_dongdamen", "花蓮東大門夜市", "nightmarket", "原住民一條街的烤肉香，夜市大到像迷宮", "逛原住民一條街", "花蓮的烤飛魚", "喜多,小孤獨,虹夏,涼"],
  ["tw3_liyu", "花蓮鯉魚潭", "lake", "環潭步道和踩船，山影倒映在平靜的湖面", "踩天鵝船遊潭", "鯉魚潭的活跳蝦", "喜多,虹夏"],
  ["tw3_duoliang", "臺東多良車站", "railway", "號稱最美車站，月台外就是太平洋，火車從海邊經過", "在月台等火車看海", "太麻里的釋迦冰淇淋", "喜多"],
  ["tw3_fugang", "臺東富岡漁港", "sea", "漁船進港卸下旗魚，市場裡喊價聲此起彼落", "逛漁市場看旗魚", "富岡的旗魚生魚片", "涼"],
  ["tw3_penghu_bridge", "澎湖跨海大橋", "bridge", "跨海大橋連起兩座島，橋下是漸層的藍色海水", "騎車過跨海大橋", "通樑的仙人掌冰", "喜多,虹夏"],
  ["tw3_juguang", "金門莒光樓", "castle", "紅瓦白牆的莒光樓俯瞰金城，遠方看得到廈門", "登樓看海景", "金門的蚵仔麵線", "喜多,小孤獨,虹夏,涼"],
  ["tw3_daqiu", "馬祖大坵島", "animal", "梅花鹿在草原上悠閒散步，完全不怕人", "餵梅花鹿吃桑葉", "馬祖的繼光餅", "喜多,小孤獨"],
  ["tw3_zhuzihu", "陽明山竹子湖", "flower", "海芋田一片雪白，山嵐在花田上慢慢飄", "在海芋田拍照", "竹子湖的野菜料理", "喜多,虹夏,涼"],
];

const NEW_JP: PlaceRow[] = [
  ["jp3_skytree", "東京晴空塔", "city", "晴空塔高聳入雲，隅田川的遊船在腳下慢慢開", "登展望台看東京", "晴空塔的草莓大福", "喜多,小孤獨,虹夏,涼"],
  ["jp3_odaiba", "東京台場", "sea", "彩虹大橋和自由女神像，海濱公園的夕陽好浪漫", "沿海濱公園散步", "台場的章魚燒", "喜多,虹夏"],
  ["jp3_yanesen", "東京谷根千", "oldstreet", "老街和貓咪的下町，夕陽階梯的景色好懷舊", "逛谷中銀座商店街", "谷中的炸肉餅", "喜多,小孤獨"],
  ["jp3_shonan", "湘南海岸", "sea", "江之電沿著海岸開，遠方是富士山和閃亮的海面", "沿海岸騎腳踏車", "湘南的吻仔魚丼", "喜多,涼"],
  ["jp3_yokohama_akarenga", "橫濱紅磚倉庫", "city", "紅磚倉庫和港邊草地，市集攤位和海風一起熱鬧", "逛紅磚倉庫市集", "橫濱的蘋果派", "虹夏,涼"],
  ["jp3_motosuko", "本栖湖", "lake", "千元鈔上的富士山倒映在湖面，湖水清澈見底", "在湖邊露營看富士山", "山梨的餺飥麵", "喜多,小孤獨,虹夏,涼"],
  ["jp3_owakudani", "箱根大涌谷", "mountain", "火山蒸氣從山谷冒出，黑蛋在溫泉池裡煮著", "搭纜車看火山谷", "箱根黑蛋", "喜多,虹夏"],
  ["jp3_kegon", "日光華嚴瀑布", "mountain", "瀑布從懸崖直落深潭，水霧在陽光下閃閃發亮", "搭電梯下觀瀑台", "日光的湯波饅頭", "喜多,小孤獨"],
  ["jp3_kumoba", "輕井澤雲場池", "lake", "紅葉倒映在池面，木棧道繞著池邊慢慢走", "繞雲場池散步", "輕井澤的蘋果派", "喜多,涼"],
  ["jp3_azumino", "安曇野", "garden", "清澈的溪流和水車小屋，北阿爾卑斯山在遠方", "騎腳踏車逛田園", "安曇野的蕎麥麵", "虹夏"],
  ["jp3_higashichaya", "金澤東茶屋街", "oldstreet", "格子窗的茶屋老街，金箔冰淇淋閃閃發亮", "逛茶屋街吃金箔冰", "金澤的金箔冰淇淋", "喜多,虹夏,涼"],
  ["jp3_amaharashi", "富山雨晴海岸", "sea", "海面上浮著立山連峰，漁船和礁岩構成一幅畫", "沿海岸看立山", "富山的白蝦丼", "小孤獨,涼"],
  ["jp3_eiheiji", "福井永平寺", "temple", "杉木林裡的禪寺，迴廊和苔庭安靜得只聽見鳥鳴", "參拜逛迴廊", "福井的越前蕎麥麵", "小孤獨"],
  ["jp3_kifune", "京都貴船神社", "temple", "紅燈籠的石階參道，溪流旁的川床料理好涼爽", "走參道求水占卜", "貴船的流水麵", "喜多,小孤獨"],
  ["jp3_togetsukyo", "京都嵐山渡月橋", "bridge", "渡月橋橫跨桂川，嵐山的四季顏色倒映水面", "在橋邊拍照吃糰子", "嵐山的三色糰子", "喜多,小孤獨,虹夏,涼"],
  ["jp3_tsutenkaku", "大阪通天閣", "city", "新世界的通天閣和串炸店招牌，昭和風情滿滿", "登通天閣吃串炸", "新世界的串炸", "喜多,虹夏,涼"],
  ["jp3_kitano", "神戶北野異人館", "oldstreet", "坡道上的西洋老房子，風見雞館的尖塔好醒目", "逛異人館坡道", "神戶的起司蛋糕", "喜多,涼"],
  ["jp3_wakakusa", "奈良若草山", "mountain", "整片草坡可以俯瞰奈良市，鹿群在草地上休息", "爬若草山看夕陽", "奈良的柿葉壽司", "喜多,虹夏"],
  ["jp3_shirahama", "和歌山白濱", "sea", "白沙灘和圓月島，夕陽從島的洞口沉下去", "在白沙灘踩浪花", "白濱的海鮮丼", "喜多,小孤獨,虹夏,涼"],
  ["jp3_kintaikyo", "山口錦帶橋", "bridge", "五連拱的木造錦帶橋，橋下錦川清澈見底", "走過錦帶橋", "岩國的蓮藕料理", "虹夏,涼"],
  ["jp3_adachi", "島根足立美術館", "garden", "日本第一的庭園，窗框像畫框一樣框住四季", "逛庭園看橫山大觀畫作", "島根的抹茶聖代", "喜多,虹夏"],
  ["jp3_shimanto", "高知四萬十川", "lake", "日本最後的清流，沈下橋沒有欄杆，河水清澈見底", "騎腳踏車過沈下橋", "四萬十的鰻魚飯", "喜多,小孤獨"],
  ["jp3_itoshima", "福岡糸島", "sea", "白色鳥居立在海中，夫妻岩和夕陽美得像明信片", "看櫻井二見浦夕陽", "糸島的海鮮丼", "喜多,涼"],
  ["jp3_inasayama", "長崎稻佐山夜景", "city", "世界三大夜景，長崎港的燈光像星星的海洋", "搭纜車看夜景", "長崎的強棒麵", "喜多,小孤獨,虹夏,涼"],
  ["jp3_aoshima", "宮崎青島", "sea", "鬼之洗衣板岩層圍著小島，亞熱帶植物茂盛", "繞青島散步", "宮崎的芒果冰淇淋", "喜多,虹夏"],
  ["jp3_kokusai", "沖繩國際通", "city", "國際通的土產店和三線琴聲，沖繩的熱鬧全在這條街", "逛國際通買土產", "沖繩的紅芋塔", "喜多,小孤獨,虹夏,涼"],
  ["jp3_kouri", "沖繩古宇利島", "bridge", "跨海大橋連著翡翠綠的海，心形岩在沙灘邊", "開車過古宇利大橋", "古宇利島的蝦蝦飯", "喜多,虹夏"],
  ["jp3_toya", "北海道洞爺湖", "lake", "火山湖中央浮著中島，湖畔溫泉街的燈光倒映水面", "搭遊覽船遊湖", "洞爺湖的扇貝料理", "喜多,小孤獨"],
  ["jp3_oirase", "青森奧入瀨溪流", "forest", "溪流穿過苔蘚森林，瀑布和清流的聲音好療癒", "沿溪流步道散步", "十和田的蘋果派", "喜多,虹夏,涼"],
  ["jp3_geibikei", "岩手猊鼻溪", "lake", "船夫唱著船歌划過峽谷，石灰岩峭壁高聳兩旁", "搭船遊峽谷", "猊鼻溪的香魚料理", "小孤獨,涼"],
  ["jp3_zao_fox", "宮城藏王狐狸村", "animal", "狐狸們在雪地裡打滾，毛茸茸的尾巴好療癒", "看狐狸在園區散步", "藏王的起司冰淇淋", "喜多,小孤獨"],
  ["jp3_yamadera", "山形山寺", "temple", "一千階石梯爬上懸崖寺廟，俯瞰整個山谷", "爬石階登山寺", "山形的櫻桃冰淇淋", "喜多,虹夏"],
  ["jp3_ouchi", "福島大內宿", "oldstreet", "茅草屋頂的宿場老街，大蔥蕎麥麵用整根蔥當筷子", "逛宿場老街", "大內宿的大蔥蕎麥麵", "喜多,涼"],
  ["jp3_kiyotsu", "新潟清津峽", "mountain", "峽谷隧道盡頭的水鏡，山壁倒映成一幅畫", "走峽谷隧道看水鏡", "新潟的笹糰子", "喜多,小孤獨,虹夏,涼"],
  ["jp3_jigokudani", "長野地獄谷雪猴", "animal", "雪猴泡在露天溫泉裡，頭上頂著雪好可愛", "看雪猴泡溫泉", "長野的蘋果冰淇淋", "喜多,小孤獨"],
  ["jp3_nagoya", "名古屋城", "castle", "金鯱閃閃發亮的天守閣，櫻花和石牆好壯觀", "登天守閣逛本丸御殿", "名古屋的味噌豬排", "喜多,小孤獨,虹夏,涼"],
];

// [id, place, region, detail, activity, food, members]
const NEW_ONSEN: PlaceRow[] = [
  ["onsen3_wulai", "烏來溫泉", "tw", "溫泉街沿著南勢溪，吊橋和瀑布就在旁邊", "穿浴衣泡足湯看溪流", "烏來的溫泉蛋", "喜多,虹夏"],
  ["onsen3_yangmingshan", "陽明山溫泉", "tw", "硫磺谷的蒸氣和山景，溫泉街藏在綠意裡", "泡足湯看硫磺谷", "陽明山的溫泉玉米", "喜多,小孤獨,虹夏,涼"],
  ["onsen3_taian", "苗栗泰安溫泉", "tw", "山間溫泉街和吊橋，汶水溪的水聲好療癒", "穿浴衣逛溫泉街", "泰安的溫泉蛋", "虹夏,涼"],
  ["onsen3_dongpu", "南投東埔溫泉", "tw", "玉山腳下的溫泉小鎮，彩虹瀑布的步道就在附近", "泡足湯看山景", "東埔的梅子料理", "喜多,涼"],
  ["onsen3_sichongxi", "屏東四重溪溫泉", "tw", "溫泉公園的燈海和日式建築，冬天最熱鬧", "穿浴衣逛溫泉公園", "四重溪的溫泉蛋", "喜多,小孤獨"],
  ["onsen3_antong", "花蓮安通溫泉", "tw", "田野間的溫泉，遠方是海岸山脈的稜線", "泡足湯看田野", "安通的溫泉蛋", "小孤獨"],
  ["onsen3_ruisui", "花蓮瑞穗溫泉", "tw", "黃金湯的溫泉街，秀姑巒溪的泛舟起點在附近", "穿浴衣逛溫泉街", "瑞穗的鮮奶冰淇淋", "喜多,虹夏,涼"],
  ["onsen3_hongye", "臺東紅葉溫泉", "tw", "紅葉少棒的故鄉，山間溫泉和楓紅步道", "泡足湯看楓葉", "紅葉的溫泉蛋", "喜多,小孤獨,虹夏,涼"],
  ["onsen3_noboribetsu", "登別溫泉", "jp", "地獄谷的蒸氣和溫泉街的鬼像，泉源公園冒著白煙", "穿浴衣逛溫泉街", "登別的溫泉布丁", "喜多,虹夏"],
  ["onsen3_jozankei", "定山溪溫泉", "jp", "溪谷兩岸的溫泉旅館，紅葉季的吊橋最美", "穿浴衣走吊橋", "定山溪的溫泉饅頭", "喜多,小孤獨"],
  ["onsen3_zao", "藏王溫泉", "jp", "酸性強泉的溫泉街，冬天樹冰和滑雪場在旁邊", "泡足湯逛溫泉街", "藏王的溫泉蛋", "喜多,涼"],
  ["onsen3_akiu", "秋保溫泉", "jp", "仙台的奧座敷，磊磊峽的奇岩和清流好壯觀", "穿浴衣逛磊磊峽", "秋保的溫泉饅頭", "虹夏,涼"],
  ["onsen3_kinugawa", "鬼怒川溫泉", "jp", "鬼怒川沿岸的溫泉旅館，吊橋和溪谷風景", "穿浴衣走吊橋", "鬼怒川的溫泉布丁", "喜多,小孤獨,虹夏,涼"],
  ["onsen3_shuzenji", "修善寺溫泉", "jp", "竹林小徑和桂川的溫泉小鎮，文學氣息濃厚", "穿浴衣逛竹林小徑", "修善寺的溫泉饅頭", "喜多,虹夏"],
  ["onsen3_shirahama", "白濱溫泉", "jp", "海邊的溫泉街，崎之湯面對太平洋", "穿浴衣沿海岸散步", "白濱的溫泉蛋", "喜多,涼"],
  ["onsen3_ureshino", "嬉野溫泉", "jp", "美肌之湯的溫泉街，溫泉湯豆腐是名物", "泡足湯吃湯豆腐", "嬉野溫泉湯豆腐", "小孤獨,涼"],
  ["onsen3_ibusuki", "指宿砂蒸溫泉", "jp", "海邊的砂蒸會館，埋在溫熱的砂裡看海", "體驗砂蒸後泡足湯", "指宿的溫泉蛋", "喜多,小孤獨,涼"],
  ["onsen3_kurokawa", "黑川溫泉", "jp", "山間的露天風呂小鎮，入湯手形可以巡禮各家溫泉", "穿浴衣巡禮露天風呂", "黑川的溫泉布丁", "喜多,虹夏"],
];

const SPEAKER_OF: Record<string, string> = {
  喜多: "喜多郁代",
  小孤獨: "後藤一里",
  虹夏: "伊地知虹夏",
  涼: "山田涼",
};

function hash(s: string): number {
  let h = 7;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 100003;
  return h;
}
function pickBy<T>(seed: number, arr: readonly T[]): T {
  return arr[seed % arr.length] ?? arr[0]!;
}
function fill(tpl: string, vars: Record<string, string>): string {
  return tpl.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? "");
}

// Per-member travel voice fragments. Slots: {place} {detail}
// {activity} {food}. Each line names its own scenery or food so the
// dialogue always matches the illustration and title.
const TRAVEL_LINES: Record<string, string[]> = {
  喜多: [
    "{detail}，閃閃發亮！{place}果然來對了！",
    "{name}你看，{detail}！我想把這一刻寫進新歌裡！",
    "{place}的空氣好舒服，喜多氣場全開！等一下{activity}，一定超開心！",
    "哇啊，{detail}！拍照拍照，這張要當手機桌布！",
    "來到{place}，心情自動變成晴天了呢。{food}也在等我們喔！",
    "{detail}……這種閃亮的感覺，就是旅行的意義吧！",
    "大家快看！{detail}！我已經想好下次 Live 的 MC 要講什麼了！",
    "{place}好棒喔，風吹過來的味道都甜甜的。{name}，下次要一起來喔！",
    "嘿嘿，{activity}之前先深呼吸——{detail}，幸福感滿分！",
    "這裡的景色像專輯封面一樣！{place}，我記住你了！",
    "{detail}，連小孤獨的眼睛都亮起來了呢！",
    "旅行就是要這樣閃閃發亮！{place}的{food}，我來了！",
  ],
  小孤獨: [
    "{detail}……人、人的聲音好多，但風景好美，我可以……",
    "{place}……比想像中安靜，我、我喜歡這裡……",
    "那、那個……{activity}的時候，我可以跟在大家後面嗎……",
    "{detail}。啊、啊，腦袋裡突然浮現一段旋律……",
    "好、好多人……但{place}的景色，讓我忘記緊張了……",
    "{food}……想吃。啊、不是，我是說風景很好……",
    "{detail}……這種地方，適合一個人慢慢彈吉他……",
    "我、我拍了照片……{place}的這一刻，想留下來……",
    "風、風好舒服……{place}的時間，流得好慢……",
    "{activity}……我會努力不拖大家後腿的……！",
    "{detail}。……嗯，活著真好，之類的……",
    "回、回去之後，我要把{place}的感覺寫成歌……",
  ],
  虹夏: [
    "{detail}，大家先補充水分再慢慢逛喔。",
    "{place}的行程我排好了，{activity}之後去吃{food}，完美！",
    "哇，{detail}！難怪大家都推薦{place}。",
    "拍照要排隊，大家靠過來一點，笑一個！",
    "{place}的風好舒服，巡演的疲勞都吹走了呢。",
    "等一下{activity}，記得防曬和補水喔，尤其是小孤獨。",
    "{detail}……這種景色，看幾次都不會膩呢。",
    "{food}是這裡的名物，一定要吃到才算來過{place}喔。",
    "大家的表情都好棒，這趟旅行來對了！",
    "{place}的伴手禮我查好了，回去分給{name}一份。",
    "慢慢走、慢慢看，{detail}，這就是旅行的醍醐味。",
    "下次 Live 的歌單，說不定會被{place}啟發喔。",
  ],
  涼: [
    "……{detail}。嗯，不錯。",
    "{food}，在哪裡。……先吃再逛。",
    "……{place}的風，有低音的感覺。",
    "拍照可以。但{food}要先買。",
    "……{detail}。適合寫一首慢歌。",
    "累了。……不過{place}，還可以再待一下。",
    "{activity}……好。但結束後要吃{food}。",
    "……這裡的聲音，很沉。喜歡。",
    "伴手禮，買吃的就好。",
    "……{place}，比想像中好。嗯。",
    "肚子餓了。{food}，兩份。",
    "……下次還來。為了{food}。",
  ],
};

const SOLO_LINES: Record<string, string[]> = {
  喜多: [
    "{name}，我一個人來{place}探險！{detail}，背著吉他站在這裡，突然好想寫一首歌。{food}我有幫你記下來，下次一起來吃喔！",
    "一個人的{place}之旅！{detail}，閃閃發亮到想立刻開直播分享。{name}，你在房間裡等我，我拍了好多照片回去給你看！",
    "{name}，{place}比想像中還棒！{detail}。一個人{activity}，心跳跟節拍器一樣快，這就是冒險的感覺吧！",
  ],
  小孤獨: [
    "玄、{name}，我一個人來{place}了……{detail}。人不多，我、我可以慢慢走。{food}……我有鼓起勇氣買了……",
    "一、一個人的旅行……{place}好安靜，{detail}。這種地方，我可以待一整天彈吉他……",
    "{name}……{detail}。我、我拍了照片，回去彈給你聽，{place}的聲音……",
  ],
  虹夏: [
    "{name}，我一個人來{place}考察下次團遊的點！{detail}，路線和{food}都確認好了，下次帶大家一起來！",
    "一個人的{place}小旅行。{detail}，這種慢慢逛的感覺，偶爾也需要呢。伴手禮買好了，{name}也有份喔。",
    "{name}，我在{place}！{detail}。{activity}的時候想著大家，下次一定要四個人一起來。",
  ],
  涼: [
    "……{name}。{place}。{detail}。{food}，吃了。……不錯的一天。",
    "一個人來{place}。{detail}。……安靜，適合想貝斯線。{food}，兩份。",
    "……{place}。{detail}。下次帶大家來。為了{food}。",
  ],
};

const ONSEN_LINES: Record<string, string[]> = {
  喜多: [
    "穿浴衣泡足湯，頭上小毛巾，喜多氣場也被溫泉充電了！{detail}，閃閃發亮！",
    "{name}你看，{detail}！{place}的溫泉街好夢幻，木屐的聲音像節拍一樣！",
    "足湯暖暖的，疲勞全部融化了！{food}等一下也要吃喔！",
    "{place}的蒸氣和{detail}，這就是溫泉旅行的幸福感！",
    "浴衣加羽織，溫泉蛋加足湯，今天的喜多是溫泉模式全開！",
    "泡完足湯整個人輕飄飄的，{place}，下次巡演後還要來！",
  ],
  小孤獨: [
    "足、足湯好舒服……{detail}，人不多，我可以……",
    "穿浴衣走在{place}……木屐的聲音，意外地安心……",
    "{food}……熱呼呼的。溫泉和蛋，都是療癒的味道……",
    "蒸、蒸氣好暖……{detail}。不想回去了……",
    "頭、頭上的小毛巾，應該不會掉吧……{place}好安靜……",
    "泡完足湯，手指都暖起來了……回去彈吉他一定很順……",
  ],
  虹夏: [
    "{detail}，大家泡足湯的時候記得補充水分喔。",
    "{place}的溫泉街我排好路線了，{activity}之後吃{food}，完美！",
    "浴衣穿好、毛巾放好，大家的溫泉造型都好可愛！",
    "巡演的疲勞就交給{place}的溫泉了，回去又是滿格的結束樂團！",
    "{food}是這裡的名物，泡完足湯吃剛剛好。",
    "慢慢逛溫泉街，{detail}，這種充電方式最棒了。",
  ],
  涼: [
    "……足湯。{detail}。嗯，融化了。",
    "{food}，再來一份。……溫泉的味道。",
    "……{place}的蒸氣，有低音的感覺。",
    "浴衣，方便。木屐，吵。……但不錯。",
    "……泡完足湯，肚子更餓了。{food}。",
    "下次還來。……為了溫泉蛋。",
  ],
};

const REVISIT_LINES: Record<string, string[]> = {
  喜多: [
    "又來到{place}了！上次的閃亮還記得清清楚楚，這次也要閃閃發亮！",
    "{place}再訪！{name}，這裡每次來都有新的發現呢！",
    "嘿嘿，{place}，我們又見面了！這次要拍更多照片回去！",
    "上次在{place}許的願望好像實現了一點點，這次再來充電！",
    "{place}的風景還是那麼閃亮，喜多氣場自動全開！",
    "再訪{place}，熟悉的街道、熟悉的味道，心情超好！",
    "{name}，{place}果然是來幾次都不會膩的地方！",
    "這次的{place}之旅，要把上次沒吃到的都補回來！",
  ],
  小孤獨: [
    "又、又來{place}了……上次的我，好像比現在更緊張一點……",
    "{place}……熟悉的地方，比較安心……",
    "上、上次在{place}拍的照片，我還留著……",
    "再訪……{place}的時間，還是流得好慢……喜歡。",
    "這、這次我有進步喔，在{place}敢自己去買東西了……",
    "{place}的聲音，我記得……回去寫進歌裡……",
    "又來了……{place}，請多指教……",
    "熟、熟悉的風景，讓我比較敢抬頭看大家了……",
  ],
  虹夏: [
    "{place}再訪，這次的行程我排得更順了，大家跟我來！",
    "上次沒逛完的{place}，這次一次補齊喔。",
    "又來{place}了，大家的表情比上次更放鬆了呢。",
    "{place}的伴手禮這次多買一點，{name}的份也算進去了。",
    "再訪就是要慢慢逛，{place}的每個角落都值得再看一次。",
    "上次在{place}的合照還在手機裡，這次再拍一張新的！",
    "{place}，我們又來打擾了。這次也要玩得盡興喔。",
    "熟悉的地方最適合充電，{place}果然是我們的能量站。",
  ],
  涼: [
    "……{place}。又來了。{food}，兩份。",
    "再訪。……上次的{food}，還想吃。",
    "……{place}的風，還是那個低音。",
    "熟悉的地方。……不用看地圖，省力。",
    "……{place}。嗯，還是很好。",
    "上次沒吃到的，這次補。……{food}。",
    "……再訪{place}，為了吃的。還有風景。",
    "肚子餓了。……先去吃{food}。",
  ],
};

const ACTIVITY_REPLIES = [
  "{activity}的時候笑聲停不下來，這一站閃閃發亮，已經寫進我們的旅行筆記裡了！",
  "一起{activity}，拍了好多照片！{name}，回去一張一張給你看喔！",
  "{activity}大成功！{place}的這一刻，要當作寶物收藏起來！",
  "慢慢地{activity}，心情也跟著放鬆了。旅行就是要這樣！",
  "{activity}的時候，大家的表情都好棒，這趟來對了！",
  "{name}，{activity}的感想只有一句話：下次還要一起來！",
];
const FOOD_REPLIES = [
  "{food}好好吃！旅行就是要這樣慢慢享受，{name}下次也要一起來喔！",
  "吃到{food}的瞬間，四個人一起發出了幸福的聲音！",
  "{food}果然是{place}的名物，涼前輩已經想買第二份了。",
  "熱呼呼的{food}，疲勞都融化了。美食就是旅行的閃亮時刻！",
  "{food}的味道要記下來，回去寫進旅行筆記的第一頁！",
  "{name}，{food}我幫你試吃過了，滿分！下次一起來吃！",
];
const ONSEN_REPLIES_A = [
  "{activity}之後，疲勞都融化了，整個人閃閃發亮地復活！{name}，這一站要寫進旅行筆記的第一頁！",
  "穿著浴衣{activity}，木屐的聲音像節拍一樣，溫泉旅行大成功！",
  "足湯的暖意從腳底傳到心裡，{place}的充電效果滿分！",
  "蒸氣裡的{place}好夢幻，大家的表情都融化了呢。",
];
const ONSEN_REPLIES_B = [
  "{food}熱呼呼的，泡完足湯吃剛剛好，幸福感滿分！",
  "吃到{food}，溫泉旅行的儀式感就完整了！",
  "{food}好好吃，涼前輩的眼睛都亮了，{name}下次也要一起來！",
  "溫泉街的{food}，是只有在{place}才吃得到的味道喔。",
];
const REVISIT_REPLIES_A = [
  "再訪{place}，熟悉的風景還是那麼閃亮，這次的回憶也要好好收藏！",
  "和上次一樣開心，甚至更開心！{place}果然是我們的能量站。",
  "{name}，再訪的感想是：好地方來幾次都不會膩！",
  "這次在{place}拍的照片，要和上次的放在一起比較呢。",
];
const REVISIT_REPLIES_B = [
  "{food}還是那個味道！再訪就是要吃這一味，{name}下次一起來！",
  "吃到{food}的瞬間，上次的回憶全部回來了，好幸福！",
  "{food}果然不會讓人失望，涼前輩已經在看第二份了。",
  "再訪{place}的理由有一半是{food}，這是大家的共識。",
];

function comboLabel(members: string[]): string {
  if (members.length === 1) return `${members[0]}單人`;
  if (members.length === 2) return "兩人";
  if (members.length === 3) return "三人";
  return "四人";
}

function dialogueFor(
  members: string[],
  vars: Record<string, string>,
  seed: number,
  pools: Record<string, string[]>,
  soloPools?: Record<string, string[]>,
): string {
  if (members.length === 1 && soloPools) {
    const m = members[0]!;
    return `${m}：「${fill(pickBy(seed, soloPools[m] ?? soloPools["喜多"]!), vars)}」`;
  }
  return members
    .map((m, i) => `${m}：「${fill(pickBy(seed + i * 13, pools[m] ?? pools["喜多"]!), vars)}」`)
    .join("\n");
}

function effectsFor(seed: number, restful: boolean): [[number, number, number], [number, number, number]] {
  const a: [number, number, number] = restful
    ? [12 + (seed % 6), 12 + (seed % 4), -2]
    : [-(3 + (seed % 5)), 12 + (seed % 5), -(seed % 4)];
  const b: [number, number, number] = [
    restful ? 6 : -(seed % 3),
    10 + (seed % 4),
    10 + (seed % 7),
  ];
  return [a, b];
}

function newPlaceEvent(
  row: PlaceRow,
  region: "tw" | "jp" | "onsen-tw" | "onsen-jp",
): ExtraEvent {
  const [id, place, , detail, activity, food, memberStr] = row;
  const members = memberStr.split(",");
  const seed = hash(id);
  const vars = { place, detail, activity, food };
  const onsen = region.startsWith("onsen");
  const title = onsen
    ? `${region === "onsen-tw" ? "台灣" : "日本"}溫泉・${comboLabel(members)}：${place}`
    : `${region === "tw" ? "台灣" : "日本"}${comboLabel(members)}旅遊：${place}`;
  const speaker =
    members.length === 1 ? (SPEAKER_OF[members[0]!] ?? "喜多郁代") : "結束樂團";
  const [aEffects, bEffects] = effectsFor(seed, onsen);
  return [
    id,
    title,
    id,
    speaker,
    dialogueFor(members, vars, seed, onsen ? ONSEN_LINES : TRAVEL_LINES, SOLO_LINES),
    `一起${activity}`,
    fill(pickBy(seed + 3, onsen ? ONSEN_REPLIES_A : ACTIVITY_REPLIES), vars),
    aEffects,
    `品嚐${food}`,
    fill(pickBy(seed + 5, onsen ? ONSEN_REPLIES_B : FOOD_REPLIES), vars),
    bEffects,
  ];
}

// ---- Revisit events ----------------------------------------------------
// Existing travel/onsen events are revisited with the same members and
// the same correct local-scenery illustration, fresh dialogue and the
// same activity/food choices. First revisit = 再訪， second = 三訪.

type Region = "tw" | "jp" | "onsen-tw" | "onsen-jp";

function regionOfExisting(e: ExtraEvent): Region | null {
  const [id, title] = e;
  const onsen = title.includes("溫泉");
  if (id.startsWith("tw")) return onsen ? "onsen-tw" : "tw";
  if (id.startsWith("jp")) return onsen ? "onsen-jp" : "jp";
  return null;
}

function placeOf(title: string): string {
  const parts = title.split("：");
  return parts[parts.length - 1] ?? title;
}

function membersOf(dialogue: string): string[] {
  return dialogue
    .split("\n")
    .map((line) => line.split("：")[0] ?? "")
    .filter((m) => m in SPEAKER_OF);
}

function foodOf(label: string): string {
  return label
    .replace(/^品嚐/, "")
    .replace(/^去吃/, "")
    .replace(/^吃/, "")
    .replace(/^買/, "");
}

function revisitEvent(orig: ExtraEvent, region: Region, round: 1 | 2): ExtraEvent {
  const [origId, origTitle, image, , dialogue, aLabel, , , bLabel] = orig;
  const place = placeOf(origTitle);
  const members = membersOf(dialogue);
  const food = foodOf(bLabel);
  const seed = hash(`${origId}_r${round}`);
  const vars = { place, food, detail: place, activity: aLabel.replace(/^一起/, "") };
  const suffix = round === 1 ? "再訪" : "三訪";
  const title = region.startsWith("onsen")
    ? `${region === "onsen-tw" ? "台灣" : "日本"}溫泉・${comboLabel(members)}：${place}${suffix}`
    : `${region === "tw" ? "台灣" : "日本"}${comboLabel(members)}旅遊：${place}${suffix}`;
  const speaker =
    members.length === 1 ? (SPEAKER_OF[members[0]!] ?? "喜多郁代") : "結束樂團";
  const [aEffects, bEffects] = effectsFor(seed, region.startsWith("onsen"));
  const cleanA = aLabel.replace(/^一起一起/, "一起");
  return [
    `${origId}_r${round}`,
    title,
    image,
    speaker,
    dialogueFor(members, vars, seed, REVISIT_LINES, REVISIT_LINES),
    cleanA,
    fill(pickBy(seed + 3, REVISIT_REPLIES_A), vars),
    aEffects,
    bLabel,
    fill(pickBy(seed + 5, REVISIT_REPLIES_B), vars),
    bEffects,
  ];
}

function revisits(region: Region, total: number): ExtraEvent[] {
  const pool = [...EXTRA_EVENTS, ...TRAVEL_EVENTS].filter(
    (e) => regionOfExisting(e) === region,
  );
  const out: ExtraEvent[] = [];
  for (const e of pool) {
    if (out.length >= total) break;
    out.push(revisitEvent(e, region, 1));
  }
  // Second revisits （三訪） spread across the pool by hash order.
  const second = [...pool].sort((a, b) => hash(a[0]) - hash(b[0]));
  for (const e of second) {
    if (out.length >= total) break;
    out.push(revisitEvent(e, region, 2));
  }
  return out;
}

// Taiwan 93 + 36 new + 121 revisits = 250; Japan 90 + 36 + 124 = 250;
// onsen 17 + 18 new + 32 revisits = 67.
export const TRAVEL3_EVENTS: ExtraEvent[] = [
  ...NEW_TW.map((r) => newPlaceEvent(r, "tw")),
  ...revisits("tw", 121),
  ...NEW_JP.map((r) => newPlaceEvent(r, "jp")),
  ...revisits("jp", 124),
  ...NEW_ONSEN.map((r) =>
    newPlaceEvent(r, r[2] === "tw" ? "onsen-tw" : "onsen-jp"),
  ),
  ...revisits("onsen-tw", 14),
  ...revisits("onsen-jp", 18),
];
