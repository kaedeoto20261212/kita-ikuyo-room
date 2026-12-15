// 主線劇情 (2026-12-15): a light-novel style reader below the
// 老虎機 row. 玩家 supplies each part's cover, chapter
// illustrations and chapter text himself, chapter by chapter;
// the text below is his, verbatim — never rewrite or invent
// story content here. To add a chapter, append to the part's
// chapters (label / title / illustration / paragraphs, one
// string per paragraph); to add a part, append a new entry to
// STORY_PARTS. A chapter with no paragraphs yet shows
// （本章內容待補）.

import { useEffect, useRef, useState } from "react";
import { BookOpen, ChevronLeft, ChevronRight, X } from "lucide-react";
import coverS1 from "./assets/story-s1-cover.jpg";
import illusS1Ch1 from "./assets/story-s1-ch1.jpg";
import illusS1Ch2 from "./assets/story-s1-ch2.png";
import illusS1Ch3 from "./assets/story-s1-ch3.png";
import illusS1Ch4 from "./assets/story-s1-ch4.png";
import illusS1Ch5 from "./assets/story-s1-ch5.png";
import illusS1Ch6 from "./assets/story-s1-ch6.png";
import illusS1Ch7 from "./assets/story-s1-ch7.png";
import illusS1Ch8 from "./assets/story-s1-ch8.png";
import illusS1Ch9 from "./assets/story-s1-ch9.png";
import illusS1Ch10 from "./assets/story-s1-ch10.png";

type StoryChapter = {
  id: string;
  label: string;
  title: string;
  illustration: string | null;
  illustrationAlt: string;
  paragraphs: string[];
};

type StoryPart = {
  id: string;
  label: string;
  title: string;
  cover: string;
  coverAlt: string;
  chapters: StoryChapter[];
};

