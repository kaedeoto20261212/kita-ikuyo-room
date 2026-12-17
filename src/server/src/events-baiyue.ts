// Taiwan Baiyue expansion (2026-12-14, user request): gacha pool
// grows by 108 events — 27 of Taiwan's famous 百岳 peaks x 4 variants
// （出發篇 / 攻頂篇 / 補給美食篇 / 日出雲海篇） in the new 台灣百岳
// album category. Each peak has one dedicated illustration
// (assets/ev/baiyue_<slug>.webp) drawn from the user's 2D reference:
// the members in the art, their hiking clothing (waterproof jackets,
// backpacks, trekking poles, boots) and actions match the narration,
// and the mountain-forest backgrounds are detailed semi-realistic
// painted scenery with each peak's own landmark (Jiaming Lake, the
// Dabajian barrel peak, Hehuan North's reflector panel, Xiangyang's
// famous juniper, ...). Ryo is always short blue hair. Dialogue is
// composed from per-member voice fragments filled with each peak's
// own detail, activities and food. The category collects into the
// album and leaves postcards （回憶） like the adventure categories
// (see actions.ts collectEvent).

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

// [slug, label, detail, act1, act2, food, members]
type PeakRow = [string, string, string, string, string, string, string];

const PEAKS: PeakRow[] = [
  ["yushan_main", "玉山主峰（3,952公尺）", "台灣最高峰的主峰石碑立在雲海之上，碎石坡被晨光染成金色", "從排雲山莊摸黑出發，拉著鐵鍊爬主峰碎石坡", "在玉山主峰石碑旁舉手歡呼合照", "排雲山莊的熱薑茶和滷蛋", "喜多,小孤獨,虹夏,涼"],
  ["xueshan", "雪山主峰（3,886公尺）", "台灣第二高峰的巨大圈谷和黑森林，冷杉林裡藏著雪山山莊", "穿過黑森林往雪山圈谷一步步爬", "在雪山主峰的石碑前看圈谷全景", "三六九山莊的熱可可和飯糰", "喜多,虹夏,涼"],
  ["xiuguluan", "秀姑巒山（3,825公尺）", "中央山脈最高峰，黃金草原稜線一路延伸到大水窟山屋", "走馬博拉斯橫斷的草原稜線往秀姑巒山前進", "在秀姑巒山頂眺望中央山脈群峰", "大水窟山屋的協作熱湯和白飯", "喜多,小孤獨,虹夏,涼"],
  ["nanhu", "南湖大山（3,742公尺）", "帝王之山的圈谷和五岩峰稜線，雲霧在鞍部流動", "翻過五岩峰的岩石稜線往南湖圈谷前進", "在南湖大山頂看帝王般的圈谷全景", "南湖山屋的熱奶茶和煎蛋", "喜多,小孤獨,虹夏"],
  ["yushan_east", "玉山東峰（3,869公尺）", "十峻之首的鳳尾岩刀刃稜線，兩側都是萬丈深淵", "拉著繩索小心翼翼爬玉山東峰的岩稜", "在玉山東峰頂回望主峰和雲海", "攻頂後獎勵自己的黑糖薑茶和羊羹", "喜多,涼"],
  ["qilai_north", "奇萊北峰（3,607公尺）", "黑色奇萊的稜線又陡又長，成功山屋藏在溪谷邊", "從成功山屋陡上奇萊北峰的黑色稜線", "在奇萊北峰頂迎著強風看群峰", "成功山屋的熱湯麵和薑茶", "喜多,小孤獨,虹夏,涼"],
  ["hehuan_main", "合歡主峰（3,417公尺）", "武嶺旁的緩坡草原開滿高山杜鵑，雲海就在腳下", "從武嶺慢慢散步上合歡主峰看杜鵑", "在合歡主峰的觀景台看日出雲海", "昆陽休息站的熱咖啡和茶葉蛋", "喜多,虹夏"],
  ["hehuan_east", "合歡東峰（3,421公尺）", "木棧道旁是舊滑雪纜車站遺址，箭竹草原一望無際", "走木棧道階梯爬合歡東峰", "在合歡東峰頂和滑雪山莊遺址合照", "松雪樓的熱薑茶和鬆餅", "喜多,小孤獨"],
  ["hehuan_north", "合歡北峰（3,422公尺）", "山頂有大大的白色反射板，紅毛杜鵑開滿草原，小溪營地在谷底", "沿草原稜線往合歡北峰的反射板走", "在反射板旁看夕陽把雲海染成粉紅色", "小溪營地的現煮泡麵加蛋", "喜多,小孤獨,虹夏,涼"],
  ["shimen", "石門山（3,237公尺）", "最容易親近的百岳，石階步道旁就是合歡群峰和雲海", "走石階步道輕鬆登上石門山", "在石門山頂揮手看合歡群峰", "武嶺的熱可可和關東煮", "喜多,虹夏,涼"],
  ["sancha", "三叉山・嘉明湖（3,496公尺）", "天使的眼淚嘉明湖像藍寶石躺在黃金草原上", "從嘉明湖避難山屋往三叉山和嘉明湖前進", "在嘉明湖畔看湖面倒映三叉山", "避難山屋的協作熱湯和滷肉飯", "喜多,小孤獨,虹夏,涼"],
  ["xiangyang", "向陽山（3,603公尺）", "向陽名樹的玉山圓柏扭曲著伸向天空，白木林靜靜站著", "經過向陽名樹往向陽山頂爬", "在向陽山頂看嘉明湖方向的雲海", "向陽山屋的熱薑茶和飯糰", "喜多,小孤獨,涼"],
  ["beidawu", "北大武山（3,092公尺）", "雲海的故鄉，檜谷山莊藏在鐵杉林裡，山頂能看見大海", "從檜谷山莊摸黑往北大武山頂爬", "在大武祠旁看雲海日出和遠方大海", "檜谷山莊的原住民風味熱湯", "喜多,虹夏,涼"],
  ["guanshan", "關山（3,668公尺）", "南台首岳的碎石陡坡，兩側深谷和雲海一起翻騰", "從庫哈諾辛山屋陡上關山的碎石坡", "在關山頂眺望南一段群峰", "山屋的熱奶茶和煎餅", "喜多,涼"],
  ["taguan", "塔關山（3,222公尺）", "南橫三星的巨木森林，苔蘚巨幹和蕨類在霧裡發光", "穿過巨木森林往塔關山頂爬", "在塔關山頂的巨木旁拍照留念", "登山口的熱薑茶和肉粽", "喜多,小孤獨,虹夏"],
  ["kuhanuoxin", "庫哈諾辛山（3,115公尺）", "南橫三星的稜線草原，庫哈諾辛山屋在鞍部等著旅人", "走稜線步道往庫哈諾辛山頂前進", "在庫哈諾辛山頂看關山和雲海", "庫哈諾辛山屋的熱湯和白飯", "喜多,虹夏"],
  ["bilu", "畢祿山（3,371公尺）", "中橫四辣的山頂俯瞰大禹嶺和立霧溪谷，稜線又長又陡", "陡上畢祿山的稜線挑戰中橫四辣", "在畢祿山頂看羊頭山和中橫公路", "攻頂飯糰配熱味噌湯", "喜多,小孤獨,虹夏,涼"],
  ["yangtou", "羊頭山（3,035公尺）", "中橫四辣的小辣，箭竹草原的山頂看得見立霧溪蜿蜒", "爬箭竹陡坡往羊頭山頂前進", "在羊頭山頂坐著吃飯糰看溪谷", "山頂野餐的飯糰和熱茶", "喜多,小孤獨"],
  ["pingfeng", "屏風山（3,250公尺）", "中橫四辣的超辣，松針營地的帳篷藏在高聳松林裡", "下切塔次基里溪再陡上屏風山", "在屏風山頂看奇萊群峰", "松針營地的現煮泡麵和熱可可", "喜多,涼"],
  ["baigu", "白姑大山（3,341公尺）", "中橫四辣的特辣，巨大的石瀑坡和白木林擋在山頂前", "爬過白姑大山的石瀑坡往山頂前進", "在白姑大山頂看雪山和中央尖山", "司宴池營地的熱湯麵", "喜多,虹夏,涼"],
  ["pintian", "品田山（3,524公尺）", "武陵四秀的品田斷崖拉著繩索橫渡，雪山山脈就在對面", "拉繩橫渡品田斷崖往品田山頂爬", "在品田山頂看雪山圈谷", "新達山屋的協作熱湯和煎蛋", "喜多,小孤獨,虹夏,涼"],
  ["taoshan", "桃山（3,325公尺）", "武陵四秀的桃山頂正對雪山，桃山瀑布在谷底閃亮", "從武陵農場陡上桃山看日出", "在桃山頂看雪山被朝陽染紅", "武陵農場的水蜜桃和熱茶", "喜多,虹夏"],
  ["zhijiayang", "志佳陽大山（3,345公尺）", "治腳癢的陡坡和巨木森林，瓢簞山屋藏在林間", "陡上志佳陽的治腳癢坡往山頂爬", "在志佳陽山頂看雪山和劍山", "瓢簞山屋的熱薑茶和泡麵", "喜多,小孤獨,涼"],
  ["dabajian", "大霸尖山（3,492公尺）", "世紀奇峰的酒桶狀巨岩聳立在草原上，九九山莊在遠方", "走大鹿林道和馬達拉溪往九九山莊前進", "在大霸尖山霸基仰望酒桶巨岩", "九九山莊的協作熱湯和白飯", "喜多,小孤獨,虹夏,涼"],
  ["xiaobajian", "小霸尖山（3,418公尺）", "陡峭的岩峰山頂，大霸尖山就聳立在身後", "拉繩爬小霸尖山的陡峭岩峰", "在小霸尖山頂回望大霸尖山", "攻頂獎勵的黑糖薑茶和羊羹", "喜多,虹夏,涼"],
  ["qilai_south", "奇萊南峰（3,358公尺）", "黃金大草原在日出時整片發亮，天池山莊在池畔等著", "走能高越嶺古道往天池山莊和奇萊南峰前進", "在奇萊南峰看黃金草原日出", "天池山莊的熱奶茶和煎餅", "喜多,小孤獨,虹夏,涼"],
  ["junda", "郡大山（3,265公尺）", "坐車比爬山還累的郡大林道，山頂雲海下是望鄉部落", "搭車搖過郡大林道再走稜線登郡大山", "在郡大山頂看玉山和雲海", "望鄉部落的愛玉冰和熱茶", "喜多,虹夏"],
];

