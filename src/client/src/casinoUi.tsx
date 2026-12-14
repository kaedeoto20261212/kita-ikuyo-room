// 結束樂團老虎機＋刮刮樂 — coin-linked entertainment below the
// 轉蛋 row. The server is authoritative: the slot
// returns a structured result and this file stages the machine演出
// around it (reels braking in sequence with a reach slow-mo, payline
// flashes, coin bursts, 777 confetti); the scratch card (2026-12-13,
// replacing 柏青哥） is bought for 10 coins, stored pending on the
// server, and revealed by scratching the coating off a canvas (finger
// / mouse, or one-tap reveal), which settles payout + mood on the
// server. Big wins share the four pixel-dancer celebration.
// Animations are skippable and collapse to instant results under
// reduced motion. Slot reels animate transform-only via the Web
// Animations API with lightweight filler cells (2026-12-12 perf
// pass: no full-strip blur filter, no per-frame React state,
// memoised symbol faces).

import { memo, useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
Anchor, Bath, Bomb, Cherry, Cloud, Coffee, Coins, Crown, Droplet, Drum, Egg, Eraser,
FastForward, Fish, Flame, Flashlight, Gem, Guitar, Heart, Leaf, Mic,
Moon, Mountain, Music2, Pill, Sailboat, Scroll, Shell, Sparkles, Star, Users,
Sun, Sword, Ticket, Trophy, Umbrella, Waves, Wind, X, Zap,
type LucideIcon,
} from "lucide-react";
import { api, type ApiResponse } from "./api";
import kitaImg from "./assets/event2-kita.webp";
import bocchiImg from "./assets/member-bocchi.webp";
import nijikaImg from "./assets/member-nijika.webp";
import ryoImg from "./assets/member-ryo.webp";
import bandCover from "./assets/scratch-cover-band.webp";
import concertCover from "./assets/scratch-cover-concert.webp";
import coastCover from "./assets/scratch-cover-coast.webp";
import fantasyCover from "./assets/scratch-cover-fantasy.webp";
import onsenCover from "./assets/scratch-cover-onsen.webp";

type Room = ApiResponse<typeof api, "getRoom">;
type SlotResult = NonNullable<Room["slotResult"]>;
type ScratchResult = NonNullable<Room["scratchResult"]>;
type ScratchTicketFace = NonNullable<Room["casino"]["scratch"]["pending"]>;

const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Reel symbols as glossy machine medallions (2026-12-12 polish):
// character faces in per-member metal rings, the 7 on a gold-rimmed
// red disc, instruments on enamel squircle tiles, star on gold.
const SymbolFace = memo(function SymbolFace({ id, size = 44 }: { id: string; size?: number }) {
  const gloss = <span className="casino-symbol-gloss" aria-hidden />;
  const face = (src: string, alt: string, ring: string, pos = "50% 18%") => (
    <span
      className={`casino-symbol casino-face ${ring}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={alt}
    >
      <img
        src={src}
        alt=""
        draggable={false}
        decoding="async"
        className="casino-face-img"
        style={{ objectPosition: pos }}
      />
      {gloss}
    </span>
  );
  const tile = (cls: string, label: string, icon: React.ReactNode) => (
    <span
      className={`casino-symbol casino-tile ${cls}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={label}
    >
      {icon}
      {gloss}
    </span>
  );
  const iconSize = size * 0.64;
  switch (id) {
    case "seven":
      return (
        <span
          className="casino-symbol casino-seven-disc"
          style={{ width: size, height: size, fontSize: size * 0.74 }}
          role="img"
          aria-label="7"
        >
          7
          {gloss}
        </span>
      );
    case "kita": return face(kitaImg, "喜多郁代", "casino-face-kita");
    case "bocchi": return face(bocchiImg, "後藤一里", "casino-face-bocchi");
    case "nijika": return face(nijikaImg, "伊地知虹夏", "casino-face-nijika");
    case "ryo": return face(ryoImg, "山田涼", "casino-face-ryo");
    case "guitar":
      return tile("casino-tile-guitar", "吉他",
        <Guitar size={iconSize} strokeWidth={2.1} aria-hidden />);
    case "bass":
      return tile("casino-tile-bass", "貝斯",
        <Guitar size={iconSize} strokeWidth={2.1} className="-scale-x-100" aria-hidden />);
    case "sticks":
      return tile("casino-tile-sticks", "鼓棒與鼓",
        <Drum size={iconSize} strokeWidth={2.1} aria-hidden />);
    case "mic":
      return tile("casino-tile-mic", "麥克風",
        <Mic size={iconSize} strokeWidth={2.1} aria-hidden />);
    case "star":
      return (
        <span
          className="casino-symbol casino-star-disc"
          style={{ width: size, height: size }}
          role="img"
          aria-label="星星"
        >
          <Star size={iconSize} strokeWidth={2} className="fill-[#fff3c4]" aria-hidden />
          {gloss}
        </span>
      );
    // Blank cells (the most common strip cell, pays nothing) render as
    // a muted lavender music-note medallion — the old pale disc with a
    // centre dot read as a broken image (user report 2026-12-12). Any
    // unknown id falls back here too, never to a paying symbol.
    case "blank":
    default:
      return (
        <span
          className="casino-symbol casino-blank-disc"
          style={{ width: size, height: size }}
          role="img"
          aria-label="音符空白格，不賠付"
        >
          <Music2 size={iconSize} strokeWidth={2.1} aria-hidden />
          {gloss}
        </span>
      );
  }
});

// Lightweight stand-in for the symbols that only scroll past during a
// spin: one flat disc + glyph, no image, gloss, shadow or SVG filter,
// so a long reel strip stays cheap to composite at speed. The three
// landing cells always render the full medallion above.
const LITE_GLYPH: Record<string, string> = {
  seven: "7", kita: "喜", bocchi: "孤", nijika: "虹", ryo: "涼",
  guitar: "吉", bass: "貝", sticks: "鼓", mic: "麥", star: "星", blank: "♪",
};
function LiteSymbol({ id }: { id: string }) {
  const known = id in LITE_GLYPH;
  return (
    <span className={`casino-lite casino-lite-${known ? id : "blank"}`} aria-hidden>
      {LITE_GLYPH[id] ?? "♪"}
    </span>
  );
}

// Four-colour （喜多紅/小孤獨粉/虹夏黃/涼藍） confetti, shared by the
// slot big-win and scratch-card big-win celebrations.
export const Confetti = memo(function Confetti({ count = 36 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className="casino-confetti"
          aria-hidden
          style={{
            left: `${(i * 37) % 100}%`,
            background: ["#e5484d", "#f49ac1", "#f5c542", "#5b8dd9"][i % 4],
            animationDelay: `${(i % 12) * 0.16}s`,
          }}
        />
      ))}
    </>
  );
});

