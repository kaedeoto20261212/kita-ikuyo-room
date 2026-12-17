// 主線劇情 (2026-12-15): a light-novel style reader below the
// 老虎機 row. 玩家 supplies each part's cover, chapter
// illustrations and chapter text himself, chapter by chapter;
// his text is verbatim — never rewrite or invent story content.
// Chapter metadata (label / title / illustrations) lives in
// STORY_PARTS below; the paragraph text itself lives in
// assets/story/<partId>.story (JSON: chapterId -> paragraphs,
// one string per paragraph), fetched when the dialog opens
// (2026-12-17 瘦身： the full text no longer sits in the JS
// bundle; the unknown .story extension makes Bun emit it as a
// separate asset file). The extraction from the old in-code text
// was verified paragraph-for-paragraph identical. To add a
// chapter, append its metadata to the part's chapters and its
// paragraphs to the part's .story file; to add a part, append a
// STORY_PARTS entry with its own .story file. A chapter with no
// paragraphs yet shows （本章內容待補）.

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
import illusS1Ch11 from "./assets/story-s1-ch11.png";
import illusS1Ch12b from "./assets/story-s1-ch12b.png";
import illusS1Ch12c from "./assets/story-s1-ch12c.webp";
import storyS1Text from "./assets/story/s1.story";

type StoryChapter = {
  id: string;
  label: string;
  title: string;
  illustration: string | null;
  illustrationAlt: string;
  // Optional multi-image layout (2026-12-15, 第十二章完結）:
  // topIllustrations render in order above the title instead of
  // the single illustration; bottomIllustration renders after
  // the paragraphs, before the 上一章／回目錄 buttons. Chapters
  // without these keep the single top image as before.
  topIllustrations?: { src: string; alt: string }[];
  bottomIllustration?: { src: string; alt: string };
};

type StoryPart = {
  id: string;
  label: string;
  title: string;
  cover: string;
  coverAlt: string;
  /** assets/story/<id>.story — chapterId -> paragraphs. */
  textUrl: string;
  chapters: StoryChapter[];
};