// Kita's line per variant (the variant's own moment); the other
// members have pools referencing the peak's detail / action / food,
// so every line names its own peak.
const KITA_LINES: string[][] = [
  ["{name}，我們來爬{label}了！{detail}，登山裝備全套上身，喜多氣場全開，出發！", "{label}登山口到啦！{detail}，今天要{act1}，一步一步閃閃發亮地往上爬！"],
  ["攻頂成功！{label}的{detail}，站在台灣的屋脊上，整個世界都在腳下閃亮！", "{label}登頂啦！我們{act2}，百岳又收集一座，這張照片要當手機桌布！"],
  ["爬百岳就是要吃{food}！在{label}補充能量，喜多氣場重新充滿電！", "{food}上桌啦！{detail}，在高山上吃這個，幸福感直接爆表！"],
  ["{label}的日出太美了！{detail}，晨光把雲海染成金色，像新歌的副歌一樣閃亮！", "清晨的{label}！我們{act2}，這一頁要寫進百岳筆記的最前面！"],
];

const MEMBER_LINES: Record<string, string[]> = {
  小孤獨: ["{label}……好、好高……但{detail}，好漂亮……", "要、要{act}嗎……腿在抖，但……想跟大家一起爬上去……", "{detail}……這種景色，好像新歌的副歌……"],
  虹夏: ["{label}登山行程表完美！{detail}，大家跟上，別走散喔！", "補給和防曬都準備好了！{act}的時間到啦，氣氛剛剛好！", "結束樂團的{label}百岳之旅，正式開始！{detail}！"],
  涼: ["……{label}。{detail}。……不錯。", "……{act}。然後吃{food}。這是約定。", "……山頂的空氣，聞起來很自由。……喜歡。"],
};