export function MachineShell({
  title, icon, coins, onClose, variant, children,
}: {
  title: string;
  icon: React.ReactNode;
  coins: number;
  onClose: () => void;
  variant: "slot" | "scratch";
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-3 pb-safe-offset-4 sm:items-center">
      <button
        type="button"
        aria-label={`關閉${title}`}
        onClick={onClose}
        className="absolute inset-0 bg-black/65"
      />
      <div
        role="dialog"
        aria-label={title}
        className={`bubble-in casino-cabinet casino-cabinet-${variant} relative max-h-[94dvh] w-full max-w-md overflow-y-auto rounded-[30px] p-4 text-white`}
      >
        <div className="casino-marquee">
          <h2 className="flex min-w-0 items-center gap-2 text-lg font-black tracking-wide">
            <span className="casino-title-badge" aria-hidden>{icon}</span>
            <span className="casino-title-text truncate">{title}</span>
          </h2>
          <span
            className="casino-coin-lcd ml-auto"
            aria-label={`持有 ${coins} 金幣`}
          >
            <Coins size={15} aria-hidden />
            <span className="casino-coin-lcd-num">{coins}</span>
            <span className="text-[11px]">金幣</span>
          </span>
          <button
            type="button"
            aria-label="先關閉"
            onClick={onClose}
            className="casino-close-btn"
          >
            <X size={16} aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function MoodChip({ moodDelta, energyDelta }: { moodDelta: number; energyDelta: number }) {
  return (
    <span
      className={`casino-mood-chip ${moodDelta < 0 ? "casino-mood-chip-down" : "casino-mood-chip-up"}`}
    >
      心情 {moodDelta >= 0 ? "+" : ""}{moodDelta}
      <span aria-hidden>・</span>
      精神 {energyDelta >= 0 ? "+" : ""}{energyDelta}
    </span>
  );
}

// ---- 點陣圖四人跳舞（老虎機大獎演出，2026-12-12 自繪）---------------
// Hand-drawn pixel sprites (16×20) for the four members, two dance
// frames each (arms up / arms out + legs apart) swapped with CSS
// steps() while the whole sprite bobs — replaces the single static
// concert image on slot big wins. 喜多 red long hair, 小孤獨 pink long
// hair + cube accessory, 虹夏 blonde side ponytail + ahoge, 涼 blue
// SHORT bob (never long hair).
type PixelPalette = Record<string, string>;
const PIXEL_COMMON: PixelPalette = {
  S: "#ffe3d0", A: "#ffe3d0", E: "#2a1a22", B: "#ff9db8", W: "#ffffff",
};
// Shared head/torso rows for the long-hair members （喜多/小孤獨）.
const LONG_HEAD = [
  ".....HHHHHH.....",
  "....HHHHHHHH....",
  "...HHHHHHHHHH...",
  "..HHHHHHHHHHHH..",
  "..HHSSSSSSSSHH..",
  "..HHSESSSSESHH..",
  "..HHSSSSSSSSHH..",
  "..HHBSSBBSSBHH..",
  "...HHSSSSSSHH...",
];
const LONG_A = [
  ...LONG_HEAD,
  ".AA.HHTTTTHH.AA.",
  "..AAHHTTTTHHAA..",
  "...AHHTTTTHHA...",
  "...HHWWRRWWHH...",
  "..HHKKKKKKKKHH..",
  "..HKKKKKKKKKKH..",
  ".....SSSSSS.....",
  ".....SS..SS.....",
  ".....SS..SS.....",
  ".....WW..WW.....",
  "....OOO..OOO....",
];
const LONG_B = [
  ...LONG_HEAD,
  "....HHTTTTHH....",
  ".AAAHHTTTTHHAAA.",
  "AA..HHTTTTHH..AA",
  "...HHWWRRWWHH...",
  "..HHKKKKKKKKHH..",
  "..HKKKKKKKKKKH..",
  "....SSSSSSSS....",
  "...SS......SS...",
  "..SS........SS..",
  "..WW........WW..",
  ".OOO........OOO.",
];
// 小孤獨： yellow cube hair accessory on her left side.
const BOCCHI_A = LONG_A.map((row, i) =>
  i === 3 ? "GG.HHHHHHHHHH..." : i === 4 ? "GGHHSSSSSSSSHH.." : row);
const BOCCHI_B = LONG_B.map((row, i) =>
  i === 3 ? "GG.HHHHHHHHHH..." : i === 4 ? "GGHHSSSSSSSSHH.." : row);
// 虹夏： ahoge + blonde side ponytail down her right side.
const NIJIKA_HEAD = [
  ".......HH.......",
  "....HHHHHHHH....",
  "...HHHHHHHHHH...",
  "..HHHHHHHHHH.HH.",
  "..HHSSSSSSSSHHH.",
  "..HHSESSSSESHHH.",
  "..HHSSSSSSSSHHH.",
  "..HHBSSBBSSBHHH.",
  "...HHSSSSSSHHHH.",
];
const NIJIKA_TAIL = [
  "....WWRRWW..HH..",
  "..KKKKKKKKKK.HH.",
  ".KKKKKKKKKKKKH..",
  ".....SSSSSS.....",
  ".....SS..SS.....",
  ".....SS..SS.....",
  ".....WW..WW.....",
  "....OOO..OOO....",
];
const NIJIKA_A = [
  ...NIJIKA_HEAD,
  ".AA.HHTTTTHHHAH.",
  "..AAHHTTTTHHAAH.",
  "...AHHTTTTHHAHH.",
  ...NIJIKA_TAIL,
];
const NIJIKA_B = [
  ...NIJIKA_HEAD,
  "....HHTTTTHHHH..",
  ".AAAHHTTTTHHAAH.",
  "AA..HHTTTTHH.AAH",
  ...NIJIKA_TAIL.slice(0, 3),
  "....SSSSSSSS....",
  "...SS......SS...",
  "..SS........SS..",
  "..WW........WW..",
  ".OOO........OOO.",
];
// 涼： blue short bob ending at the shoulders.
const RYO_HEAD = [
  ".....HHHHHH.....",
  "....HHHHHHHH....",
  "...HHHHHHHHHH...",
  "..HHHHHHHHHHHH..",
  "..HHSSSSSSSSHH..",
  "..HHSESSSSESHH..",
  "..HHSSSSSSSSHH..",
  "..HHBSSBBSSBHH..",
  "...HHSSSSSSHH...",
];
const RYO_A = [
  ...RYO_HEAD,
  ".AA.HHHHHHHH.AA.",
  "..AA.TTTTTT.AA..",
  "...A.TTTTTT.A...",
  ".....WWRRWW.....",
  "....KKKKKKKK....",
  "...KKKKKKKKKK...",
  ".....SSSSSS.....",
  ".....SS..SS.....",
  ".....SS..SS.....",
  ".....WW..WW.....",
  "....OOO..OOO....",
];
const RYO_B = [
  ...RYO_HEAD,
  "....HHHHHHHH....",
  ".AAA.TTTTTT.AAA.",
  "AA...TTTTTT...AA",
  ".....WWRRWW.....",
  "....KKKKKKKK....",
  "...KKKKKKKKKK...",
  "....SSSSSSSS....",
  "...SS......SS...",
  "..SS........SS..",
  "..WW........WW..",
  ".OOO........OOO.",
];

const PIXEL_DANCERS: {
  name: string; a: string[]; b: string[]; palette: PixelPalette;
}[] = [
  {
    name: "喜多郁代", a: LONG_A, b: LONG_B,
    palette: { ...PIXEL_COMMON, H: "#d93a3a", T: "#f2708f", K: "#8f1220", R: "#ffd98a", O: "#5b1a3e" },
  },
  {
    name: "後藤一里", a: BOCCHI_A, b: BOCCHI_B,
    palette: { ...PIXEL_COMMON, H: "#f49ac1", T: "#f7a8c4", K: "#c95b92", R: "#ffffff", G: "#ffe95c", O: "#7a3b5e" },
  },
  {
    name: "伊地知虹夏", a: NIJIKA_A, b: NIJIKA_B,
    palette: { ...PIXEL_COMMON, H: "#f5c542", T: "#fff3c4", K: "#e8a33d", R: "#e5484d", O: "#8a5a10" },
  },
  {
    name: "山田涼", a: RYO_A, b: RYO_B,
    palette: { ...PIXEL_COMMON, H: "#5b8dd9", T: "#2c3560", K: "#4a7dd5", R: "#9fd8ff", O: "#1b2340" },
  },
];

function PixelSprite({ rows, palette }: { rows: string[]; palette: PixelPalette }) {
  return (
    <svg viewBox="0 0 16 20" className="casino-pixel-svg" shapeRendering="crispEdges" aria-hidden>
      {rows.flatMap((row, y) =>
        [...row].map((ch, x) => {
          const fill = palette[ch];
          if (!fill) return null;
          return <rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={fill} />;
        }),
      )}
    </svg>
  );
}

export const PixelDancers = memo(function PixelDancers() {
  return (
    <div className="casino-pixel-stage" role="img" aria-label="喜多郁代、後藤一里、伊地知虹夏、山田涼四個點陣圖小人一起跳舞慶祝">
      <span className="casino-pixel-spot casino-pixel-spot-l" aria-hidden />
      <span className="casino-pixel-spot casino-pixel-spot-r" aria-hidden />
      <div className="casino-pixel-row">
        {PIXEL_DANCERS.map((d, i) => (
          <span
            key={d.name}
            className="casino-pixel-dancer"
            style={{ animationDelay: `${i * 0.13}s` }}
            aria-hidden
          >
            <span className="casino-pixel-frame casino-pixel-frame-a" style={{ animationDelay: `${i * 0.13}s` }}>
              <PixelSprite rows={d.a} palette={d.palette} />
            </span>
            <span className="casino-pixel-frame casino-pixel-frame-b" style={{ animationDelay: `${i * 0.13}s` }}>
              <PixelSprite rows={d.b} palette={d.palette} />
            </span>
            <span className="casino-pixel-shadow" aria-hidden />
          </span>
        ))}
      </div>
      <span className="casino-pixel-floor" aria-hidden />
    </div>
  );
});

// Payout count-up like a machine credit meter, isolated so its
// per-frame state never re-renders the reel strips.
function WinAmount({ win }: { win: number }) {
  const [shown, setShown] = useState(() => (reducedMotion() ? win : 0));
  useEffect(() => {
    if (reducedMotion() || win <= 0) { setShown(win); return; }
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.max(0, Math.min(1, (t - start) / 900));
      setShown(Math.round(win * p));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [win]);
  return <>中獎 +{shown} 金幣</>;
}

// ---- 老虎機 ----------------------------------------------------------

const CELL = 58; // reel cell height px
const LINE_ROWS: [number, number, number][] = [
  [0, 0, 0], [1, 1, 1], [2, 2, 2], [0, 1, 2], [2, 1, 0],
];
// Filler symbols for the scrolling part of a reel strip, roughly in
// strip-weight proportion (blanks are the most common cell).
const FILLER_IDS = [
  "seven", "seven", "kita", "kita", "kita", "bocchi", "bocchi", "bocchi",
  "nijika", "nijika", "nijika", "ryo", "ryo", "ryo", "guitar", "guitar",
  "bass", "bass", "bass", "sticks", "mic", "mic", "mic", "star",
  "blank", "blank", "blank", "blank", "blank", "blank", "blank", "blank",
  "blank", "blank", "blank", "blank", "blank",
];
const IDLE_GRID = [
  ["kita", "seven", "star"],
  ["bocchi", "kita", "guitar"],
  ["nijika", "ryo", "mic"],
];

export function SlotDialog({ data, onClose }: { data: Room; onClose: () => void }) {
  const queryClient = useQueryClient();
  const casino = data.casino.slot;
  const [bet, setBet] = useState(10);
  const [result, setResult] = useState<SlotResult | null>(null);
  const [strips, setStrips] = useState<string[][]>(IDLE_GRID);
  const [phase, setPhase] = useState<"idle" | "spinning" | "done">("idle");
  const [reachShown, setReachShown] = useState(false);
  const [notice, setNotice] = useState("");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  // Reel motion runs on the compositor via WAAPI transform animations
  // (2026-12-12 perf pass): no React state per frame, no CSS
  // transition style recalc, no blur filter over the tall strips.
  const stripEls = useRef<(HTMLDivElement | null)[]>([null, null, null]);
  const reelAnims = useRef<Animation[]>([]);
  const spinToken = useRef(0);

  // Preload/decode the four face medallions so the first spin never
  // waits on image decode mid-animation.
  useEffect(() => {
    for (const src of [kitaImg, bocchiImg, nijikaImg, ryoImg]) {
      const img = new Image();
      img.decoding = "async";
      img.src = src;
    }
  }, []);

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    reelAnims.current.forEach((a) => a.cancel());
  }, []);

  const finish = () => {
    setPhase("done");
    setReachShown(false);
  };

  const play = useMutation({
    mutationFn: () => api.playSlots({ bet: casino.freeSpins > 0 ? 0 : bet }),
    onSuccess: (next) => {
      queryClient.setQueryData(["room"], next);
      const r = next.slotResult;
      if (!r) return;
      setNotice("");
      setResult(r);
      setReachShown(false);
      const token = ++spinToken.current;
      reelAnims.current.forEach((a) => a.cancel());
      reelAnims.current = [];
      if (reducedMotion()) {
        setStrips(r.grid);
        finish();
        return;
      }
      // Build each reel strip: lightweight filler symbols scrolling
      // past, landing exactly on the server's final three (full
      // medallions). The whole spin runs ≈2s at high reel speed,
      // braking in sequence; a reach stretches the third reel into
      // slow motion (≈3.3s). Filler mirrors the real strip weights
      // roughly (blanks included) so the blur of symbols matches.
      const lens = [36, 46, r.reach ? 66 : 56];
      const durs = [1250, 1600, r.reach ? 3300 : 2000];
      const nextStrips = r.grid.map((reel, i) => {
        const filler = Array.from({ length: (lens[i] ?? 40) - 3 }, () =>
          FILLER_IDS[Math.floor(Math.random() * FILLER_IDS.length)] ?? "blank",
        );
        return [...filler, ...reel];
      });
      setStrips(nextStrips);
      setPhase("spinning");
      // One rAF: the new strips are in the DOM, start the compositor
      // animations before the next paint so there is no flash frame.
      requestAnimationFrame(() => {
        if (spinToken.current !== token) return;
        reelAnims.current = nextStrips.flatMap((strip, reel) => {
          const el = stripEls.current[reel];
          if (!el) return [];
          return [el.animate(
            [
              { transform: "translate3d(0, 0, 0)" },
              { transform: `translate3d(0, ${-(strip.length - 3) * CELL}px, 0)` },
            ],
            {
              duration: durs[reel] ?? 2000,
              easing: "cubic-bezier(0.12, 0.72, 0.18, 1)",
              fill: "forwards",
            },
          )];
        });
      });
      if (r.reach) {
        timers.current.push(setTimeout(() => setReachShown(true), 1650));
      }
      timers.current.push(setTimeout(finish, (durs[2] ?? 2000) + 160));
    },
    onError: (error) =>
      setNotice(error instanceof Error && error.message ? error.message : "老虎機卡住了，再試一次？"),
  });

  const skip = () => {
    if (!result) return;
    spinToken.current++;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    // Jump every reel animation to its landing frame.
    reelAnims.current.forEach((a) => { try { a.finish(); } catch { a.cancel(); } });
    finish();
  };

  const spinning = phase === "spinning" || play.isPending;
  const winCells = new Set<string>();
  if (phase === "done" && result) {
    for (const w of result.winLines) {
      const rows = LINE_ROWS[w.line] ?? [1, 1, 1];
      rows.forEach((row, reel) => winCells.add(`${reel}-${row}`));
    }
  }
  const bigWin = phase === "done" && result != null &&
    (result.jackpot777 || result.win >= result.bet * 20);

  return (
    <MachineShell
      title="結束樂團老虎機"
      icon={<Cherry size={19} className="text-[#ffb9cc]" aria-hidden />}
      coins={data.coins}
      onClose={onClose}
      variant="slot"
    >
      <div className="casino-light-strip mt-3" aria-hidden>
        {Array.from({ length: 12 }).map((_, i) => (
          <span key={i} className="casino-bulb" style={{ animationDelay: `${i * 0.14}s` }} />
        ))}
      </div>

      <div className="casino-reel-window relative mt-2.5 rounded-[26px] p-3">
        {reachShown && (
          <div className="casino-reach-banner" role="status">
            聽牌！最後一個轉輪……
          </div>
        )}
        <div className="relative mx-auto grid w-fit grid-cols-3 gap-2">
          {strips.map((strip, reel) => (
            <div
              key={reel}
              className={`casino-reel relative overflow-hidden rounded-2xl ${
                reachShown && reel === 2 ? "casino-reel-reach" : ""
              }`}
              style={{ height: CELL * 3, width: 84 }}
              aria-label={`第${reel + 1}個轉輪`}
            >
              <div
                ref={(el) => { stripEls.current[reel] = el; }}
                className={phase === "spinning" ? "casino-reel-strip" : undefined}
              >
                {strip.map((id, i) => {
                  const row = i - (strip.length - 3);
                  const isWin = phase === "done" && winCells.has(`${reel}-${row}`);
                  return (
                    <div
                      key={i}
                      className={`flex items-center justify-center ${isWin ? "casino-cell-win" : ""}`}
                      style={{ height: CELL }}
                    >
                      {row < 0
                        ? <LiteSymbol id={id} />
                        : <SymbolFace id={id} size={48} />}
                    </div>
                  );
                })}
              </div>
              <div className="casino-reel-band" aria-hidden />
              <div className="casino-reel-shade" aria-hidden />
            </div>
          ))}
          <span className="casino-line-marker casino-line-marker-l" aria-hidden />
          <span className="casino-line-marker casino-line-marker-r" aria-hidden />
          {/* Payline flashes over the stopped reels */}
          {phase === "done" && result && result.winLines.length > 0 && (
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox="0 0 268 174"
              preserveAspectRatio="none"
              aria-hidden
            >
              {result.winLines.map((w) => {
                const rows = LINE_ROWS[w.line] ?? [1, 1, 1];
                const pts = rows
                  .map((row, reel) => `${42 + reel * 92},${29 + row * 58}`)
                  .join(" ");
                return (
                  <polyline
                    key={w.line}
                    points={pts}
                    fill="none"
                    stroke="#ffd98a"
                    strokeWidth="4"
                    strokeLinecap="round"
                    className="casino-payline"
                  />
                );
              })}
            </svg>
          )}
        </div>

        <div className="casino-readout mt-3" aria-live="polite">
          {phase === "done" && result ? (
            <>
              <span className={`text-xl font-black tabular-nums ${result.win > 0 ? "text-[#ffd98a]" : "text-white/70"}`}>
                {result.jackpot777
                  ? "777 JACKPOT！"
                  : result.win > 0
                    ? <WinAmount key={casino.plays} win={result.win} />
                    : "未中獎"}
              </span>
              {result.freeSpinsWon > 0 && (
                <span className="casino-bonus-chip">
                  <Sparkles size={14} aria-hidden /> 免費旋轉 +{result.freeSpinsWon}
                </span>
              )}
            </>
          ) : (
            <span className="text-sm font-bold text-white/80">
              {spinning ? "轉輪滾動中……" : "5 條賠付線・吉他 3 把進免費旋轉"}
            </span>
          )}
        </div>
        {phase === "done" && result && (
          <p className="mt-1 text-center text-sm font-bold leading-relaxed text-white/90">
            {result.line}{" "}
            <MoodChip moodDelta={result.moodDelta} energyDelta={result.energyDelta} />
          </p>
        )}

        {bigWin && result && (
          <div className="casino-celebrate">
            <PixelDancers />
            <Confetti />
            <span className="casino-celebrate-text">
              {result.jackpot777 ? "777 全場歡呼！" : "大獎慶祝！"}
            </span>
          </div>
        )}
        {phase === "done" && result && result.win > 0 && !bigWin && (
          <div className="pointer-events-none absolute inset-x-0 bottom-8 flex justify-center" aria-hidden>
            {Array.from({ length: 10 }).map((_, i) => (
              <span
                key={i}
                className="casino-coin-burst"
                style={{ "--dx": `${(i - 4.5) * 26}px`, animationDelay: `${i * 0.05}s` } as React.CSSProperties}
              >
                <Coins size={18} className="text-[#ffd98a]" />
              </span>
            ))}
          </div>
        )}
      </div>

      {notice && (
        <p role="alert" className="mt-2 text-center text-sm font-bold text-[#ffb9cc]">{notice}</p>
      )}

      <div className="mt-3 flex items-center gap-2">
        <div className="flex flex-1 flex-wrap gap-1.5" role="group" aria-label="下注金額">
          {casino.bets.map((b) => (
            <button
              key={b}
              type="button"
              disabled={spinning || casino.freeSpins > 0}
              aria-pressed={bet === b}
              aria-label={`下注 ${b} 金幣`}
              onClick={() => setBet(b)}
              className={`casino-chip casino-chip-gold ${
                bet === b && casino.freeSpins === 0 ? "casino-chip-active" : ""
              }`}
            >
              {b}
            </button>
          ))}
        </div>
        {spinning && phase === "spinning" ? (
          <button
            type="button"
            onClick={skip}
            className="casino-utility-btn flex items-center gap-1 px-5 py-3 text-base"
          >
            <FastForward size={18} aria-hidden /> 跳過
          </button>
        ) : (
          <button
            type="button"
            disabled={spinning}
            onClick={() => play.mutate()}
            aria-label={casino.freeSpins > 0 ? `免費旋轉，剩 ${casino.freeSpins} 次` : `旋轉，下注 ${bet} 金幣`}
            className="casino-spin-btn px-6 py-3 text-base"
          >
            {casino.freeSpins > 0
              ? `免費旋轉 ×${casino.freeSpins}`
              : `旋轉・${bet} 金幣`}
          </button>
        )}
      </div>
      {casino.freeSpins > 0 && (
        <p className="mt-1.5 text-center text-xs font-bold text-[#ffd98a]">
          免費旋轉中：獎金 ×2（原下注 {casino.freeBet} 金幣），吉他 3 把再 +5 次
        </p>
      )}
      <p className="mt-2 text-center text-xs font-bold tabular-nums text-white/60">
        累計 {casino.plays} 轉・中獎 {casino.wins} 次・投入 {casino.wagered}・付出 {casino.paid} 金幣
      </p>
    </MachineShell>
  );
}

// ---- 刮刮樂 (2026-12-13; five distinct gameplays + new covers
// 2026-12-14) -------------------------------------------------------
// Each theme plays differently: band = collect all four members,
// concert = 3x3 light-stick line, coast = 3 matching shells,
// fantasy = coin chests with a confiscating trap, onsen = numbered
// eggs vs lucky numbers. Rules live in the server/action
// descriptions only — no rule small-print on screen (user
// preference 2026-12-14). Tickets bought before the redesign keep
// their legacy four-area face. Settlement is server-side
// (revealScratch); a bought-but-unscratched ticket persists.

type ScratchThemeId = "band" | "concert" | "coast" | "fantasy" | "onsen";

const SCRATCH_THEME_ART: Record<string, { img: string; accent: string; Icon: LucideIcon }> = {
  band: { img: bandCover, accent: "#e5484d", Icon: Users },
  concert: { img: concertCover, accent: "#8c5cff", Icon: Flashlight },
  coast: { img: coastCover, accent: "#e8a33d", Icon: Shell },
  fantasy: { img: fantasyCover, accent: "#2e8b6e", Icon: Gem },
  // Tickets bought before the 2026-12-13 theme rename carry the old id.
  xian: { img: fantasyCover, accent: "#2e8b6e", Icon: Gem },
  onsen: { img: onsenCover, accent: "#3a7bd5", Icon: Egg },
};

const SCRATCH_SYMBOL_META: Record<string, { label: string; Icon?: LucideIcon; cls: string }> = {
  kita: { label: "喜多", cls: "" },
  bocchi: { label: "小孤獨", cls: "" },
  nijika: { label: "虹夏", cls: "" },
  ryo: { label: "涼", cls: "" },
  guitar: { label: "吉他", cls: "" },
  bass: { label: "貝斯", cls: "" },
  sticks: { label: "鼓棒", cls: "" },
  mic: { label: "麥克風", cls: "" },
  star: { label: "星星", cls: "" },
  ticket: { label: "門票", Icon: Ticket, cls: "scratch-sym-violet" },
  light: { label: "手燈", Icon: Flashlight, cls: "scratch-sym-amber" },
  heart: { label: "愛心", Icon: Heart, cls: "scratch-sym-pink" },
  note: { label: "音符", Icon: Music2, cls: "scratch-sym-lavender" },
  sun: { label: "夕陽", Icon: Sun, cls: "scratch-sym-amber" },
  wave: { label: "海浪", Icon: Waves, cls: "scratch-sym-blue" },
  shell: { label: "貝殼", Icon: Shell, cls: "scratch-sym-pink" },
  boat: { label: "小船", Icon: Sailboat, cls: "scratch-sym-teal" },
  fish: { label: "魚", Icon: Fish, cls: "scratch-sym-blue" },
  umbrella: { label: "陽傘", Icon: Umbrella, cls: "scratch-sym-red" },
  wind: { label: "海風", Icon: Wind, cls: "scratch-sym-teal" },
  anchor: { label: "船錨", Icon: Anchor, cls: "scratch-sym-navy" },
  gem: { label: "寶石", Icon: Gem, cls: "scratch-sym-teal" },
  sword: { label: "寶劍", Icon: Sword, cls: "scratch-sym-navy" },
  scroll: { label: "卷軸", Icon: Scroll, cls: "scratch-sym-amber" },
  pill: { label: "藥水", Icon: Pill, cls: "scratch-sym-red" },
  flame: { label: "火焰", Icon: Flame, cls: "scratch-sym-red" },
  cloud: { label: "雲朵", Icon: Cloud, cls: "scratch-sym-lavender" },
  crown: { label: "皇冠", Icon: Crown, cls: "scratch-sym-amber" },
  spark: { label: "閃光", Icon: Sparkles, cls: "scratch-sym-violet" },
  leaf: { label: "葉子", Icon: Leaf, cls: "scratch-sym-green" },
  droplet: { label: "水滴", Icon: Droplet, cls: "scratch-sym-blue" },
  mountain: { label: "山", Icon: Mountain, cls: "scratch-sym-green" },
  moon: { label: "月亮", Icon: Moon, cls: "scratch-sym-navy" },
  coffee: { label: "熱茶", Icon: Coffee, cls: "scratch-sym-amber" },
  bath: { label: "溫泉", Icon: Bath, cls: "scratch-sym-teal" },
  coin: { label: "金幣", Icon: Coins, cls: "scratch-sym-gold" },
};

const SLOT_SYMBOL_IDS = new Set([
  "kita", "bocchi", "nijika", "ryo", "guitar", "bass", "sticks", "mic", "star",
]);

function ScratchSymbol({ id, size = 40 }: { id: string; size?: number }) {
  if (SLOT_SYMBOL_IDS.has(id)) return <SymbolFace id={id} size={size} />;
  const meta = SCRATCH_SYMBOL_META[id];
  const Icon = meta?.Icon ?? Sparkles;
  return (
    <span
      className={`casino-symbol casino-tile ${meta?.cls ?? "scratch-sym-lavender"}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={meta?.label ?? id}
    >
      <Icon size={size * 0.62} strokeWidth={2.1} aria-hidden />
      <span className="casino-symbol-gloss" aria-hidden />
    </span>
  );
}

const SCRATCH_GRID_LINES: number[][] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

const MEMBER_BULBS = [
  "casino-bulb-kita", "casino-bulb-bocchi",
  "casino-bulb-nijika", "casino-bulb-ryo",
];

const MEMBERS = ["kita", "bocchi", "nijika", "ryo"] as const;

const STICK_META: Record<string, { label: string; cls: string }> = {
  stick_red: { label: "紅色螢光棒", cls: "scratch-stick-red" },
  stick_pink: { label: "粉色螢光棒", cls: "scratch-stick-pink" },
  stick_yellow: { label: "黃色螢光棒", cls: "scratch-stick-yellow" },
  stick_blue: { label: "藍色螢光棒", cls: "scratch-stick-blue" },
};

const SHELL_META: Record<string, { label: string; Icon: LucideIcon; cls: string }> = {
  shell_star: { label: "星星貝殼", Icon: Star, cls: "scratch-shell-star" },
  shell_heart: { label: "愛心貝殼", Icon: Heart, cls: "scratch-shell-heart" },
  shell_wave: { label: "海浪貝殼", Icon: Waves, cls: "scratch-shell-wave" },
  shell_sun: { label: "夕陽貝殼", Icon: Sun, cls: "scratch-shell-sun" },
  shell_note: { label: "音符貝殼", Icon: Music2, cls: "scratch-shell-note" },
};

function ChestArt({ kind }: { kind: string }) {
  const lid = kind === "chest_trap" ? "#8f2b3a" : kind === "chest_empty" ? "#b08968" : "#a86414";
  const body = kind === "chest_trap" ? "#6e1f2c" : kind === "chest_empty" ? "#8a6a4a" : "#7c4a10";
  return (
    <svg width="52" height="42" viewBox="0 0 52 42" role="img"
      aria-label={kind === "chest_trap" ? "陷阱寶箱" : kind === "chest_empty" ? "空寶箱" : "金幣寶箱"}>
      <path d="M4 16 Q4 4 26 4 Q48 4 48 16 L48 18 L4 18 Z" fill={lid} />
      <rect x="4" y="18" width="44" height="20" rx="3" fill={body} />
      <rect x="4" y="18" width="44" height="4" fill="rgba(255,233,168,0.55)" />
      <rect x="22" y="14" width="8" height="12" rx="2" fill="#ffd98a" stroke="#8a5a10" strokeWidth="1.5" />
      <circle cx="26" cy="20" r="2" fill="#8a5a10" />
      {kind === "chest_coin" && (
        <>
          <circle cx="13" cy="13" r="4.5" fill="#ffd98a" stroke="#c97a14" strokeWidth="1.5" />
          <circle cx="39" cy="12" r="4" fill="#ffe9a8" stroke="#c97a14" strokeWidth="1.5" />
        </>
      )}
    </svg>
  );
}

// The printed face under the coating, one layout per gameplay.
function ScratchFaceView({
  ticket, result,
}: {
  ticket: ScratchTicketFace;
  result: ScratchResult | null;
}) {
  const won = !!result && result.payout > 0;
  const prizeBanner = ticket.prize > 0 && (
    <div className="scratch-prize-banner">
      <Trophy size={17} aria-hidden />
      獎金 {ticket.prize.toLocaleString()} 金幣
    </div>
  );

  if (ticket.play === "collect") {
    const seen = new Set<string>();
    return (
      <div className="scratch-face">
        {prizeBanner}
        <div className="scratch-tracker" aria-hidden>
          {MEMBERS.map((m) => (
            <span key={m} className={ticket.cells.some((c) => c.symbol === m)
              ? "scratch-tracker-on" : "scratch-tracker-off"}>
              <ScratchSymbol id={m} size={34} />
            </span>
          ))}
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {ticket.cells.map((c, i) => {
            const first = (MEMBERS as readonly string[]).includes(c.symbol) && !seen.has(c.symbol);
            if (first) seen.add(c.symbol);
            return (
              <div key={i} className={`scratch-grid-cell scratch-cell-wide ${
                won && first ? "scratch-cell-win" : ""}`}>
                <ScratchSymbol id={c.symbol} size={42} />
                <span className="scratch-grid-label">
                  {SCRATCH_SYMBOL_META[c.symbol]?.label ?? c.symbol}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (ticket.play === "line") {
    const lineCells = new Set<number>();
    if (won) {
      for (const cells of SCRATCH_GRID_LINES) {
        if (cells.every((c) => ticket.cells[c]?.symbol === ticket.cells[cells[0] ?? 0]?.symbol)) {
          cells.forEach((c) => lineCells.add(c));
        }
      }
    }
    return (
      <div className="scratch-face">
        {prizeBanner}
        <div className="mx-auto grid w-fit grid-cols-3 gap-1.5">
          {ticket.cells.map((c, i) => {
            const meta = STICK_META[c.symbol] ?? STICK_META.stick_red!;
            return (
              <div key={i} className={`scratch-grid-cell ${
                lineCells.has(i) ? "scratch-cell-win" : ""}`}>
                <span className={`scratch-stick ${meta.cls}`} role="img" aria-label={meta.label} />
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (ticket.play === "match3") {
    const counts = new Map<string, number>();
    ticket.cells.forEach((c) => counts.set(c.symbol, (counts.get(c.symbol) ?? 0) + 1));
    return (
      <div className="scratch-face">
        {prizeBanner}
        <div className="mx-auto grid w-fit grid-cols-3 gap-1.5">
          {ticket.cells.map((c, i) => {
            const meta = SHELL_META[c.symbol] ?? SHELL_META.shell_star!;
            const Icon = meta.Icon;
            return (
              <div key={i} className={`scratch-grid-cell ${
                won && (counts.get(c.symbol) ?? 0) >= 3 ? "scratch-cell-win" : ""}`}>
                <span className={`scratch-shell ${meta.cls}`} role="img" aria-label={meta.label}>
                  <Shell size={46} strokeWidth={1.8} aria-hidden />
                  <span className="scratch-shell-badge" aria-hidden>
                    <Icon size={15} strokeWidth={2.6} />
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (ticket.play === "chest") {
    return (
      <div className="scratch-face">
        <div className="grid grid-cols-3 gap-1.5">
          {ticket.cells.map((c, i) => (
            <div key={i} className={`scratch-grid-cell scratch-cell-wide scratch-chest-cell ${
              won && c.symbol === "chest_coin" ? "scratch-cell-win" : ""} ${
              result && c.symbol === "chest_trap" ? "scratch-cell-trap" : ""}`}>
              <ChestArt kind={c.symbol} />
              {c.symbol === "chest_coin" ? (
                <span className="scratch-chest-prize">
                  {(c.prize ?? 0).toLocaleString()} 金幣
                </span>
              ) : c.symbol === "chest_trap" ? (
                <span className="scratch-chest-trap-label">
                  <Bomb size={14} aria-hidden /> 陷阱
                </span>
              ) : (
                <span className="scratch-grid-label">空空的</span>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (ticket.play === "number") {
    return (
      <div className="scratch-face">
        <div className="flex items-center justify-center gap-2">
          {ticket.lucky.map((n) => (
            <span key={n} className="scratch-lucky-ball">
              {String(n).padStart(2, "0")}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {ticket.cells.map((c, i) => {
            const hit = !!result && c.n !== null && ticket.lucky.includes(c.n);
            return (
              <div key={i} className={`scratch-egg-cell ${hit ? "scratch-cell-win" : ""}`}>
                <span className="scratch-egg" role="img" aria-label={`溫泉蛋 ${c.n ?? ""} 號`}>
                  {String(c.n ?? 0).padStart(2, "0")}
                </span>
                <span className="scratch-number-prize">
                  {(c.prize ?? 0).toLocaleString()} 金幣
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Legacy four-area face (bought before 2026-12-14).
  const legacy = ticket.legacy;
  if (!legacy) return <div className="scratch-face" />;
  const winKinds = new Set((result?.wins ?? []).map((w) => w.kind));
  const lineCells = new Set<number>();
  if (result && winKinds.has("line")) {
    for (const cells of SCRATCH_GRID_LINES) {
      if (cells.every((c) => legacy.grid[c] === legacy.grid[cells[0] ?? 0])) {
        cells.forEach((c) => lineCells.add(c));
      }
    }
  }
  return (
    <div className="scratch-face">
      <section aria-label="對號碼區" className="scratch-zone">
        <div className="scratch-zone-head">
          <span className="scratch-zone-title">對號碼</span>
        </div>
        <div className="mt-1.5 flex items-center gap-2">
          {ticket.lucky.map((n) => (
            <span key={n} className="scratch-lucky-ball">
              {String(n).padStart(2, "0")}
            </span>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          {legacy.yours.map((y, i) => (
            <div key={i} className={`scratch-number-cell ${
              result && ticket.lucky.includes(y.n) ? "scratch-cell-win" : ""}`}>
              <span className="scratch-number">{String(y.n).padStart(2, "0")}</span>
              <span className="scratch-number-prize">{y.prize.toLocaleString()} 金幣</span>
            </div>
          ))}
        </div>
      </section>
      <section aria-label="圖案區" className="scratch-zone">
        <div className="scratch-zone-head">
          <span className="scratch-zone-title">圖案區</span>
          <span className="scratch-zone-rule">
            {legacy.linePrize.toLocaleString()}・{legacy.targetPrize.toLocaleString()}
          </span>
        </div>
        <div className="mx-auto mt-2 grid w-fit grid-cols-3 gap-1.5">
          {legacy.grid.map((id, i) => (
            <div key={i} className={`scratch-grid-cell ${
              result && lineCells.has(i) ? "scratch-cell-win" : ""}`}>
              <ScratchSymbol id={id} size={38} />
              <span className="scratch-grid-label">
                {SCRATCH_SYMBOL_META[id]?.label ?? id}
              </span>
            </div>
          ))}
        </div>
      </section>
      <div className="grid grid-cols-2 gap-2">
        <section aria-label="金幣獎勵區" className="scratch-zone">
          <div className="scratch-bonus-cell">
            <ScratchSymbol id={legacy.bonus.symbol} size={38} />
            <span className="scratch-bonus-prize">
              {legacy.bonus.prize.toLocaleString()} 金幣
            </span>
          </div>
        </section>
        <section aria-label="倍數區" className="scratch-zone">
          <div className="scratch-bonus-cell">
            <span className="scratch-multiplier">×{ticket.multiplier}</span>
          </div>
        </section>
      </div>
    </div>
  );
}

export function ScratchDialog({ data, onClose }: { data: Room; onClose: () => void }) {
  const queryClient = useQueryClient();
  const scratch = data.casino.scratch;
  const [themeId, setThemeId] = useState<ScratchThemeId>(
    (scratch.pending?.theme as ScratchThemeId | undefined) ?? "band",
  );
  const [ticket, setTicket] = useState<ScratchTicketFace | null>(scratch.pending);
  const [result, setResult] = useState<ScratchResult | null>(null);
  const [pct, setPct] = useState(0);
  const [coatingGone, setCoatingGone] = useState(false);
  const [notice, setNotice] = useState("");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const lastSampleRef = useRef(0);
  const revealStartedRef = useRef(false);
  const pctRef = useRef(0);

  const theme = scratch.themes.find((t) => t.id === (ticket?.theme ?? themeId))
    ?? scratch.themes[0];
  const art = SCRATCH_THEME_ART[ticket?.theme ?? themeId] ?? SCRATCH_THEME_ART.band!;

  const buy = useMutation({
    mutationFn: (id: ScratchThemeId) => api.buyScratch({ theme: id }),
    onSuccess: (next) => {
      queryClient.setQueryData(["room"], next);
      const pending = next.casino.scratch.pending;
      if (pending) {
        revealStartedRef.current = false;
        pctRef.current = 0;
        setPct(0);
        setCoatingGone(false);
        setResult(null);
        setNotice("");
        setTicket(pending);
      }
    },
    onError: (error) =>
      setNotice(error instanceof Error && error.message ? error.message : "買票卡住了，再試一次？"),
  });

  const reveal = useMutation({
    mutationFn: () => api.revealScratch({}),
    onSuccess: (next) => {
      queryClient.setQueryData(["room"], next);
      setResult(next.scratchResult);
      setCoatingGone(true);
      setPct(100);
      pctRef.current = 100;
      setNotice("");
    },
    onError: (error) => {
      revealStartedRef.current = false;
      setCoatingGone(false);
      setNotice(error instanceof Error && error.message ? error.message : "結算卡住了，再按一次一鍵刮開？");
    },
  });

  const startReveal = () => {
    if (!ticket || result || revealStartedRef.current || reveal.isPending) return;
    revealStartedRef.current = true;
    setCoatingGone(true);
    reveal.mutate();
  };

  // Paint the scratch coating over the play area whenever a fresh
  // ticket appears. Silver foil with diagonal sheen, speckles, the
  // theme tint and big 刮開好運 lettering under the eraser.
  useEffect(() => {
    if (!ticket || result) return;
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const paint = () => {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      if (w === 0 || h === 0) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, "#e6e6f0");
      grad.addColorStop(0.35, "#b9b9cc");
      grad.addColorStop(0.55, "#dcdce8");
      grad.addColorStop(0.8, "#a8a8c0");
      grad.addColorStop(1, "#cfcfe0");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = art.accent;
      ctx.globalAlpha = 0.16;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 10;
      for (let x = -h; x < w + h; x += 44) {
        ctx.beginPath();
        ctx.moveTo(x, h);
        ctx.lineTo(x + h, 0);
        ctx.stroke();
      }
      for (let i = 0; i < 260; i++) {
        ctx.fillStyle = Math.random() < 0.5
          ? "rgba(255,255,255,0.5)" : "rgba(90,90,120,0.35)";
        ctx.beginPath();
        ctx.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(70,60,110,0.75)";
      ctx.font = `900 ${Math.min(44, w / 7)}px "Noto Sans TC", sans-serif`;
      ctx.fillText("刮 開 好 運", w / 2, h / 2 - 6);
      ctx.font = "900 15px sans-serif";
      ctx.fillStyle = "rgba(70,60,110,0.55)";
      ctx.fillText("S C R A T C H", w / 2, h / 2 + 24);
      ["#e5484d", "#f49ac1", "#f5c542", "#5b8dd9"].forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(w / 2 + (i - 1.5) * 26, h / 2 + 52, 7, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.strokeStyle = "rgba(255,255,255,0.65)";
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 6]);
      ctx.strokeRect(7, 7, w - 14, h - 14);
    };
    const raf = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticket?.id]);

  const samplePct = () => {
    const canvas = canvasRef.current;
    if (!canvas || canvas.width === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { data: px, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let cleared = 0;
    let total = 0;
    const step = 8;
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        total++;
        if ((px[(y * width + x) * 4 + 3] ?? 255) < 128) cleared++;
      }
    }
    const next = total > 0 ? Math.round((cleared / total) * 100) : 0;
    pctRef.current = next;
    setPct(next);
    if (next >= 50) startReveal();
  };

  const eraseAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 54;
    ctx.beginPath();
    const last = lastPointRef.current;
    if (last) {
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(x, y);
    } else {
      ctx.moveTo(x, y);
      ctx.lineTo(x + 0.1, y + 0.1);
    }
    ctx.stroke();
    ctx.globalCompositeOperation = "source-over";
    lastPointRef.current = { x, y };
    const now = performance.now();
    if (now - lastSampleRef.current > 150) {
      lastSampleRef.current = now;
      samplePct();
    }
  };

  const bigWin = result != null && result.big;
  const jackpot = result != null && result.jackpot;
  const trapHit = !!result && ticket?.play === "chest" && result.payout === 0;
  const missingMember = result && ticket?.play === "collect" && result.payout === 0
    ? MEMBERS.find((m) => !ticket.cells.some((c) => c.symbol === m))
    : undefined;

  return (
    <MachineShell
      title="結束樂團刮刮樂"
      icon={<Ticket size={19} className="text-[#ffe9a8]" aria-hidden />}
      coins={data.coins}
      onClose={onClose}
      variant="scratch"
    >
      <div className="casino-light-strip mt-3" aria-hidden>
        {Array.from({ length: 12 }).map((_, i) => (
          <span
            key={i}
            className={`casino-bulb ${MEMBER_BULBS[i % 4]}`}
            style={{ animationDelay: `${i * 0.14}s` }}
          />
        ))}
      </div>

      {!ticket ? (
        <>
          <div className="scratch-jackpot-banner mt-3" role="status">
            <Trophy size={18} aria-hidden />
            頭獎 {scratch.jackpot.toLocaleString()} 金幣
            <span className="scratch-jackpot-sub">每張 {scratch.price} 金幣</span>
          </div>
          <div
            className="mt-3 grid grid-cols-2 gap-2"
            role="group"
            aria-label="選擇刮刮樂票面主題"
          >
            {scratch.themes.map((t, i) => {
              const tArt = SCRATCH_THEME_ART[t.id] ?? SCRATCH_THEME_ART.band!;
              const PlayIcon = tArt.Icon;
              const selected = themeId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`主題 ${t.name}，${t.tagline}`}
                  onClick={() => setThemeId(t.id as ScratchThemeId)}
                  className={`scratch-theme-card ${selected ? "scratch-theme-card-on" : ""} ${
                    i === scratch.themes.length - 1 ? "col-span-2" : ""
                  }`}
                >
                  <img src={tArt.img} alt="" draggable={false} className="scratch-theme-img" />
                  <span className="scratch-theme-shade" aria-hidden />
                  <span className="scratch-theme-text">
                    <span className="scratch-theme-name">{t.name}</span>
                    <span className="scratch-theme-tag">{t.tagline}</span>
                  </span>
                  <span className="scratch-theme-play" aria-hidden>
                    <PlayIcon size={19} strokeWidth={2.4} />
                  </span>
                </button>
              );
            })}
          </div>
          {notice && (
            <p role="alert" className="mt-2 text-center text-sm font-bold text-[#ffb9cc]">{notice}</p>
          )}
          <button
            type="button"
            disabled={buy.isPending || data.coins < scratch.price}
            aria-label={`買一張${theme?.name ?? ""}刮刮樂，${scratch.price} 金幣`}
            onClick={() => buy.mutate(themeId)}
            className="casino-scratch-btn mt-3 w-full px-6 py-3.5 text-base"
          >
            {buy.isPending ? "買票中…" : `買一張・${scratch.price} 金幣`}
          </button>
          {data.coins < scratch.price && (
            <p className="mt-1.5 text-center text-xs font-bold text-[#ffd98a]">
              金幣不夠啦（目前 {data.coins} 枚），先和喜多互動賺一點再來買吧！
            </p>
          )}
        </>
      ) : (
        <>
          <div className="scratch-ticket relative mt-3 overflow-hidden rounded-[24px]">
            <div className="relative h-[92px]">
              <img
                src={art.img}
                alt=""
                draggable={false}
                className="absolute inset-0 h-full w-full object-cover"
                style={{ objectPosition: "50% 24%" }}
              />
              <span
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(90deg, ${art.accent}e6 0%, ${art.accent}99 45%, transparent 85%)`,
                }}
                aria-hidden
              />
              <div className="relative flex h-full flex-col justify-center px-4 text-white">
                <span className="text-xl font-black leading-tight drop-shadow">
                  {theme?.name}刮刮樂
                </span>
                <span className="text-xs font-bold text-white/90">
                  {theme?.tagline}・頭獎 {scratch.jackpot.toLocaleString()} 金幣
                </span>
              </div>
            </div>

            <div ref={wrapRef} className="relative">
              <ScratchFaceView ticket={ticket} result={result} />

              {!result && (
                <canvas
                  ref={canvasRef}
                  role="img"
                  aria-label="刮刮樂塗層，用手指或滑鼠刮開，或按下方一鍵刮開"
                  className={`scratch-canvas ${coatingGone ? "scratch-canvas-gone" : ""}`}
                  onPointerDown={(e) => {
                    if (coatingGone) return;
                    drawingRef.current = true;
                    lastPointRef.current = null;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    eraseAt(e.clientX, e.clientY);
                  }}
                  onPointerMove={(e) => {
                    if (!drawingRef.current || coatingGone) return;
                    eraseAt(e.clientX, e.clientY);
                  }}
                  onPointerUp={() => {
                    drawingRef.current = false;
                    lastPointRef.current = null;
                    samplePct();
                  }}
                  onPointerCancel={() => {
                    drawingRef.current = false;
                    lastPointRef.current = null;
                  }}
                  onContextMenu={(e) => e.preventDefault()}
                />
              )}

              {bigWin && result && (
                <div className="casino-celebrate">
                  <PixelDancers />
                  <Confetti />
                  <span className="casino-celebrate-text">
                    {jackpot
                      ? `頭獎 ${result.payout.toLocaleString()} 金幣！`
                      : `大獎 ${result.payout.toLocaleString()} 金幣！`}
                  </span>
                </div>
              )}
            </div>
          </div>

          {!result ? (
            <div className="scratch-sticky">
              <div
                className="scratch-progress mt-3"
                role="progressbar"
                aria-label="刮開進度"
                aria-valuenow={Math.min(100, pct)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <span
                  className="scratch-progress-fill"
                  style={{ width: `${Math.min(100, pct)}%` }}
                />
              </div>
              {notice && (
                <p role="alert" className="mt-2 text-center text-sm font-bold text-[#ffb9cc]">{notice}</p>
              )}
              <button
                type="button"
                disabled={reveal.isPending}
                aria-label="一鍵刮開這張刮刮樂並結算"
                onClick={startReveal}
                className="casino-scratch-btn mt-2.5 flex w-full items-center justify-center gap-1.5 px-6 py-3.5 text-base"
              >
                <Eraser size={18} aria-hidden />
                {reveal.isPending ? "結算中…" : "一鍵刮開"}
              </button>
            </div>
          ) : (
            <div className="scratch-sticky">
              <div className="casino-readout mt-3" aria-live="polite">
                <span
                  className={`text-xl font-black tabular-nums ${
                    result.payout > 0 ? "text-[#ffd98a]" : "text-white/70"
                  }`}
                >
                  {result.payout > 0
                    ? <WinAmount key={ticket.id} win={result.payout} />
                    : "未中獎"}
                </span>
                {result.payout > 0 && result.multiplier > 1 && (
                  <span className="casino-bonus-chip">
                    <Zap size={14} aria-hidden />
                    基礎 {result.basePrize.toLocaleString()} ×{result.multiplier}
                  </span>
                )}
              </div>
              {(result.wins.length > 0 || trapHit || missingMember) && (
                <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                  {result.wins.map((w) => (
                    <span key={w.kind} className="scratch-win-chip">
                      {w.label} +{w.amount.toLocaleString()}
                      {result.multiplier > 1 ? `（×${result.multiplier} 前）` : ""}
                    </span>
                  ))}
                  {trapHit && (
                    <span className="scratch-win-chip scratch-trap-chip">
                      陷阱！金幣被沒收
                    </span>
                  )}
                  {missingMember && (
                    <span className="scratch-win-chip">
                      差一點，{SCRATCH_SYMBOL_META[missingMember]?.label}沒出現
                    </span>
                  )}
                </div>
              )}
              <p className="mt-2 text-center text-sm font-bold leading-relaxed text-white/90">
                {result.line}{" "}
                <MoodChip moodDelta={result.moodDelta} energyDelta={result.energyDelta} />
              </p>
              {notice && (
                <p role="alert" className="mt-2 text-center text-sm font-bold text-[#ffb9cc]">{notice}</p>
              )}
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  disabled={buy.isPending || data.coins < scratch.price}
                  aria-label={`再買一張${theme?.name ?? ""}刮刮樂，${scratch.price} 金幣`}
                  onClick={() => buy.mutate(ticket.theme as ScratchThemeId)}
                  className="casino-scratch-btn flex-1 px-5 py-3.5 text-base"
                >
                  {buy.isPending ? "買票中…" : `再買一張・${scratch.price} 金幣`}
                </button>
                <button
                  type="button"
                  aria-label="換一個刮刮樂主題"
                  onClick={() => {
                    setTicket(null);
                    setResult(null);
                    setPct(0);
                    pctRef.current = 0;
                    setCoatingGone(false);
                    revealStartedRef.current = false;
                  }}
                  className="casino-utility-btn px-5 py-3.5 text-base"
                >
                  換主題
                </button>
              </div>
              {data.coins < scratch.price && (
                <p className="mt-1.5 text-center text-xs font-bold text-[#ffd98a]">
                  金幣不夠再買一張啦，先和喜多互動賺一點吧！
                </p>
              )}
            </div>
          )}
        </>
      )}

      <p className="mt-2.5 text-center text-xs font-bold tabular-nums text-white/60">
        累計買 {scratch.plays} 張・中獎 {scratch.wins} 次・大獎 {scratch.jackpots} 次・
        投入 {scratch.wagered}・付出 {scratch.paid} 金幣
      </p>
    </MachineShell>
  );
}
