// 結束樂團老虎機＋刮刮樂 — coin-linked entertainment below the
// 轉蛋 row. The server is authoritative: the slot
// returns a structured result and this file stages the machine演出
// around it (reels braking in sequence with a reach slow-mo, payline
// flashes, coin bursts, 777 confetti); the scratch card (2026-12-13,
// replacing 柏青哥） is bought for 50 coins, stored pending on the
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
Anchor, Bath, Cherry, Cloud, Coffee, Coins, Crown, Droplet, Drum, Eraser,
FastForward, Fish, Flame, Flashlight, Gem, Guitar, Heart, Leaf, Mic,
Moon, Mountain, Music2, Pill, Sailboat, Scroll, Shell, Sparkles, Star,
Sun, Sword, Ticket, Trophy, Umbrella, Waves, Wind, X, Zap,
type LucideIcon,
} from "lucide-react";
import { api, type ApiResponse } from "./api";
import kitaImg from "./assets/event2-kita.webp";
import bocchiImg from "./assets/member-bocchi.webp";
import nijikaImg from "./assets/member-nijika.webp";
import ryoImg from "./assets/member-ryo.webp";
import groupImg from "./assets/event2-group.webp";
import concertImg from "./assets/event2-concert.webp";
import coastImg from "./assets/ev/coast_qingshui_gaomei.webp";
import fantasyImg from "./assets/event2-festival.webp";
import onsenImg from "./assets/jp-onsen-hakone.webp";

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
      const p = Math.min(1, (t - start) / 900);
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

// ---- 刮刮樂 (2026-12-13, replaces 柏青哥) ----------------------------
// Buy a 50-coin ticket in one of five themes, scratch the coating
// off with finger/mouse (canvas destination-out erasing, progress
// sampled from alpha; ≥50% cleared auto-settles) or one-tap reveal.
// The ticket face has four play areas: 對號碼 / 3×3 圖案連線+找圖案 /
// 金幣獎勵區 / 倍數區. Settlement is server-side (revealScratch);
// a bought-but-unscratched ticket persists, so reopening resumes it.

type ScratchThemeId = "band" | "concert" | "coast" | "fantasy" | "onsen";

