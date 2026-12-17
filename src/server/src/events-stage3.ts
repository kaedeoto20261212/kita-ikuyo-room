// Concert / battle / story expansion to 1000 events (2026-12-12):
// concert category 1 -> 81 (+80), new battle win/lose category +100
// (50 wins, 50 losses), story 175 -> 252 (+77). New stage art
// (live3_*, battlew_*, battlel_*, story3_* in assets/ev) was generated
// from the user's 2D reference; reused illustrations are matched to
// the narration's setting and members. Battle events can also appear
// right after a real battle (matching its result) and grant small
// reputation / growth in chooseEvent.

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
    .map((m, i) => `${m}：「${fill(pickBy(seed + i * 17, pools[m] ?? pools["喜多"]!), vars)}」`)
    .join("\n");
}
function speakerOf(members: string[]): string {
  return members.length === 1
    ? (SPEAKER_OF[members[0]!] ?? "喜多郁代")
    : "結束樂團";
}

// ---- Concert events (80 = 16 settings x 5 themes) ----------------------
// [image, members, setting]
const LIVE_SETTINGS: [string, string, string][] = [
  ["live3_01", "喜多,小孤獨,虹夏,涼", "大舞台演唱會"],
  ["live3_02", "喜多,小孤獨", "主唱特寫的舞台"],
  ["live3_03", "小孤獨", "吉他獨奏的聚光燈下"],
  ["live3_04", "虹夏", "鼓組前的熱血舞台"],
  ["live3_05", "涼", "藍色燈光的貝斯舞台"],
  ["live3_06", "喜多,小孤獨,虹夏,涼", "公園街頭演出"],
  ["live3_07", "喜多,小孤獨,虹夏,涼", "文化祭體育館舞台"],
  ["live3_09", "喜多,小孤獨,虹夏,涼", "螢光棒海的舞台"],
  ["live3_10", "喜多,小孤獨", "咖啡廳不插電演出"],
  ["live3_11", "喜多,小孤獨", "小Live House雙吉他"],
  ["live3_12", "喜多,虹夏,涼", "音樂祭黃昏舞台"],
  ["live3_13", "喜多,小孤獨,虹夏,涼", "安可鞠躬的舞台"],
  ["live3_16", "虹夏,涼", "節奏組雙人舞台"],
  ["live3_17", "喜多,小孤獨,虹夏,涼", "屋頂黃昏小型演出"],
  ["live3_18", "喜多", "街角彈唱"],
  ["concert", "喜多,小孤獨,虹夏,涼", "Live House主舞台"],
];
const LIVE_THEMES = ["開場曲", "新歌首演", "觀眾點歌", "安可曲", "壓軸大合唱"];