const STORY_PARTS: StoryPart[] = [
  {
    id: "s1",
    label: "第一部",
    title: "孤獨搖滾 第一季",
    cover: coverS1,
    coverAlt: "結束樂團四人在練團室：小孤獨抱著吉他害羞地看著喜多、虹夏與涼",
    chapters: [
      {
        id: "s1-ch1",
        label: "第一章",
        title: "翻轉孤獨",
        illustration: illusS1Ch1,
        illustrationAlt: "後藤一里戴著耳機，在昏暗的房間裡獨自彈著吉他",
        paragraphs: [
          "她叫後藤一里。",
          "一個不擅長與人交談、不知道如何交朋友，甚至連在教室裡自然地度過一天都覺得困難的普通女高中生。",
          "然而，她有一個秘密。",
          "她會彈吉他。",
          "而且，她非常喜歡音樂。",
          "某一天，當她看見電視上樂團成員接受訪問，聽見她們談論著音樂、演出與粉絲時，一個念頭突然在她心中萌芽。",
          "「如果我也組成樂團……是不是就能交到朋友了？」",
          "這個想法改變了她的生活。",
          "她開始每天練習吉他，將自己的演奏影片上傳網路，甚至給自己取了一個帥氣的名字——吉他英雄。",
          "在網路上，她可以自在地展現自己的音樂才華。",
          "但現實世界卻完全不同。",
          "即使經過了長時間的練習，即使吉他技巧已經相當出色，她依然沒有辦法主動向同學搭話。",
          "她期待著有人發現自己的才能。",
          "期待著有人邀請她加入樂團。",
          "期待著有一天，自己也能站在舞台上，成為眾人注目的焦點。",
          "可是，時間一天天過去。",
          "她依然是一個人。",
          "直到某天，一個背著鼓棒、充滿活力的女孩出現在她面前。",
          "伊地知虹夏。",
          "虹夏正在尋找吉他手，當她發現一里背著吉他時，彷彿看見了救星一般，毫不猶豫地向她提出邀請。",
          "「妳會彈吉他吧？要不要來我們的樂團？」",
          "那一瞬間，一里腦海裡浮現了無數畫面。",
          "舞台、燈光、觀眾、掌聲。",
          "她夢寐以求的機會，終於來了。",
          "然而，當她真正站在別人面前時，才發現自己連自我介紹都做不到。",
          "理想中的自己與現實中的自己，簡直是兩個完全不同的人。",
          "但也許，這正是她人生第一次真正踏出去的那一步。",
          "她還不知道，未來等待自己的會是什麼。",
          "也不知道這場偶然的相遇，將會讓她遇見更多重要的夥伴。",
          "她只知道，自己似乎終於有機會，不再孤單一人。",
        ],
      },
      {
        id: "s1-ch2",
        label: "第二章",
        title: "明天見",
        illustration: illusS1Ch2,
        illustrationAlt: "虹夏與後藤一里站在 STARRY 的吧台後方，旁邊立著票券價目表",
        paragraphs: [
          "在與虹夏相遇、並且開始參與結束樂團的活動後，後藤一里終於有機會朝著自己的音樂夢想前進。",
          "然而，組成樂團並不是只要會彈吉他就可以了。",
          "虹夏向她說明，想要在 Live House 舉辦演出，必須負擔一定的演出費用，也就是所謂的演出門票銷售責任。",
          "對一里來說，這無疑是個晴天霹靂。",
          "她好不容易才跨出社交的第一步，現在竟然還得面對金錢與工作的問題！",
          "為了籌措樂團活動所需的費用，一里只好接受虹夏的安排，前往虹夏姐姐經營的 Live House「STARRY」打工。",
          "但對一個連跟陌生人說話都會緊張的女孩而言，服務業簡直是地獄般的存在。",
          "想到隔天就要正式上班，一里便陷入了極度恐慌。",
          "她甚至開始想盡各種辦法，希望自己能夠逃過這場可怕的考驗。",
          "畢竟，比起在房間裡獨自練習吉他，面對客人、與同事交談，才是她真正無法攻略的關卡。",
          "然而，逃避並不能解決問題。",
          "在虹夏的鼓勵下，一里終究還是踏進了 STARRY。",
          "這間 Live House 不只是她工作的地方，也是結束樂團夢想開始成形的重要場所。",
          "她逐漸理解，樂團活動並不只有站在舞台上演奏的光鮮亮麗。",
          "在那背後，還有許多需要付出的努力。",
          "即使她不擅長與人相處，即使每一次開口都需要耗費巨大的勇氣，她仍然試著完成眼前的工作。",
          "而虹夏也讓她明白，Live House 不只是表演者展現音樂的場所，更是讓觀眾留下美好回憶的地方。",
          "這句話，讓一里開始重新思考自己參與樂團的意義。",
          "她或許還沒有辦法成為擅長社交的人，也還無法完全克服內心的恐懼。",
          "但至少，她已經願意為了自己的夢想，嘗試做出改變。",
          "對吉他英雄而言，這次的挑戰不是演奏技巧，而是如何在現實世界中踏出下一步。",
        ],
      },
      {
        id: "s1-ch3",
        label: "第三章",
        title: "火速增援",
        illustration: illusS1Ch3,
        illustrationAlt: "喜多燦笑著揮手，旁邊的後藤一里被她的光芒閃得睜不開眼",
        paragraphs: [
          "一個想交朋友的人，遇上了一個朋友很多的人",
          "對後藤一里而言，打工生活雖然已經開始，但她的社交能力並沒有因此獲得任何明顯改善。",
          "每天中午，當教室裡的同學們三五成群地聚在一起聊天時，她依然只能獨自坐在自己的座位上，默默享用午餐。",
          "看著周圍熱鬧的景象，一里不禁想像，如果自己也能有一群朋友，生活究竟會變成什麼模樣。",
          "就在這時，她想起了虹夏曾經提過的事情。",
          "結束樂團還需要新的團員！",
          "而且，學校裡似乎有一位很受歡迎、又會彈吉他的女孩。",
          "她的名字叫喜多郁代。",
          "喜多和一里完全是兩個世界的人。",
          "她有著開朗的笑容，擅長與人交流，身邊總是圍繞著朋友。光是看著她與同學們自然交談的模樣，就足以讓一里感受到一股無形的壓力。",
          "但一里還是鼓起勇氣，想試著接近她。",
          "畢竟，這不只是為了樂團，也是她難得能夠主動認識新朋友的機會。",
          "然而，喜多身上其實藏著一段不為人知的秘密。",
          "她曾經加入虹夏與涼的樂團，卻因為某些原因突然離開。",
          "更令人意外的是，她當初加入樂團的動機，以及她對吉他的真實程度，都與大家原本想像的不太一樣。",
          "當這段過去逐漸揭開時，一里也發現，原來看似完美的喜多，同樣有著自己的煩惱與不安。",
          "而一個擁有豐富社交能力的女孩，與一個幾乎沒有社交能力的女孩，竟然因為音樂而有了交集。",
          "對喜多而言，一里有著她所缺少的東西。",
          "那就是即使沒有任何觀眾，即使沒有人鼓掌，也能夠長年持續練習吉他的熱情。",
          "而對一里來說，喜多則是自己一直以來憧憬的那種女孩。",
          "兩個性格截然不同的人，終於有機會理解彼此。",
          "最後，喜多重新面對自己曾經逃避的事情，也開始認真思考自己與音樂之間的關係。",
          "她決定再次踏進 STARRY。",
          "這一次，她不再只是為了某個人而加入樂團，而是希望真正成為結束樂團的一員。",
          "至於一里……",
          "她可能還是會因為和人說話而緊張到快要靈魂出竅。",
          "但至少，她又多了一位可以一起演奏音樂的夥伴。",
          "四個人的樂團，終於朝著完整的方向邁進了一大步。",
        ],
      },
      {
        id: "s1-ch4",
        label: "第四章",
        title: "跳躍女孩們",
        illustration: illusS1Ch4,
        illustrationAlt: "涼在咖啡廳裡拿著歌詞筆記本，看著對面的後藤一里",
        paragraphs: [
          "四個人的結束樂團，終於迎來了正式開始活動的日子。",
          "自從喜多郁代重新加入之後，樂團總算補齊了所有成員。對虹夏而言，這是值得慶祝的事情；對喜多而言，則是重新追逐音樂夢想的機會。",
          "至於後藤一里，她仍然不太習慣身邊突然多出三個夥伴。尤其是喜多那充滿活力的笑容，每次出現在眼前，都讓她感覺自己的社交電量瞬間歸零。",
          "最近，喜多正在努力練習吉他。",
          "雖然她已經有一定的音樂基礎，但要同時兼顧吉他的演奏與歌唱，仍然不是一件容易的事情。於是，一里便開始擔任她的吉他老師。",
          "看著喜多認真練習的模樣，一里心中其實有些複雜。她很羨慕喜多那種能夠毫不猶豫向別人請教的個性，但同時也很高興，自己終於有機會將多年累積的吉他經驗傳授給別人。",
          "某種程度上，這也是一里第一次感受到自己在樂團裡的價值。",
          "然而，虹夏很快就召集大家，提出了一個新的問題。",
          "「我們是不是也該做一些真正像樂團會做的事情呢？」",
          "除了練習音樂之外，一支樂團還需要自己的形象、宣傳方式，甚至是能夠讓粉絲認識她們的管道。",
          "虹夏拿出了自己準備的周邊商品構想，涼則立刻開始盤算商品可以賣多少錢。喜多更是興致勃勃地提出建立社群帳號的想法，打算讓更多人認識結束樂團。",
          "一時間，大家討論得熱熱鬧鬧。",
          "只有一里坐在旁邊，努力思考自己究竟應該在什麼時候開口才不會破壞氣氛。",
          "當喜多詢問她有沒有什麼宣傳建議時，她的腦袋幾乎陷入當機狀態。",
          "她甚至開始想像，假如自己成為網路上的知名人物，會不會被大家發現其實是一個完全不擅長與人交流的人。",
          "就在這樣的討論中，虹夏提出了另一個計畫。",
          "既然要宣傳樂團，當然少不了正式的宣傳照片。",
          "於是，四個女孩決定一起前往下北澤街頭，尋找適合拍照的地方。",
          "對其他三人而言，這只是一次普通的外出活動。",
          "但對一里來說，這卻是人生中極為罕見的經驗。",
          "她從來沒有和朋友一起外出拍照，更別說要在大街上擺出各種姿勢，讓路人看見自己。",
          "當其他人興奮地尋找拍攝地點時，她已經開始擔心自己的表情是不是很奇怪，站姿是不是很僵硬，甚至連應該看向哪裡都不知道。",
          "她們嘗試了各種不同的拍攝方式，卻始終找不到讓虹夏滿意的照片。",
          "喜多看起來十分自然，涼則依然保持著一貫的酷酷表情。虹夏努力帶動氣氛，希望照片能夠呈現出結束樂團獨有的活力。",
          "最後，喜多提出了一個有趣的點子。",
          "既然大家平常拍照都太過拘謹，不如乾脆一起跳起來！",
          "四個女孩便開始嘗試跳躍拍攝。",
          "第一次，失敗。",
          "第二次，還是失敗。",
          "但隨著一次又一次的嘗試，大家逐漸放開了心情，終於拍出一張充滿青春氣息的照片。",
          "那一刻，一里看著照片中的自己，心中產生了一種奇妙的感覺。",
          "原來，自己也能和其他女孩一起做出這麼普通、卻又如此珍貴的事情。",
          "她開始意識到，加入樂團所得到的，似乎不只是一起演奏音樂的夥伴。",
          "還有那些過去從未體驗過的日常。",
          "不過，這趟外出並沒有讓一里忘記另一件重要的事情。",
          "那就是她仍然欠著樂團一份歌詞。",
          "回想起自己遲遲無法完成的作詞工作，一里決定向涼請教。",
          "兩人約在咖啡廳見面，對一里而言，光是獨自走進咖啡廳就已經是一場艱難的挑戰。",
          "涼看過一里的歌詞草稿後，並沒有急著給出答案，而是詢問她究竟想寫出什麼樣的作品。",
          "一里坦承，自己一直想寫出一首符合大眾期待、聽起來很有樂團氣息的歌曲。",
          "但涼卻告訴她，自己以前也曾經待過其他樂團，後來因為無法接受團員們為了迎合市場而逐漸失去原本的音樂風格，才選擇離開。",
          "她不希望一里為了迎合別人的期待，而刻意隱藏真正的自己。",
          "「既然是妳寫的歌詞，那就應該有妳自己的味道。」",
          "這番話讓一里重新思考自己的創作方向。",
          "她終於明白，自己不需要刻意寫出陽光開朗的文字，也不必假裝成一個充滿自信的人。",
          "那些孤獨、那些不安，以及那些無法向別人說出口的心情，其實都是她的一部分。",
          "隔天，一里帶著重新整理過的歌詞回到大家面前。",
          "涼看過之後，認為歌詞雖然帶著些許陰鬱，卻非常符合一里的個性。",
          "虹夏與喜多也接受了這份作品。",
          "對一里來說，這或許是她第一次真正將自己的內心交給別人看見。",
          "當天晚上，她看著四個人一起拍攝的跳躍照片，將照片貼在自己的房間裡。",
          "照片中的大家笑得非常開心。",
          "而那個總是躲在角落、不敢與人對視的粉紅色頭髮女孩，也終於出現在了朋友們的身旁。",
          "她望著照片，默默希望這樣的日子能夠一直持續下去。",
          "也許，她距離自己夢想中的青春，真的又近了一點。",
        ],
      },
      {
        id: "s1-ch5",
        label: "第五章",
        title: "無法飛翔的魚",
        illustration: illusS1Ch5,
        illustrationAlt: "後藤一里在舞台上低頭彈著吉他，喜多在後方彈著藍色吉他",
        paragraphs: [
          "結束樂團的四名成員，終於完成了屬於她們自己的原創歌曲。",
          "對虹夏而言，這是值得高興的一刻。",
          "從最初只有自己與涼兩個人的樂團，到現在有了一里與喜多的加入，這支樂團總算逐漸有了完整的模樣。",
          "喜多對新歌充滿期待，已經開始想像四個人站在舞台上演出的樣子。",
          "涼則一如既往地保持著冷靜，彷彿完成一首原創歌曲只是理所當然的事情。",
          "至於一里，她雖然對自己的創作感到有些害羞，卻也隱約期待著，某一天能夠讓更多人聽見自己的音樂。",
          "既然歌曲已經完成，接下來當然就是正式登台演出了！",
          "四個人興沖沖地來到 STARRY，向負責人伊地知星歌提出演出申請。",
          "然而，星歌並沒有因為虹夏是自己的妹妹，就輕易答應這件事。",
          "她告訴四人，想要在 STARRY 演出，必須先通過正式的甄選。",
          "這個消息讓大家有些意外。",
          "畢竟她們已經花費不少時間練習，也完成了自己的原創歌曲，原本以為距離正式演出只剩下一步之遙。",
          "沒想到，真正的考驗現在才要開始。",
          "對喜多而言，甄選或許是一個展現自己實力的好機會；對虹夏而言，這是帶領樂團向前邁進的重要關卡；而涼則似乎並沒有太多心理負擔。",
          "但對一里來說，情況完全不同。",
          "她開始回想最近發生的一切。",
          "從過去獨自在房間裡練習吉他，到偶然遇見虹夏，再到加入樂團、認識涼與喜多，甚至開始在 STARRY 打工。",
          "原本只存在於想像中的樂團生活，竟然真的逐漸成為了現實。",
          "她曾經以為，只要自己的吉他彈得夠好，就能夠得到別人的認同。",
          "但現在她明白了，真正困難的並不是練習，而是如何帶著自己的音樂走到別人面前。",
          "她還是那個不擅長交朋友、害怕受到注目的女孩。",
          "但這次，她不想再只是躲在房間裡。",
          "因為她已經有了想一起演奏音樂的夥伴，也有了想繼續走下去的理由。",
          "於是，面對即將到來的甄選，一里做出了自己的決定。",
          "即使內心仍然充滿恐懼，她也要試著踏上舞台。",
          "或許她還無法像喜多那樣自然地面對別人，也沒有虹夏那種帶領團隊的自信，更不像涼一樣能夠保持從容。",
          "但她擁有自己的吉他。",
          "那是她多年來最熟悉、也最能夠表達自己的東西。",
          "當其他三名夥伴準備迎接甄選時，一里也開始鼓起勇氣，準備面對這場屬於結束樂團的第一次正式考驗。",
          "這一次，她不再只是躲在角落觀看別人的表演。",
          "她也想成為站在舞台上的那個人。",
        ],
      },
      {
        id: "s1-ch6",
        label: "第六章",
        title: "八景",
        illustration: illusS1Ch6,
        illustrationAlt: "廣井菊理抱著貝斯坐在夕陽下的階梯旁，笑得露出尖牙",
        paragraphs: [
          "結束樂團終於通過了 STARRY 的演出甄選。",
          "對四名女孩而言，這原本應該是值得好好慶祝的事情。",
          "然而，當虹夏姐姐星歌提出正式演出的條件時，大家才發現，真正的考驗似乎才剛剛開始。",
          "每位團員都必須負責賣出五張演出門票。",
          "五張。",
          "對喜多而言，這或許不是什麼困難的事情；虹夏也有自己的朋友與人脈，涼則似乎不太擔心。",
          "但對後藤一里來說，這簡直是晴天霹靂。",
          "她仔細盤算了一下自己認識的人。",
          "同學？沒有。",
          "朋友？沒有。",
          "可以拜託的人？好像也沒有。",
          "最後，她悲哀地發現，自己能想到的觀眾竟然只有家人。",
          "可是，即使把爸爸、媽媽和妹妹全部算進去，距離五張門票的目標依然不夠。",
          "「為什麼……為什麼我會沒有朋友呢……」",
          "一里陷入了深深的絕望。",
          "為了完成任務，她只好拿著宣傳傳單走上街頭，嘗試向路人介紹結束樂團的演出。",
          "然而，光是想像自己主動與陌生人說話，她就已經緊張得快要無法呼吸。",
          "每當有人從身旁經過，她便想著要不要開口；可是等到真的有機會時，勇氣又瞬間消失。",
          "她的傳單始終沒有送出去幾張。",
          "就在一里幾乎想要放棄的時候，一條不起眼的巷弄裡，出現了一個意想不到的人影。",
          "那是一名有著粉紫色頭髮的女性，身上帶著濃濃的酒氣，整個人看起來醉醺醺的。",
          "她的名字叫廣井菊理。",
          "菊理不只是個愛喝酒的奇怪大姐姐，更是一名真正活躍於地下音樂圈的貝斯手。",
          "她所屬的樂團 SICK HACK，在音樂圈裡有著相當不錯的實力。",
          "對一里而言，眼前這位看似不太可靠的女性，竟然是一名真正的音樂人。",
          "兩人意外地聊起了音樂。",
          "菊理很快便注意到一里身上的吉他，也對這個看起來畏畏縮縮、卻相當認真彈奏音樂的女孩產生興趣。",
          "在這場意外的相遇中，一里逐漸發現，原來真正的樂團生活，和自己原本想像的樣子有著很大的不同。",
          "有些人看起來自由奔放，有些人則背負著不為人知的壓力。",
          "而音樂，正是讓這些不同的人聚集在一起的理由。",
          "菊理也看出了小孤獨的困境。",
          "她沒有單純地安慰一里，而是用自己獨特的方式，帶著她嘗試另一種突破困境的方法。",
          "那就是直接用音樂吸引路人的注意。",
          "對一里來說，這依然是非常可怕的挑戰。",
          "但與其向陌生人開口推銷門票，或許拿起吉他演奏，反而是她比較能夠做到的事情。",
          "於是，在這位奇妙前輩的陪伴下，一里終於有機會將自己的音樂帶到街頭。",
          "她依然緊張，依然害怕別人的目光。",
          "但當手指碰觸琴弦、熟悉的旋律響起時，那個平常總是躲在角落的吉他少女，似乎又找回了自己的力量。",
          "這次，她不再只是網路上的吉他英雄。",
          "她開始真正面對街上的觀眾。",
          "而菊理也讓她明白，音樂的世界遠比自己想像的更加寬廣。",
          "有時候，成長並不是突然變得勇敢。",
          "而是遇見一個願意拉自己一把的人，然後鼓起勇氣，再試一次。",
        ],
      },
      {
        id: "s1-ch7",
        label: "第七章",
        title: "前往你家",
        illustration: illusS1Ch7,
        illustrationAlt: "喜多提著紙袋與虹夏站在後藤家門口，迎接她們的一里緊張地伸出手",
        paragraphs: [
          "夏天悄悄來臨。",
          "窗外的陽光變得更加耀眼，蟬鳴聲也開始充斥整座城市。對普通的高中生而言，暑假意味著旅行、聚會，以及和朋友一起度過悠閒的日子。",
          "但對後藤一里而言，暑假卻有著另一種意義。",
          "那就是……她終於有機會不用每天到學校面對人群了！",
          "然而，這份平靜並沒有持續太久。",
          "結束樂團即將舉辦正式演出，為了讓四個人的服裝看起來更有整體感，虹夏提議製作專屬的樂團 T-shirt。",
          "既然要討論設計，總得找個地方集合。",
          "於是，虹夏與喜多決定前往一里的家。",
          "當一里聽見這個消息時，整個人瞬間僵住了。",
          "「來、來我家……？」",
          "對別人而言，邀請朋友到家裡玩是再自然不過的事情。",
          "但一里從小到大，幾乎沒有邀請過朋友來家裡。",
          "她的房間裡有吉他、有漫畫、有各種收藏品，還有那些只有自己才知道的秘密。",
          "如果被朋友看見了，會不會覺得自己很奇怪？",
          "她開始在腦海中不斷模擬當天可能發生的狀況。",
          "要準備什麼飲料？",
          "要準備什麼點心？",
          "朋友來了以後，應該說些什麼？",
          "如果突然冷場了怎麼辦？",
          "如果她們覺得無聊，提早離開怎麼辦？",
          "光是想像這些事情，就足以讓她感到窒息。",
          "到了約定的日子，一里比平常更加緊張。",
          "當虹夏與喜多真的出現在家門口時，她幾乎使出了全身的力氣，才勉強完成迎接客人的基本禮儀。",
          "兩位女孩帶著笑容走進屋內，對她們而言，這只是一次普通的朋友聚會。",
          "但一里卻覺得，自己正在經歷人生最重要的社交考驗。",
          "尤其當兩人真正進入她的房間時，那種無處可逃的感覺更是達到了頂點。",
          "她一方面希望朋友能夠喜歡自己的房間，另一方面又害怕她們發現自己那些不為人知的收藏與生活習慣。",
          "然而，虹夏與喜多並沒有像她想像中那樣露出奇怪的表情。",
          "她們反而對房間裡的各種東西感到好奇，並且很自然地開始聊天。",
          "這讓一里稍微放鬆了一些。",
          "至少，她們沒有因為自己的房間而討厭自己。",
          "三個人終於開始討論樂團 T-shirt 的設計。",
          "喜多對這件事情充滿熱情，希望能夠做出一件既有特色、又能代表結束樂團的衣服。",
          "虹夏也提出自己的想法，希望四個人的服裝能夠展現出樂團的個性。",
          "一里則努力參與討論。",
          "雖然她不太擅長表達意見，但這次的討論畢竟與自己喜歡的音樂有關，因此她也開始嘗試提出想法。",
          "在朋友們的陪伴下，原本讓她感到緊張的房間，逐漸變成了一個充滿笑聲的地方。",
          "她看著虹夏與喜多自在地交談，心裡產生了一種以前從未有過的感覺。",
          "原來，朋友來家裡玩，真的可以這麼開心。",
          "不需要特別安排什麼活動，也不需要一直找話題。",
          "只要大家能夠坐在一起，聊聊喜歡的事情，就已經足夠了。",
          "對一里而言，這樣的日常甚至比她想像中的舞台還要珍貴。",
          "因為舞台上的掌聲或許只會持續幾分鐘，但能夠與朋友一起度過的平凡午後，卻可能成為很久以後仍然記得的回憶。",
          "當天的聚會終於告一段落。",
          "虹夏與喜多準備離開時，一里心裡竟然產生了一點捨不得。",
          "她原本一直擔心朋友來家裡會發生各種糟糕的事情。",
          "但真正經歷之後才發現，自己其實可以做到。",
          "她或許還是那個不擅長社交的女孩，也依然會因為一句普通的問候而緊張得不知所措。",
          "可是，她已經開始擁有一些真正屬於自己的回憶。",
          "而這些回憶，正一點一滴地改變著她原本孤單的生活。",
          "夏日的陽光依然照耀著窗外。",
          "一里望著朋友們離去的方向，心裡默默期待著下一次的相聚。",
          "或許，這就是青春吧。",
          "不一定需要多麼轟轟烈烈的冒險。",
          "有時候，只是讓兩個朋友走進自己的房間，就已經足以讓一個孤獨的女孩開心很久了。",
        ],
      },
      {
        id: "s1-ch8",
        label: "第八章",
        title: "孤獨搖滾",
        illustration: illusS1Ch8,
        illustrationAlt: "結束樂團四人在 STARRY 舞台上演出，涼彈貝斯、喜多抱著藍色吉他唱歌、虹夏打鼓、一里彈黑色吉他",
        paragraphs: [
          "夏日的天空被厚重的烏雲遮蔽，原本應該充滿期待的演出日，卻迎來了一場不受歡迎的颱風。",
          "今天，是結束樂團四名成員第一次正式登台的日子。",
          "對虹夏而言，這場演出有著特別的意義。她一直希望能讓樂團成為真正受到大家喜愛的團體，而今天正是她們向夢想邁進的重要一步。",
          "喜多也非常期待這一天。",
          "她努力練習吉他，終於能夠和其他三人站在同一個舞台上。",
          "涼依然保持著平常的冷靜，彷彿無論發生什麼事情，都不會影響她對音樂的熱情。",
          "然而，演出開始前，壞消息卻接連傳來。",
          "原本答應前來支持的朋友與家人，因為颱風的影響，陸續取消了行程。",
          "STARRY 裡的觀眾寥寥無幾，原本期待的熱鬧氣氛也逐漸消失。",
          "看著空蕩蕩的觀眾席，四個女孩難免感到失落。",
          "尤其是虹夏。",
          "她一直希望結束樂團能夠獲得大家的認同，現在卻連期待中的觀眾都沒有出現。",
          "但演出終究還是要開始。",
          "四個女孩走上舞台，準備迎接第一次真正的考驗。",
          "對一里而言，這是她多年來夢寐以求的時刻。",
          "從前，她總是躲在自己的房間裡練習吉他，幻想著有一天能站在舞台上，讓所有人聽見自己的演奏。",
          "如今，夢想終於成真。",
          "可是，當燈光照在身上、觀眾的視線集中過來時，她才發現，真正的舞台遠比想像中可怕。",
          "她必須面對自己的緊張，也必須和其他三名夥伴一起完成演出。",
          "就在這場演出逐漸展開的過程中，意外也接連發生。",
          "面對現場的狀況，一里展現了自己多年練習所累積的音樂能力。她不再只是那個躲在房間裡的吉他少女，而是開始用自己的方式幫助樂團完成演出。",
          "尤其當她真正投入演奏時，那份平常被膽怯掩蓋的熱情，終於有機會展現在大家眼前。",
          "她或許仍然害怕觀眾，仍然不擅長與人交流。",
          "但音樂不會說謊。",
          "當吉他的旋律響起，她終於能夠透過自己最熟悉的方式，向這個世界表達內心的聲音。",
          "演出結束後，四個人也終於明白，成為一支真正的樂團，並不是每次表演都能獲得滿堂喝采。",
          "有時候，觀眾可能很少，計畫可能不順利，甚至會發生意想不到的意外。",
          "但只要四個人仍然願意站在一起，繼續演奏屬於她們的音樂，那麼這場演出就有它存在的價值。",
          "而對後藤一里而言，今天最大的收穫或許不是掌聲。",
          "而是她終於真正站上了自己夢想中的舞台。",
          "那個曾經連和同學說話都做不到的女孩，現在已經能夠在眾人面前彈奏吉他了。",
          "她的青春，似乎真的開始改變了。",
        ],
      },
      {
        id: "s1-ch9",
        label: "第九章",
        title: "江之島電扶梯",
        illustration: illusS1Ch9,
        illustrationAlt: "結束樂團四人在江之島海景前自拍，喜多笑著伸出手、一里緊張地抓著背包、虹夏開心大笑、涼站在旁邊，背景是海、江之島燈塔與神社鳥居",
        paragraphs: [
          "第一次演出的成功，讓後藤一里以為，自己的暑假終於要迎來一段充實又美好的時光了。",
          "畢竟，她已經有了樂團、有了夥伴，甚至還和大家一起站上舞台。照理說，接下來應該就是和朋友們到處遊玩、留下青春回憶的時候吧？",
          "於是，一里悄悄把暑假的行程全部空了下來。",
          "她沒有任何安排，也沒有任何人約她，但她相信，只要自己耐心等待，結束樂團的大家總有一天會邀請她出去玩。",
          "一天過去了。",
          "沒有人邀請。",
          "兩天過去了。",
          "依然沒有消息。",
          "一里開始不安了。她不斷想像著大家是不是早就有了自己的朋友圈，是不是只有自己把這段友情看得如此重要。明明只是普通的暑假，對她而言卻逐漸變成一場漫長的等待。",
          "隨著日子一天天流逝，她的精神狀態也越來越奇怪，彷彿整個人都快被夏日的寂寞曬乾了。",
          "終於，虹夏、喜多和涼察覺了她的異狀。",
          "原來一里整個暑假除了打工和練習，幾乎沒有其他活動。得知這件事後，大家決定不能再放任她繼續這樣下去，於是四人安排了一趟江之島小旅行。",
          "對一里來說，這簡直是夢想成真。",
          "能和朋友一起出遊、一起吃東西、一起欣賞風景——這些看似平凡的事情，卻是她過去連想像都覺得遙不可及的幸福。",
          "抵達江之島後，四人開始享受難得的假日。沿途的海景、熱鬧的街道，以及各種當地美食，都讓這趟旅程充滿了新鮮感。",
          "一里雖然還是會因為陌生人或突如其來的互動而陷入社交恐慌，但身邊有虹夏、喜多和涼陪伴，她也漸漸能夠融入大家的節奏。",
          "當然，這不代表她突然變成了外向的人。光是跟著大家走行程，就已經耗盡她不少精神；遇到需要和陌生人互動的場合，更是恨不得立刻找個洞鑽進去。",
          "然而，這次的她並沒有獨自逃回自己的房間。",
          "她和大家一起走過街道，一起欣賞海景，也一起留下了屬於結束樂團的夏日回憶。",
          "對其他人而言，這或許只是一次普通的朋友出遊；但對一里來說，卻是人生中非常珍貴的一天。",
          "她曾經以為，自己只要能夠加入樂團、站上舞台，就已經是最大的幸福。",
          "沒想到，舞台之外，還有這樣的風景。",
          "夕陽映照著海面，四個女孩的暑假也逐漸接近尾聲。一里終於明白，自己並不是只能在網路上羨慕別人的青春。",
          "原來，她也能擁有一段屬於自己的夏日回憶。",
          "而且，這段回憶裡，還有三個願意主動把她帶進生活中的朋友。",
        ],
      },
      {
        id: "s1-ch10",
        label: "第十章",
        title: "黑夜之後",
        illustration: illusS1Ch10,
        illustrationAlt: "後藤一里抱著吉他站在文化祭的學校走廊，緊張地咬著嘴唇，腦海浮現自己在舞台上閃耀演出與害怕躲藏的想像",
        paragraphs: [
          "新學期的第一天，後藤一里拖著沉重的腳步走進學校。",
          "暑假結束了。",
          "對一般學生來說，這代表又能見到同學、分享假期趣事，還有即將到來的文化祭；但對一里而言，這些事情全都意味著一場又一場的社交考驗。",
          "尤其是文化祭。",
          "當班上開始討論文化祭的準備事項時，一里原本只是默默坐在角落，假裝自己不存在。然而，當她聽見學校正在募集體育館舞台的表演節目時，內心深處某個沉睡已久的願望，突然被喚醒了。",
          "如果結束樂團能在文化祭演出呢？",
          "想像一下，自己的同學們坐在台下，燈光照亮舞台，吉他的聲音響徹整座體育館。大家被她精湛的演奏震撼，紛紛露出崇拜的眼神。",
          "「後藤同學，原來妳這麼厲害！」",
          "「好帥！可以教我吉他嗎？」",
          "一里甚至已經在腦海裡看見自己成為校園傳說的模樣。",
          "然而，幻想總是美好的。",
          "下一秒，她又想起，如果演奏失誤怎麼辦？如果台下的人都認識她，卻看見她彈錯音怎麼辦？如果演出結束後，大家開始議論她的表現呢？",
          "想要受到注目，卻又害怕被注目。",
          "想要站上舞台，卻又害怕舞台上的自己。",
          "這兩種截然不同的心情，在一里的腦袋裡激烈交戰，讓她遲遲無法做出決定。",
          "但她並不是唯一對文化祭演出有興趣的人。喜多郁代對這件事顯得相當積極，甚至在一里還猶豫不決時，就讓事情往前推進了一步。",
          "對喜多而言，能和大家一起演奏當然是值得期待的事情；但對一里而言，這卻像是有人突然把她推到了懸崖邊。",
          "她開始想像自己站在全校學生面前，手指僵硬、腦袋空白，最後連吉他都拿不穩的可怕畫面。",
          "就在她陷入無限的恐懼時，另一個熟悉的身影出現在她的生活中。",
          "那就是廣井菊理。",
          "這位總是帶著酒氣、行為脫線，卻擁有驚人音樂實力的前輩，再次向一里伸出了邀請之手。她希望一里能來欣賞自己所屬樂團 SICK HACK 的演出。",
          "一里原本只是抱著見識一下的心情前往，沒想到當她真正看見 SICK HACK 在舞台上演奏時，整個人都被震撼了。",
          "那不是結束樂團在 STARRY 的初次演出。",
          "SICK HACK 展現出截然不同的氣場，強烈的音樂、自由奔放的演奏，以及樂團成員們毫不猶豫地享受舞台的模樣，讓一里看得目不轉睛。",
          "她突然意識到，原來音樂可以有這麼多不同的表現方式。",
          "而菊理也給了她一個重要的提醒：第一次做某件事情，本來就會害怕。沒有人能保證自己第一次登台就完美無缺，但如果因為害怕失敗而不去嘗試，那麼也永遠不會知道自己能走到哪裡。",
          "一里聽著這些話，心中似乎有什麼東西慢慢鬆動了。",
          "她仍然害怕。",
          "仍然想逃跑。",
          "甚至光是想到文化祭的舞台，就覺得自己的靈魂快要離開身體了。",
          "可是，這次她也開始明白，自己真正想要的究竟是什麼。",
          "她想被人看見。",
          "想讓別人知道自己的吉他有多厲害。",
          "更重要的是，她想和結束樂團的大家一起，站在更大的舞台上演奏。",
          "即使恐懼還在，她也不想永遠只待在角落裡。",
          "然而，當一里以為自己已經稍微做好心理準備時，故事卻迎來了意想不到的轉折……",
          "文化祭的舞台，似乎正逐漸變成一場比她想像中更加棘手的冒險。",
        ],
      },
    ],
  },
];