const SCRATCH_THEME_ART: Record<string, { img: string; accent: string }> = {
  band: { img: groupImg, accent: "#e5484d" },
  concert: { img: concertImg, accent: "#8c5cff" },
  coast: { img: coastImg, accent: "#e8a33d" },
  fantasy: { img: fantasyImg, accent: "#5b3a9e" },
  // Tickets bought before the 2026-12-13 theme rename carry the old id.
  xian: { img: fantasyImg, accent: "#5b3a9e" },
  onsen: { img: onsenImg, accent: "#3a7bd5" },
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
      // Diagonal sheen stripes.
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 10;
      for (let x = -h; x < w + h; x += 44) {
        ctx.beginPath();
        ctx.moveTo(x, h);
        ctx.lineTo(x + h, 0);
        ctx.stroke();
      }
      // Speckles.
      for (let i = 0; i < 260; i++) {
        ctx.fillStyle = Math.random() < 0.5
          ? "rgba(255,255,255,0.5)" : "rgba(90,90,120,0.35)";
        ctx.beginPath();
        ctx.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      // Lettering.
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(70,60,110,0.75)";
      ctx.font = `900 ${Math.min(44, w / 7)}px "Noto Sans TC", sans-serif`;
      ctx.fillText("刮 開 好 運", w / 2, h / 2 - 6);
      ctx.font = "900 15px sans-serif";
      ctx.fillStyle = "rgba(70,60,110,0.55)";
      ctx.fillText("S C R A T C H", w / 2, h / 2 + 24);
      // Four member-colour dots.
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

  const winKinds = new Set((result?.wins ?? []).map((w) => w.kind));
  const lineCells = new Set<number>();
  if (ticket && result && winKinds.has("line")) {
    for (const cells of SCRATCH_GRID_LINES) {
      if (cells.every((c) => ticket.grid[c] === ticket.grid[cells[0] ?? 0])) {
        cells.forEach((c) => lineCells.add(c));
      }
    }
  }
  const bigWin = result != null && result.big;
  const jackpot = result != null && result.jackpot;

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
              const selected = themeId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`主題 ${t.name}，${t.tagline}，找 ${t.targetLabel}`}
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
                </button>
              );
            })}
          </div>
          <p className="mt-2.5 text-center text-xs font-bold leading-relaxed text-white/75">
            一張票四個遊戲區：對號碼・圖案連線・找圖案・金幣獎勵區，再乘倍數區
            <span className="block tabular-nums text-white/55">
              獎金 {scratch.tiers.map((v) => v.toLocaleString()).join(" / ")} 金幣
            </span>
          </p>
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
            {/* Ticket header (always visible, like a printed ticket) */}
            <div className="relative h-[78px]">
              <img
                src={art.img}
                alt=""
                draggable={false}
                className="absolute inset-0 h-full w-full object-cover"
                style={{ objectPosition: "50% 30%" }}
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
                <span className="mt-0.5 text-[10px] font-bold tabular-nums text-white/70">
                  票號 {ticket.id}・面額 {scratch.price} 金幣
                </span>
              </div>
            </div>

            {/* Play area under the coating */}
            <div ref={wrapRef} className="relative">
              <div className="scratch-face">
                {/* A 對號碼 */}
                <section aria-label="對號碼區" className="scratch-zone">
                  <div className="scratch-zone-head">
                    <span className="scratch-zone-title">對號碼</span>
                    <span className="scratch-zone-rule">對中幸運號碼，贏該號碼下方獎金</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="scratch-lucky-label">幸運號碼</span>
                    {ticket.lucky.map((n) => (
                      <span key={n} className="scratch-lucky-ball">
                        {String(n).padStart(2, "0")}
                      </span>
                    ))}
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-1.5">
                    {ticket.yours.map((y, i) => {
                      const hit = !!result && ticket.lucky.includes(y.n);
                      return (
                        <div
                          key={i}
                          className={`scratch-number-cell ${hit ? "scratch-cell-win" : ""}`}
                        >
                          <span className="scratch-number">
                            {String(y.n).padStart(2, "0")}
                          </span>
                          <span className="scratch-number-prize">
                            {y.prize.toLocaleString()} 金幣
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* B 圖案區 */}
                <section aria-label="圖案區" className="scratch-zone">
                  <div className="scratch-zone-head">
                    <span className="scratch-zone-title">圖案區</span>
                    <span className="scratch-zone-rule">
                      連線得 {ticket.linePrize.toLocaleString()}・找 3 個{theme?.targetLabel}得{" "}
                      {ticket.targetPrize.toLocaleString()}
                    </span>
                  </div>
                  <div className="mx-auto mt-2 grid w-fit grid-cols-3 gap-1.5">
                    {ticket.grid.map((id, i) => {
                      const hit = !!result && (
                        lineCells.has(i) ||
                        (winKinds.has("target") && id === theme?.target)
                      );
                      return (
                        <div
                          key={i}
                          className={`scratch-grid-cell ${hit ? "scratch-cell-win" : ""}`}
                        >
                          <ScratchSymbol id={id} size={38} />
                          <span className="scratch-grid-label">
                            {SCRATCH_SYMBOL_META[id]?.label ?? id}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* C 獎金區 + 倍數區 */}
                <div className="grid grid-cols-2 gap-2">
                  <section aria-label="金幣獎勵區" className="scratch-zone">
                    <div className="scratch-zone-head">
                      <span className="scratch-zone-title">獎勵區</span>
                      <span className="scratch-zone-rule">刮出金幣得獎</span>
                    </div>
                    <div
                      className={`scratch-bonus-cell ${
                        result && winKinds.has("bonus") ? "scratch-cell-win" : ""
                      }`}
                    >
                      <ScratchSymbol id={ticket.bonus.symbol} size={38} />
                      <span className="scratch-bonus-prize">
                        {ticket.bonus.prize.toLocaleString()} 金幣
                      </span>
                    </div>
                  </section>
                  <section aria-label="倍數區" className="scratch-zone">
                    <div className="scratch-zone-head">
                      <span className="scratch-zone-title">倍數區</span>
                      <span className="scratch-zone-rule">總獎金倍數</span>
                    </div>
                    <div
                      className={`scratch-bonus-cell ${
                        result && result.payout > 0 && ticket.multiplier > 1
                          ? "scratch-cell-win" : ""
                      }`}
                    >
                      <span className="scratch-multiplier">×{ticket.multiplier}</span>
                    </div>
                  </section>
                </div>
              </div>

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
              <p className="mt-1.5 text-center text-xs font-bold text-white/75">
                用手指或滑鼠刮開塗層，刮過一半自動結算（已刮 {Math.min(100, pct)}%）
              </p>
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
              {result.wins.length > 0 && (
                <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                  {result.wins.map((w) => (
                    <span key={w.kind} className="scratch-win-chip">
                      {w.label} +{w.amount.toLocaleString()}
                      {result.multiplier > 1 ? `（×${result.multiplier} 前）` : ""}
                    </span>
                  ))}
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