const LIVE_LINES: Record<string, string[]> = {
  喜多: [
    "{name}，{setting}的{theme}要開始了！喜多氣場全開，閃閃發亮地唱給你聽！",
    "{theme}的副歌一響起來，全場的螢光棒都亮了！這就是結束樂團的閃亮時刻！",
    "在{setting}唱{theme}，心跳跟鼓點一樣快！{name}，應援拜託你了！",
    "{theme}是我最喜歡的一首，{setting}的燈光把大家都照得閃閃發亮！",
    "聽到了嗎，觀眾的歡呼聲！{setting}的{theme}，大成功預感！",
    "把{theme}唱到最後一個音，{setting}的星星都比不上我們閃亮！",
    "{name}，{theme}的歌詞裡有你的名字喔，仔細聽！",
    "{setting}的空氣都在震動，{theme}就是要這樣熱血才對！",
  ],
  小孤獨: [
    "{setting}的{theme}……觀、觀眾好多，但吉他的聲音很穩，我可以……",
    "間、間奏要來了……{theme}的這一段，我練了一萬次……！",
    "{theme}……彈完的那一刻，好像聽見有人喊我的名字……",
    "在{setting}彈{theme}，手指自己動起來了……好開心……",
    "燈、燈光好亮……但{theme}的旋律，讓我忘記緊張了……",
    "{theme}的吉他solo……這次，我要閃閃發亮地彈完……！",
  ],
  虹夏: [
    "{setting}的{theme}，節奏交給我！大家跟著鼓點一起搖！",
    "開場前檢查過了，{theme}的編排完美！{name}，準備好應援了嗎？",
    "{theme}的最後一段要加速喔，大家跟上我的鼓點！",
    "在{setting}打{theme}，觀眾的笑臉看得一清二楚，太棒了！",
    "{theme}結束後有安可的預感，大家先別走喔！",
    "結束樂團的{theme}，要讓{setting}的每個人都記住我們！",
  ],
  涼: [
    "……{setting}的{theme}。貝斯線，穩的。",
    "{theme}的低音，震得地板都在跳。……不錯。",
    "……觀眾的熱度，比預期高。{theme}，繼續。",
    "慶功宴吃什麼。……先把{theme}彈完再說。",
    "……{setting}的音響，不錯。貝斯很沉。",
    "{theme}結束後，拉麵。……這是約定。",
  ],
};
const LIVE_REPLIES_A = [
  "{name}的應援聲傳到台上了！{theme}唱完的那一刻，全場一起歡呼，太閃亮了！",
  "應援大成功！{setting}的熱度衝上最高點，結束樂團又往前一步了！",
  "聽到{name}的聲音，我的歌聲都更有力量了！{theme}，完美落幕！",
  "全場合唱{theme}的副歌，螢光棒像星星的海洋，感動到想哭！",
];
const LIVE_REPLIES_B = [
  "安可曲全場合唱！{name}，這就是結束樂團的閃亮時刻，謝謝你一直在我們身邊！",
  "安可的歡呼聲停不下來！{setting}的夜晚，要寫進我們的歷史裡！",
  "多唱了一首，觀眾的螢光棒還在搖！下次的舞台也要閃閃發亮！",
  "安可大成功！回去的路上，大家還在哼{theme}的旋律呢。",
];

function concertEvents(): ExtraEvent[] {
  const out: ExtraEvent[] = [];
  let n = 0;
  for (const [image, memberStr, setting] of LIVE_SETTINGS) {
    for (const theme of LIVE_THEMES) {
      n += 1;
      const id = `liveev_${String(n).padStart(3, "0")}`;
      const members = memberStr.split(",");
      const seed = hash(id);
      const vars = { setting, theme };
      out.push([
        id,
        `演唱會：${setting}・${theme}`,
        image,
        speakerOf(members),
        dialogueFor(members, vars, seed, LIVE_LINES),
        "在台下大聲應援",
        fill(pickBy(seed + 3, LIVE_REPLIES_A), vars),
        [-(4 + (seed % 4)), 16 + (seed % 8), -(3 + (seed % 4))],
        "一起合唱安可曲",
        fill(pickBy(seed + 5, LIVE_REPLIES_B), vars),
        [-(5 + (seed % 4)), 18 + (seed % 8), -(4 + (seed % 4))],
      ]);
    }
  }
  return out;
}

// ---- Battle win/lose events (50 + 50) ----------------------------------
// [opponent, genre]
const OPPONENTS: [string, string][] = [
  ["星屑節拍", "流行搖滾"], ["午夜汽水", "City Pop"], ["霓虹貓耳", "電子流行"],
  ["放學後天文社", "青春搖滾"], ["藍色電車", "獨立搖滾"], ["草莓電波", "偶像流行"],
  ["黑膠唱片行", "爵士融合"], ["暴走便當盒", "龐克"], ["月台的貓", "民謠"],
  ["彩虹階梯", "流行"], ["深海廣播", "夢幻流行"], ["熱血啦啦隊", "應援搖滾"],
  ["櫻花前線", "青春流行"], ["故障機器人", "電子搖滾"], ["蜂蜜檸檬水", "清新流行"],
  ["夜市人生", "台式搖滾"], ["銀河鐵道", "太空搖滾"], ["布丁軍團", "可愛流行"],
  ["暴風雨前夕", "金屬"], ["舊書店的午後", "不插電民謠"], ["閃電五連鞭", "高速龐克"],
  ["溫泉旅館組合", "昭和歌謠"], ["量子糾纏", "實驗電子"], ["傳說中的學姊團", "全能搖滾"],
  ["放學後喫茶店", "療癒流行"],
];
const WIN_TURNS = ["副歌決勝", "吉他Solo反超", "全場合唱", "鼓點爆發", "貝斯低音壓制"];
const LOSE_TURNS = ["副歌被壓過", "節奏被帶走", "觀眾熱度被搶走", "安可曲惜敗", "最後衝刺落後"];