const FONT_SIZES = [16, 18, 20];
const FONT_KEY = "kita-story-font-size";

function initialFontIdx(): number {
  try {
    const saved = Number(localStorage.getItem(FONT_KEY));
    const idx = FONT_SIZES.indexOf(saved);
    if (idx >= 0) return idx;
  } catch {
    // localStorage unavailable; fall through to the default size.
  }
  return 1;
}

export function StoryDialog({ onClose }: { onClose: () => void }) {
  // null = 書架 (part covers + chapter list); otherwise the open
  // chapter, addressed by part/chapter index so 上一章／下一章
  // can walk the same part.
  const [open, setOpen] = useState<{ part: number; chapter: number } | null>(
    null,
  );
  const [fontIdx, setFontIdx] = useState(initialFontIdx);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [open]);

  const part = open ? STORY_PARTS[open.part] : undefined;
  const chapter = part && open ? part.chapters[open.chapter] : undefined;
  const fontSize = FONT_SIZES[fontIdx] ?? 18;

  const changeFont = (delta: number) => {
    setFontIdx((idx) => {
      const next = Math.min(FONT_SIZES.length - 1, Math.max(0, idx + delta));
      try {
        localStorage.setItem(FONT_KEY, String(FONT_SIZES[next] ?? 18));
      } catch {
        // Keep the in-memory size even if persisting fails.
      }
      return next;
    });
  };

  return (
    <div
      ref={scrollRef}
      className="fixed inset-0 z-50 overflow-y-auto bg-black/70 p-3 pb-safe"
      role="dialog"
      aria-label="主線劇情"
    >
      <div className="mx-auto w-full max-w-xl rounded-[28px] bg-[var(--surface)] p-4 shadow-2xl ring-1 ring-black/5 dark:ring-white/10">
        <div className="flex items-center gap-2">
          {open ? (
            <button
              type="button"
              onClick={() => setOpen(null)}
              aria-label="回到主線劇情目錄"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/[0.05] transition-transform active:scale-95 dark:bg-white/10"
            >
              <ChevronLeft size={20} aria-hidden />
            </button>
          ) : (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b from-[#1f9d7a] to-[#0f5f4a] text-white shadow-[0_6px_18px_rgba(15,95,74,0.45),inset_0_1px_0_rgba(255,255,255,0.4)]">
              <BookOpen size={20} aria-hidden />
            </span>
          )}
          <h2 className="min-w-0 flex-1 truncate text-xl font-black">
            主線劇情
          </h2>
          {open && (
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => changeFont(-1)}
                disabled={fontIdx === 0}
                aria-label="字體縮小"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-black/[0.05] text-sm font-black transition-transform active:scale-95 disabled:opacity-40 dark:bg-white/10"
              >
                A−
              </button>
              <button
                type="button"
                onClick={() => changeFont(1)}
                disabled={fontIdx === FONT_SIZES.length - 1}
                aria-label="字體放大"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-black/[0.05] text-base font-black transition-transform active:scale-95 disabled:opacity-40 dark:bg-white/10"
              >
                A＋
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉主線劇情"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/[0.05] transition-transform active:scale-95 dark:bg-white/10"
          >
            <X size={19} aria-hidden />
          </button>
        </div>

        {!open &&
          STORY_PARTS.map((p, partIdx) => (
            <section key={p.id} className="mt-4">
              <img
                src={p.cover}
                alt={p.coverAlt}
                className="w-full rounded-3xl object-cover shadow-md"
              />
              <p className="mt-3 flex flex-wrap items-baseline gap-x-2.5">
                <span className="rounded-md bg-gradient-to-b from-[#1f9d7a] to-[#0f5f4a] px-2 py-0.5 text-xs font-black tracking-wider text-white">
                  {p.label}
                </span>
                <span className="text-[22px] font-black leading-snug">
                  {p.title}
                </span>
              </p>
              <div className="mt-2.5 space-y-2">
                {p.chapters.map((c, chapterIdx) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setOpen({ part: partIdx, chapter: chapterIdx })}
                    aria-label={`閱讀${p.label}${c.label} ${c.title}`}
                    className="flex w-full items-center gap-3 rounded-3xl bg-gradient-to-br from-black/[0.05] to-black/[0.02] px-4 py-3.5 text-left ring-1 ring-black/[0.04] transition-transform active:scale-[0.98] dark:from-white/[0.09] dark:to-white/[0.04] dark:ring-white/10"
                  >
                    <span className="shrink-0 text-sm font-black text-[#0f7a5c] dark:text-[#4adeb8]">
                      {c.label}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[17px] font-black leading-snug">
                      {c.title}
                    </span>
                    <ChevronRight
                      size={19}
                      aria-hidden
                      className="shrink-0 text-[var(--dim)]"
                    />
                  </button>
                ))}
              </div>
            </section>
          ))}

        {open && part && chapter && (
          <article className="mt-4">
            {chapter.illustration && (
              <img
                src={chapter.illustration}
                alt={chapter.illustrationAlt}
                className="w-full rounded-3xl object-cover shadow-md"
              />
            )}
            <p className="mt-4 text-center text-[13px] font-bold text-[var(--dim)]">
              {part.label}《{part.title}》
            </p>
            <p className="mt-1.5 text-center text-sm font-black tracking-[0.3em] text-[#0f7a5c] dark:text-[#4adeb8]">
              {chapter.label}
            </p>
            <h3 className="mt-1 text-center text-[26px] font-black leading-snug">
              {chapter.title}
            </h3>
            <div className="mx-auto mt-3 h-1 w-14 rounded-full bg-gradient-to-r from-[#1f9d7a] to-[#0f5f4a]" />
            {chapter.paragraphs.length > 0 ? (
              <div
                className="mt-4 font-medium"
                style={{ fontSize, lineHeight: 1.9 }}
              >
                {chapter.paragraphs.map((para, i) => (
                  <p key={i} className="mb-[0.9em] [text-indent:2em]">
                    {para}
                  </p>
                ))}
              </div>
            ) : (
              <p className="mt-6 text-center text-[15px] font-bold text-[var(--dim)]">
                （本章內容待補）
              </p>
            )}
            <div className="mt-5 flex gap-2">
              {open.chapter > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setOpen({ part: open.part, chapter: open.chapter - 1 })
                  }
                  aria-label="上一章"
                  className="flex min-h-[52px] flex-1 items-center justify-center gap-1 rounded-2xl bg-black/[0.06] px-3 text-[15px] font-black transition-transform active:scale-[0.98] dark:bg-white/10"
                >
                  <ChevronLeft size={18} aria-hidden /> 上一章
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(null)}
                aria-label="回到目錄"
                className="flex min-h-[52px] flex-1 items-center justify-center rounded-2xl bg-gradient-to-b from-[#1f9d7a] to-[#0f5f4a] px-3 text-[15px] font-black text-white shadow-md transition-transform active:scale-[0.98]"
              >
                回目錄
              </button>
              {open.chapter < part.chapters.length - 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setOpen({ part: open.part, chapter: open.chapter + 1 })
                  }
                  aria-label="下一章"
                  className="flex min-h-[52px] flex-1 items-center justify-center gap-1 rounded-2xl bg-black/[0.06] px-3 text-[15px] font-black transition-transform active:scale-[0.98] dark:bg-white/10"
                >
                  下一章 <ChevronRight size={18} aria-hidden />
                </button>
              )}
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
