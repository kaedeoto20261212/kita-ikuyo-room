// 主線劇情 (2026-12-15): a light-novel style reader below the
// 老虎機 row. 玄音 supplies each part's cover, chapter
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

type StoryChapter = {
  id: string;
  label: string;
  title: string;
  illustration: string;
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
        title: "孤獨搖滾！",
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
        title: "奔赴而來",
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
            <img
              src={chapter.illustration}
              alt={chapter.illustrationAlt}
              className="w-full rounded-3xl object-cover shadow-md"
            />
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