// [image, members, setting]
const WIN_SETTINGS: [string, string, string][] = [
  ["battlew_01", "喜多,小孤獨,虹夏,涼", "勝利的舞台"],
  ["battlew_02", "喜多", "歡呼聲中的舞台"],
  ["battlew_03", "小孤獨", "彩帶飛舞的舞台"],
  ["battlew_04", "虹夏", "鼓組前的慶祝"],
  ["battlew_05", "涼", "舞台上的貝斯手"],
  ["battlew_06", "喜多,小孤獨,虹夏,涼", "後台慶功蛋糕"],
  ["battlew_07", "喜多,小孤獨,虹夏,涼", "粉絲的花束"],
  ["battlew_08", "喜多,小孤獨", "舞台上的擊掌"],
  ["battlew_09", "喜多,小孤獨,虹夏,涼", "勝利後的安可"],
  ["battlew2_trophy", "喜多,小孤獨,虹夏,涼", "勝利的獎盃"],
  ["battlew2_jump", "喜多,小孤獨,虹夏,涼", "舞台上的跳躍"],
  ["battlew2_sunrise", "喜多,小孤獨,虹夏,涼", "勝利後的日出街道"],
  ["battlew2_sunset_walk", "喜多,小孤獨,虹夏,涼", "夕陽下的歸途"],
  ["battlew2_confetti", "喜多,小孤獨,虹夏", "彩帶飛舞的慶祝"],
  ["scene_after_live", "喜多,小孤獨,虹夏,涼", "演出後的夜街"],
  ["battlew2_hug", "喜多,小孤獨,涼", "後台的擁抱"],
  ["battlew2_flowers", "喜多,小孤獨,虹夏", "粉絲的花束"],
  ["scene_kita_aura", "喜多", "閃亮氣場的舞台"],
];
const LOSE_SETTINGS: [string, string, string][] = [
  ["battlel_01", "喜多,虹夏,涼", "後台的長椅"],
  ["battlel_02", "喜多,虹夏", "後台的安慰"],
  ["battlel_03", "喜多,小孤獨", "抱著吉他的後台"],
  ["battlel_04", "虹夏", "檢討筆記"],
  ["battlel_05", "涼", "敗北後的拉麵店"],
  ["battlel_06", "喜多,小孤獨,虹夏,涼", "觀眾席看對手演出"],
  ["battlel_07", "喜多,虹夏,涼", "練團室加練"],
  ["battlel_08", "喜多", "黃昏的Live House門口"],
  ["battlel_09", "喜多,小孤獨,虹夏,涼", "後台的約定"],
  ["live3_14", "小孤獨,虹夏,涼", "試音時的反省"],
  ["battlel2_hands", "喜多,小孤獨,虹夏,涼", "約定的疊手"],
  ["battlel2_review", "喜多,小孤獨,虹夏,涼", "檢討錄影的桌邊"],
  ["battlel2_watching", "喜多,小孤獨,虹夏,涼", "觀眾席看對手演出"],
  ["battlel2_empty_stage", "喜多", "空舞台的反省"],
  ["scene_bocchi_box", "小孤獨", "紙箱裡的吉他"],
  ["kita_ryo", "喜多,涼", "拉麵店的檢討"],
  ["scene_ramen", "喜多", "熱呼呼的拉麵"],
  ["scene_ryo_nap", "涼", "抱著貝斯午睡"],
];