const VARIANTS = ["・出發篇", "・攻頂篇", "・補給美食篇", "・日出雲海篇"];
const CHOICE_A: [string, string][] = [
  ["一起{act1}", "{act1}，一步一步往上爬，{label}的風景越來越閃亮！"],
  ["一起{act2}", "{act2}大成功！{label}的雲海和笑聲，就是這趟百岳之旅最閃亮的一頁！"],
  ["一起品嚐{food}", "{food}好好吃！{label}的味道要記一輩子，{name}下次也要一起來喔！"],
  ["一起{act2}", "{act2}的時候大家都安靜下來，{label}的日出閃閃發亮，已經寫進百岳筆記了！"],
];
const CHOICE_B: [string, string][] = [
  ["在登山口拍照留念", "登山口合照拍到了！{detail}，出發前的笑容最閃亮！"],
  ["在山頂深呼吸休息", "山頂的空氣好清新，大家一起深呼吸，充滿能量！"],
  ["再逛逛{label}步道", "吃飽後慢慢走步道，{detail}，幸福就是這麼簡單！"],
  ["下山吃{food}", "{food}好好吃！爬百岳就是要這樣慢慢享受，{name}下次也要一起來喔！"],
];
const EFFECTS_A: [number, number, number][] = [[-7, 14, -4], [-8, 18, -5], [-2, 13, 15], [-5, 17, -3]];
const EFFECTS_B: [number, number, number][] = [[-2, 13, -2], [6, 14, -2], [-4, 12, 2], [-3, 12, 14]];

export const BAIYUE_EVENTS: ExtraEvent[] = PEAKS.flatMap(
  ([slug, label, detail, act1, act2, food, memberStr]) => {
    const members = memberStr.split(",");
    return VARIANTS.map((variant, v) => {
      const id = `baiyue_${slug}_${v}`;
      const h = hash(id);
      const act = v === 0 ? act1 : v === 2 ? `品嚐${food}` : act2;
      const vars = { label, detail, act1, act2, food, act };
      const dialogue = members
        .map((m, i) => {
          const pool = m === "喜多" ? KITA_LINES[v]! : MEMBER_LINES[m]!;
          return `${m}：「${fill(pickBy(h + i * 23, pool), vars)}」`;
        })
        .join("\n");
      const [aLabel, aReply] = CHOICE_A[v]!;
      const [bLabel, bReply] = CHOICE_B[v]!;
      const ea = EFFECTS_A[v]!;
      const eb = EFFECTS_B[v]!;
      return [
        id,
        `台灣百岳：${label}${variant}`,
        `baiyue_${slug}`,
        speakerOf(members),
        dialogue,
        fill(aLabel, vars),
        fill(aReply, vars),
        [ea[0], ea[1] + (h % 3), ea[2]],
        fill(bLabel, vars),
        fill(bReply, vars),
        [eb[0], eb[1] + (h % 3), eb[2]],
      ] as ExtraEvent;
    });
  },
);