const STORY_PARTS: StoryPart[] = [
  {
    id: "s1",
    label: "第一部",
    title: "孤獨搖滾 第一季",
    cover: coverS1,
    coverAlt: "結束樂團四人在練團室：小孤獨抱著吉他害羞地看著喜多、虹夏與涼",
    textUrl: storyS1Text,
    chapters: [
      {
        id: "s1-ch1",
        label: "第一章",
        title: "翻轉孤獨",
        illustration: illusS1Ch1,
        illustrationAlt: "後藤一里戴著耳機，在昏暗的房間裡獨自彈著吉他",
      },
      {
        id: "s1-ch2",
        label: "第二章",
        title: "明天見",
        illustration: illusS1Ch2,
        illustrationAlt: "虹夏與後藤一里站在 STARRY 的吧台後方，旁邊立著票券價目表",
      },
      {
        id: "s1-ch3",
        label: "第三章",
        title: "火速增員",
        illustration: illusS1Ch3,
        illustrationAlt: "喜多燦笑著揮手，旁邊的後藤一里被她的光芒閃得睜不開眼",
      },
      {
        id: "s1-ch4",
        label: "第四章",
        title: "跳躍女孩們",
        illustration: illusS1Ch4,
        illustrationAlt: "涼在咖啡廳裡拿著歌詞筆記本，看著對面的後藤一里",
      },
      {
        id: "s1-ch5",
        label: "第五章",
        title: "無法飛翔的魚",
        illustration: illusS1Ch5,
        illustrationAlt: "後藤一里在舞台上低頭彈著吉他，喜多在後方彈著藍色吉他",
      },
      {
        id: "s1-ch6",
        label: "第六章",
        title: "八景",
        illustration: illusS1Ch6,
        illustrationAlt: "廣井菊理抱著貝斯坐在夕陽下的階梯旁，笑得露出尖牙",
      },
      {
        id: "s1-ch7",
        label: "第七章",
        title: "前往你家",
        illustration: illusS1Ch7,
        illustrationAlt: "喜多提著紙袋與虹夏站在後藤家門口，迎接她們的一里緊張地伸出手",
      },
      {
        id: "s1-ch8",
        label: "第八章",
        title: "孤獨搖滾",
        illustration: illusS1Ch8,
        illustrationAlt: "結束樂團四人在 STARRY 舞台上演出，涼彈貝斯、喜多抱著藍色吉他唱歌、虹夏打鼓、一里彈黑色吉他",
      },
      {
        id: "s1-ch9",
        label: "第九章",
        title: "江之島電扶梯",
        illustration: illusS1Ch9,
        illustrationAlt: "結束樂團四人在江之島海景前自拍，喜多笑著伸出手、一里緊張地抓著背包、虹夏開心大笑、涼站在旁邊，背景是海、江之島燈塔與神社鳥居",
      },
      {
        id: "s1-ch10",
        label: "第十章",
        title: "黑夜之後",
        illustration: illusS1Ch10,
        illustrationAlt: "一里抱著吉他站在文化祭布置的學校走廊裡，緊張得冒汗；左上想像自己在舞台上開心演奏，右上想像自己抱頭害怕",
      },
      {
        id: "s1-ch11",
        label: "第十一章",
        title: "十二進位法的黃昏",
        illustration: illusS1Ch11,
        illustrationAlt: "左邊一里穿女僕裝在文化祭攤位前緊張，虹夏、喜多、涼陪著她；右邊四人在舞台燈光下演奏，一里彈黑色吉他、喜多抱藍色吉他唱歌、虹夏打鼓、涼彈貝斯",
      },
      {
        id: "s1-ch12",
        label: "第十二章",
        title: "晨光落在你身上（完結）",
        illustration: null,
        illustrationAlt: "",
        topIllustrations: [
          {
            src: illusS1Ch12b,
            alt: "拼貼畫面：一里在女僕咖啡廳攤位前緊張、四人背對觀眾站在舞台上、四人合照、一里專注彈吉他、四人坐在夕陽下、一里在藍天下笑著",
          },
        ],
        bottomIllustration: {
          src: illusS1Ch12c,
          alt: "夕陽下結束樂團四人背影並肩站著，涼、喜多、一里、虹夏互相搭著肩，虹夏舉起手",
        },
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

// Part texts fetched so far (chapterId -> paragraphs), kept for
// the session so reopening the dialog is instant; only parts the
// reader actually opened are ever fetched.
const storyTextCache = new Map<string, Record<string, string[]>>();

async function loadStoryText(
  part: StoryPart,
): Promise<Record<string, string[]>> {
  const cached = storyTextCache.get(part.id);
  if (cached) return cached;
  const response = await fetch(part.textUrl, { cache: "force-cache" });
  if (!response.ok) throw new Error(`story fetch ${response.status}`);
  const text = (await response.json()) as Record<string, string[]>;
  storyTextCache.set(part.id, text);
  return text;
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
  // Paragraph text per part, fetched when a chapter of that part
  // is opened (the bookshelf renders from metadata immediately).
  const [partText, setPartText] = useState<Record<
    string,
    Record<string, string[]>
  > | null>(null);
  const [textError, setTextError] = useState(false);
  const [textRetry, setTextRetry] = useState(0);

  // Fetch the open chapter's part text only — the bookshelf needs
  // no text at all, and unopened parts stay unfetched.
  const openPartIdx = open?.part;
  useEffect(() => {
    if (openPartIdx === undefined) return;
    const target = STORY_PARTS[openPartIdx];
    if (!target || partText?.[target.id]) return;
    let alive = true;
    setTextError(false);
    loadStoryText(target)
      .then((text) => {
        if (alive) {
          setPartText((prev) => ({ ...(prev ?? {}), [target.id]: text }));
        }
      })
      .catch(() => {
        if (alive) setTextError(true);
      });
    return () => {
      alive = false;
    };
    // partText is read for the already-loaded check only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openPartIdx, textRetry]);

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
            {chapter.topIllustrations ? (
              <div className="space-y-3">
                {chapter.topIllustrations.map((illus) => (
                  <img
                    key={illus.src}
                    src={illus.src}
                    alt={illus.alt}
                    className="w-full rounded-3xl object-cover shadow-md"
                  />
                ))}
              </div>
            ) : (
              chapter.illustration && (
                <img
                  src={chapter.illustration}
                  alt={chapter.illustrationAlt}
                  className="w-full rounded-3xl object-cover shadow-md"
                />
              )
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
            {(() => {
              const paragraphs = partText?.[part.id]?.[chapter.id];
              if (!partText?.[part.id]) {
                return textError ? (
                  <div className="mt-6 text-center">
                    <p className="text-[15px] font-bold text-[var(--dim)]">
                      內文載入失敗
                    </p>
                    <button
                      type="button"
                      onClick={() => setTextRetry((v) => v + 1)}
                      aria-label="重新載入內文"
                      className="mt-3 rounded-full bg-black/[0.06] px-5 py-2.5 text-sm font-black transition-transform active:scale-95 dark:bg-white/10"
                    >
                      重新載入
                    </button>
                  </div>
                ) : (
                  <p
                    role="status"
                    className="mt-6 text-center text-[15px] font-bold text-[var(--dim)]"
                  >
                    載入中…
                  </p>
                );
              }
              return paragraphs && paragraphs.length > 0 ? (
                <div
                  className="mt-4 font-medium"
                  style={{ fontSize, lineHeight: 1.9 }}
                >
                  {paragraphs.map((para, i) => (
                    <p key={i} className="mb-[0.9em] [text-indent:2em]">
                      {para}
                    </p>
                  ))}
                </div>
              ) : (
                <p className="mt-6 text-center text-[15px] font-bold text-[var(--dim)]">
                  （本章內容待補）
                </p>
              );
            })()}
            {chapter.bottomIllustration && (
              <img
                src={chapter.bottomIllustration.src}
                alt={chapter.bottomIllustration.alt}
                className="mt-5 w-full rounded-3xl object-cover shadow-md"
              />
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