const WIN_LINES: Record<string, string[]> = {
  喜多: [
    "贏了！對上{opponent}的{turn}，{name}你聽到了嗎，觀眾的歡呼聲！結束樂團又往前一步了！",
    "{opponent}的{genre}真的好強，但{turn}的那一刻，我就知道我們贏了！太閃亮了！",
    "對戰勝利！{setting}的燈光和歡呼聲，都是我們的！{name}，謝謝你的應援！",
    "贏啦！{turn}的時候全場一起唱，{opponent}也被我們的熱度感染了呢！",
    "{name}，結束樂團贏了{opponent}！這場勝利要寫進樂團的歷史裡！",
    "{opponent}戰的{turn}，心跳快到不行，但我們做到了！閃閃發亮的勝利！",
  ],
  小孤獨: [
    "贏、贏了……{turn}的吉他，我彈完了……{opponent}好強，但我們贏了……！",
    "觀、觀眾在喊結束樂團……{setting}的燈光好亮，眼睛有點濕濕的……",
    "{opponent}的吉他手好厲害……但{turn}的時候，我沒有逃……！",
    "贏了……回去要把{turn}的那一段，再練一百次……",
  ],
  虹夏: [
    "贏了！{opponent}的{genre}節奏超穩，但我們的{turn}更勝一籌！",
    "{setting}的歡呼聲停不下來，大家的笑臉就是最好的獎勵！",
    "對戰勝利！回去開慶功宴，{name}也要一起喔！",
    "{turn}的鼓點，我打得比練習時還好！這就是舞台的魔法呢。",
  ],
  涼: [
    "……贏了。{opponent}的貝斯，不錯。但我們更沉。",
    "{turn}……低音壓過去了。慶功宴，拉麵。",
    "……{setting}的歡呼聲，很吵。但不討厭。",
    "贏了。……下次的對手，更強一點也沒關係。",
  ],
};
const LOSE_LINES: Record<string, string[]> = {
  喜多: [
    "輸了……{opponent}的{genre}真的好強，{turn}的時候被比下去了。{name}，下次我們一定贏回來！",
    "唔，這次輸給{opponent}了……不過{setting}看到的演出，讓我學到好多。回去加倍練團！",
    "{turn}的那一刻好不甘心……但結束樂團的進化，才正要開始喔！",
    "輸了有點想哭，但{name}在身邊，我又能笑出來了。下次閃亮復仇！",
    "{opponent}戰落敗……把這份不甘心寫進新歌裡，下次舞台見真章！",
    "這次先讓給{opponent}！{setting}的我們，約好了要變得更強！",
  ],
  小孤獨: [
    "輸、輸了……{turn}的時候，我的吉他被壓過去了……對不起大家……",
    "{opponent}的吉他手……好耀眼。我、我也要變成那樣……",
    "在{setting}看著對手的演出……學到了好多。回去練一萬次……",
    "不、不甘心……但下次，我想在{turn}的時候站出來……",
  ],
  虹夏: [
    "輸了呢。{opponent}的{genre}完成度好高，我們的{turn}還差一點。回去檢討！",
    "{setting}的大家雖然失落，但眼睛裡有火。下次一定要贏回來！",
    "敗北也是養分。{opponent}戰學到的東西，寫進檢討筆記裡了。",
    "先吃點好吃的補充體力，明天開始加倍練團喔，大家！",
  ],
  涼: [
    "……輸了。{opponent}的低音，很沉。學到了。",
    "{turn}……被帶走了。回去練貝斯。先吃拉麵。",
    "……不甘心。但{setting}的演出，不錯看。",
    "下次贏回來。……這是約定。",
  ],
};
const WIN_REPLIES_A = [
  "慶功宴大成功！大家笑著回顧{turn}的那一刻，{name}，這場勝利有你的一份喔！",
  "乾杯！{opponent}戰的勝利，是結束樂團全員和{name}一起拿下的！",
  "慶功的蛋糕好甜，勝利的滋味更甜！下次對戰也要閃閃發亮！",
];
const WIN_REPLIES_B = [
  "把勝利寫進樂團日記，{turn}的那一頁要貼上金色貼紙！",
  "檢討會變成慶祝會，大家約好下次要挑戰更強的對手！",
  "{name}，勝利的紀錄就交給你保管了。結束樂團的傳說，繼續寫下去！",
];
const LOSE_REPLIES_A = [
  "檢討會開完了，{turn}的課題都記下來了。下次對戰，閃亮復仇！",
  "把不甘心化成練習的動力，大家的眼神都變了。結束樂團，進化中！",
  "{name}陪我們檢討到最後，謝謝你。下次的舞台，我們會更強！",
];
const LOSE_REPLIES_B = [
  "吃飽了，心情也整理好了。敗北的滋味配拉麵，意外地勵志呢。",
  "美食治癒了失落，大家約好明天開始加倍練團！",
  "{name}請的這一餐，是復仇的燃料。下次贏回來請你吃慶功宴！",
];

function battleEvents(win: boolean): ExtraEvent[] {
  const out: ExtraEvent[] = [];
  const settings = win ? WIN_SETTINGS : LOSE_SETTINGS;
  const turns = win ? WIN_TURNS : LOSE_TURNS;
  for (let i = 0; i < 50; i++) {
    const [opponent, genre] = OPPONENTS[i % OPPONENTS.length]!;
    const turn = turns[Math.floor(i / OPPONENTS.length) % turns.length]!;
    const [image, memberStr, setting] = settings[i % settings.length]!;
    const members = memberStr.split(",");
    const id = `${win ? "battlewin" : "battlelose"}_${String(i + 1).padStart(3, "0")}`;
    const seed = hash(id);
    const vars = { opponent, genre, turn, setting };
    out.push([
      id,
      win ? `對戰勝利：擊敗${opponent}・${turn}` : `對戰敗北：惜敗${opponent}・${turn}`,
      image,
      speakerOf(members),
      dialogueFor(members, vars, seed, win ? WIN_LINES : LOSE_LINES),
      win ? "開慶功宴慶祝" : "一起檢討敗因",
      fill(pickBy(seed + 3, win ? WIN_REPLIES_A : LOSE_REPLIES_A), vars),
      win ? [-3, 18 + (seed % 8), -2] : [-2, 6 + (seed % 5), -2],
      win ? "把勝利寫進日記" : "吃點好吃的打氣",
      fill(pickBy(seed + 5, win ? WIN_REPLIES_B : LOSE_REPLIES_B), vars),
      win ? [0, 15 + (seed % 6), 8] : [4, 9 + (seed % 5), 12],
    ]);
  }
  return out;
}

// ---- Story events (77) ---------------------------------------------------
// [image, members, title, situation]
const STORY_ROWS: [string, string, string, string][] = [
  ["story3_01", "喜多,小孤獨", "深夜便利商店", "深夜的便利商店燈火通明，架上是滿滿的零食和飲料"],
  ["story3_02", "喜多,小孤獨,虹夏,涼", "公園野餐日", "櫻花樹下的野餐墊上，擺滿了三明治和果汁"],
  ["story3_03", "虹夏,涼", "唱片行挖寶", "唱片行的黑膠架前，兩個人翻著老唱片"],
  ["story3_04", "喜多,虹夏", "試新髮型", "鏡子前試著新髮型，髮夾和緞帶擺了一桌"],
  ["story3_05", "小孤獨", "貓咪咖啡廳", "貓咪咖啡廳裡，貓咪在腳邊蹭來蹭去"],
  ["story3_06", "喜多,小孤獨,虹夏,涼", "雨天撐傘回家", "雨天的街道上，四把傘並排走著"],
  ["story3_07", "喜多", "廚房的圍裙時光", "繫著圍裙在廚房試做新料理，鍋子冒著香氣"],
  ["story3_08", "喜多,小孤獨,虹夏,涼", "圖書館讀書會", "圖書館的長桌上，課本和筆記攤開來"],
  ["story3_09", "喜多,涼", "遊戲中心對決", "遊戲中心的機台前，螢幕閃著分數"],
  ["scene_toast", "喜多,小孤獨,虹夏,涼", "演出後的乾杯", "夜晚的咖啡廳裡，四個人拿著果汁乾杯"],
  ["scene_album", "喜多,小孤獨,虹夏,涼", "翻看樂團相簿", "沙發上翻著樂團的相簿，每一頁都是回憶"],
  ["scene_arrangement", "喜多,小孤獨,虹夏,涼", "編曲會議", "錄音室的桌上攤著樂譜和筆記型電腦"],
  ["scene_backstage_photo", "喜多,小孤獨,虹夏,涼", "後台合照", "後台的鏡子前，四個人拿著樂器合照"],
  ["scene_baking", "喜多", "烤蛋糕的午後", "烤箱裡的蛋糕慢慢膨脹，廚房都是甜香"],
  ["scene_bath", "喜多", "泡澡前的放鬆", "穿著睡衣在浴室門口，熱水冒著蒸氣"],
  ["scene_birthday", "喜多,小孤獨,虹夏,涼", "生日派對", "生日蛋糕和氣球，房間裡都是笑聲"],
  ["scene_bocchi_box", "小孤獨", "紙箱裡的吉他手", "躲在紙箱裡彈吉他，是最安心的角落"],
  ["scene_bocchi_shift", "小孤獨", "咖啡廳打工日", "繫著圍裙在咖啡廳櫃台，努力招呼客人"],
  ["scene_breakfast", "喜多", "元氣早餐", "餐桌上是烤土司和荷包蛋，陽光灑進來"],
  ["scene_cat", "喜多", "公園的貓咪", "櫻花樹下，一隻貓咪走過來蹭了蹭"],
  ["scene_change_strings", "喜多", "地板上的換弦時光", "坐在地板上幫吉他換新弦，工具擺了一排"],
  ["scene_cleaning", "喜多,虹夏", "舞台打掃時間", "拿著拖把打掃舞台，音響擦得亮晶晶"],
  ["scene_closing", "喜多,虹夏", "打烊的鑰匙", "夜晚的Live House門口，準備鎖門回家"],
  ["scene_club_recruit", "喜多", "社團招募海報", "走廊上貼著輕音部的招募海報"],
  ["scene_club_room", "喜多,小孤獨", "社團教室的合奏", "放學後的社團教室，兩把吉他輕輕合奏"],
  ["scene_convenience", "喜多", "便利商店的布丁", "便利商店的甜點櫃前，布丁在閃閃發亮"],
  ["scene_cooking_fail", "喜多", "料理大失敗", "鍋子裡冒著煙，料理之路還很長"],
  ["scene_dance", "喜多", "房間裡的舞蹈練習", "跟著音樂在房間裡練習新舞步"],
  ["scene_demo_studio", "喜多,小孤獨,虹夏,涼", "錄製Demo", "錄音室裡戴著耳機，錄下新歌的Demo"],
  ["scene_diary", "喜多", "寫樂團日記", "檯燈下寫著今天的樂團日記"],
  ["scene_drink_menu", "喜多,虹夏", "新飲料菜單", "咖啡廳櫃台前試喝新調的飲料"],
  ["scene_festival_cafe", "喜多,小孤獨", "文化祭女僕咖啡", "文化祭的教室變成女僕咖啡廳，客人絡繹不絕"],
  ["scene_festival_prep", "喜多,小孤獨,虹夏,涼", "文化祭海報製作", "教室裡做著文化祭的海報和佈置"],
  ["scene_gift", "喜多", "挑選禮物", "禮品店的架子前，挑著要送大家的禮物"],
  ["scene_graduation", "喜多", "鋼琴前的回憶", "音樂教室的鋼琴前，彈著畢業的旋律"],
  ["scene_group_chat", "喜多,小孤獨,虹夏,涼", "咖啡廳群組聊天", "咖啡廳裡四個人看著手機，群組訊息跳個不停"],
  ["scene_gym", "喜多", "體育課的汗水", "體育館裡的體育課，汗水和笑聲一起飛"],
  ["scene_hair_tie", "喜多", "整理吉他包", "出門前整理吉他包，備弦和撥片都確認好了"],
  ["scene_homework", "喜多", "作業與吉他的拉鋸", "書桌上是作業，旁邊的吉他在呼喚"],
  ["scene_icecream", "喜多", "聖代的幸福", "咖啡廳的聖代高高疊起，草莓在最上面"],
  ["scene_kita_aura", "喜多", "氣場全開的瞬間", "舞台燈光下，喜多氣場閃閃發亮"],
  ["scene_fan_letter", "喜多", "寫給粉絲的信", "桌上攤著信紙，一字一句寫給粉絲"],
  ["scene_library", "喜多", "圖書館的樂譜", "圖書館的書架間，找到一本舊樂譜"],
  ["scene_lunch_trade", "喜多,小孤獨", "交換便當菜", "教室裡交換便當的菜色，玉子燒最受歡迎"],
  ["scene_merch", "喜多,小孤獨,虹夏,涼", "周邊製作日", "桌上擺滿徽章和貼紙，周邊製作進行中"],
  ["scene_metronome", "喜多", "節拍器練習", "節拍器的滴答聲裡，一遍遍練習節奏"],
  ["scene_music_class", "喜多", "音樂課的歌聲", "音樂教室裡跟著鋼琴唱歌，陽光灑在窗邊"],
  ["scene_night_market", "喜多", "夜市小吃巡禮", "夜市的燈籠下，小吃攤的香氣撲鼻"],
  ["scene_nijika_photo", "虹夏", "看著舊照片", "拿著舊照片，笑著回憶樂團的起點"],
  ["scene_oversleep", "喜多", "睡過頭的早晨", "鬧鐘響了又響，睡過頭的早晨手忙腳亂"],
  ["scene_package", "喜多", "拆包裹的驚喜", "拆開包裹，裡面是期待已久的新裝備"],
  ["scene_photo_walk", "喜多", "公園相機散步", "拿著相機在公園散步，拍下閃亮的瞬間"],
  ["scene_playlist", "喜多", "歌單的午後", "戴著耳機窩在沙發上，聽著新歌單"],
  ["scene_poster_wall", "喜多,小孤獨,虹夏,涼", "貼海報大作戰", "牆上貼滿樂團的海報，房間變成展示牆"],
  ["scene_promise", "喜多,小孤獨,虹夏,涼", "夕陽下的約定", "夕陽下四個人坐成一排，約定要登上大舞台"],
  ["scene_rain_commute", "喜多", "水窪映著天空", "撐著傘走在雨天的上學路上，水窪映著天空"],
  ["scene_rain_window", "喜多", "雨窗與熱可可", "窗外下著雨，手裡捧著熱可可"],
  ["scene_rainbow", "喜多", "陽台上的彩虹", "雨後的陽台，天邊掛著一道彩虹"],
  ["scene_ramen", "喜多", "拉麵的幸福", "拉麵店的櫃台前，熱呼呼的湯麵冒著蒸氣"],
  ["scene_relay", "喜多", "接力賽的衝刺", "操場上的接力賽，接力棒傳到手裡"],
  ["scene_rooftop", "喜多,小孤獨", "屋頂便當", "學校屋頂上吃便當，風吹得很舒服"],
  ["scene_ryo_borrow", "喜多,涼", "咖啡廳借書", "咖啡廳裡，涼前輩借了一本貝斯的書"],
  ["scene_ryo_nap", "涼", "抱著貝斯午睡", "沙發上抱著貝斯午睡，睡得很沉"],
  ["scene_school_lunch", "喜多", "教室的午餐時間", "教室裡的午餐時間，笑聲此起彼落"],
  ["scene_selfie", "喜多", "夕陽自拍", "夕陽下舉起手機，拍下閃亮的自拍"],
  ["scene_sleepy", "喜多", "抱著枕頭入睡", "抱著枕頭，慢慢進入夢鄉"],
  ["scene_starry", "喜多", "望遠鏡看星星", "陽台上的望遠鏡，對準了滿天星星"],
  ["scene_stream_qa", "喜多", "直播問答時間", "直播的鏡頭前，回答粉絲的問題"],
  ["scene_study", "喜多", "讀書與音樂", "書桌前讀書，耳機裡是輕柔的音樂"],
  ["scene_sunset_classroom", "喜多", "黃昏的教室", "黃昏的教室裡，夕陽把課桌染成金色"],
  ["scene_tea_meeting", "虹夏,小孤獨,涼", "下午茶會議", "下午茶的桌上，蛋糕和紅茶擺得整整齊齊"],
  ["scene_tidy", "喜多", "整理房間大作戰", "把房間整理得閃閃發亮，吉他放在最顯眼的位置"],
  ["scene_wardrobe", "喜多", "挑選演出服", "衣櫃前挑著下次演出的服裝"],
  ["scene_watering", "喜多", "陽台澆花", "陽台上的植物喝飽了水，葉子閃閃發亮"],
  ["kita", "喜多", "閃閃發亮的日常", "房間裡抱著吉他，喜多氣場全開"],
  ["guitar", "喜多", "練團室的吉他", "練團室裡專心彈著吉他，音符飛舞"],
  ["snack", "喜多", "零食時間", "桌上擺滿零食，休息時間最幸福"],
];

const STORY_LINES: Record<string, string[]> = {
  喜多: [
    "{name}，{situation}。這種閃閃發亮的日常，我最喜歡了！",
    "{situation}……嘿嘿，平凡的日子也能閃閃發亮喔，{name}！",
    "你看你看，{situation}。想把這一刻拍下來給你看！",
    "{situation}。這種時候就會想，音樂和日常都是寶物呢。",
    "{name}，{situation}。今天的喜多氣場也是滿格喔！",
    "{situation}……啊，腦袋裡又浮現新歌的旋律了！",
    "這種小小的幸福，{situation}，要好好收藏起來！",
    "{situation}。{name}，下次要一起喔，約好了！",
  ],
  小孤獨: [
    "{situation}……這種安靜的時光，我、我喜歡……",
    "那、那個……{situation}。心裡暖暖的……",
    "{situation}。啊、啊，旋律又浮現了，記下來……",
    "和大家一起的話，{situation}，也沒那麼可怕了……",
    "{situation}……這種日子，想一直持續下去……",
    "玄、{name}，{situation}。我有好好享受喔……",
  ],
  虹夏: [
    "{situation}。大家的表情都好放鬆，這種日常最棒了。",
    "{name}，{situation}。偶爾這樣慢慢來，也很需要呢。",
    "{situation}。結束樂團的羈絆，就是這樣一點一滴累積的。",
    "拍照留念！{situation}，這種畫面要收藏起來。",
    "{situation}。下次 Live 的靈感，說不定就藏在這種日常裡。",
    "大家都辛苦了，{situation}，好好充電吧。",
  ],
  涼: [
    "……{situation}。嗯，不錯。",
    "{situation}。……肚子餓了。",
    "……這種日常，有低音的感覺。",
    "{situation}。……適合寫一首慢歌。",
    "……{name}。{situation}。還不錯的一天。",
    "拍照可以。但吃的要先買。……{situation}。",
  ],
};
const STORY_CHOICES: [string, string][] = [
  ["陪她一起享受", "在旁邊靜靜應援"],
  ["一起拍張照片", "先休息一下再說"],
  ["加入一起玩", "準備點心犒賞大家"],
  ["認真陪她練習", "幫忙記錄這一刻"],
];
const STORY_REPLIES_A = [
  "{name}陪著一起，日常都變得閃閃發亮了！今天也是幸福的一天！",
  "一起度過的時光最棒了，{name}，謝謝你一直在身邊！",
  "嘿嘿，這種小小的幸福，要寫進樂團日記裡收藏起來！",
  "有{name}在，平凡的日子也會發光呢！",
];
const STORY_REPLIES_B = [
  "在旁邊應援的{name}也閃閃發亮！休息一下，等等再一起玩喔。",
  "點心和應援都收到了，心裡暖暖的。{name}，謝謝你！",
  "記錄下來的這一刻，以後翻出來看一定會笑出來呢。",
  "慢慢來也沒關係，日常就是這樣一點一滴累積成寶物的。",
];

function storyEvents(): ExtraEvent[] {
  return STORY_ROWS.map(([image, memberStr, title, situation], i) => {
    const members = memberStr.split(",");
    const id = `storyev_${String(i + 1).padStart(3, "0")}`;
    const seed = hash(id);
    const vars = { situation, title };
    const [aLabel, bLabel] = pickBy(seed, STORY_CHOICES);
    return [
      id,
      title,
      image,
      speakerOf(members),
      dialogueFor(members, vars, seed, STORY_LINES),
      aLabel,
      fill(pickBy(seed + 3, STORY_REPLIES_A), vars),
      [-(seed % 3), 12 + (seed % 6), seed % 4],
      bLabel,
      fill(pickBy(seed + 5, STORY_REPLIES_B), vars),
      [4 + (seed % 5), 10 + (seed % 5), 6 + (seed % 6)],
    ] as ExtraEvent;
  });
}

export const STAGE3_EVENTS: ExtraEvent[] = [
  ...concertEvents(),
  ...battleEvents(true),
  ...battleEvents(false),
  ...storyEvents(),
];
