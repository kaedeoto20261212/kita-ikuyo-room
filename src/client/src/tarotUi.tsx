// 塔羅占卜 UI (2026-12-12): Kita the fortune teller hosts a daily
// three-card spread （過去/現在/未來） from the full 78-card deck.
// Card faces are drawn in CSS/SVG: Major Arcana get a dedicated
// emblem + palette per card, Minor Arcana show suit pips in classic
// layouts (court cards get a crowned emblem), backs share one
// star-and-moon design, reversed cards render upside down.
import { getPlayerName } from "./localSave";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
Anchor, Bell, Castle, Church, Coins, Crown, Feather, FerrisWheel,
Flower2, Ghost, Globe, Heart, Lamp, Moon, MoonStar, PawPrint,
Scale, Shield, Skull, Sparkles, Star, Sun, Sword, Wand, Waves,
Wine, X,
} from "lucide-react";
import type { ApiResponse } from "./api";
import type { api } from "./api";
import tarotKitaImg from "./assets/tarot-kita.webp";

type Room = ApiResponse<typeof api, "getRoom">;
type Reading = NonNullable<Room["tarot"]["today"]>;
type DrawnCard = Reading["cards"][number];
type HistoryCard = Room["tarot"]["history"][number]["cards"][number];
type FaceCard = Pick<DrawnCard,
  "id" | "name" | "en" | "arcana" | "suit" | "rank" | "numeral" | "reversed">;

// Dedicated emblem + palette for each of the 22 Major Arcana.
const MAJOR_ART: Record<number, { icon: ReactNode; bg: string; ink: string }> = {
  0: { icon: <Feather aria-hidden />, bg: "linear-gradient(160deg,#a8d8f0,#e8f6ff)", ink: "#2c5f7c" },
  1: { icon: <Wand aria-hidden />, bg: "linear-gradient(160deg,#f6c453,#fdeeda)", ink: "#8c4a12" },
  2: { icon: <MoonStar aria-hidden />, bg: "linear-gradient(160deg,#3a3f7a,#8b93d8)", ink: "#f2efff" },
  3: { icon: <Flower2 aria-hidden />, bg: "linear-gradient(160deg,#f7c8d8,#fff0e6)", ink: "#9c3d5e" },
  4: { icon: <Crown aria-hidden />, bg: "linear-gradient(160deg,#c0392b,#f2b8a0)", ink: "#fff3e8" },
  5: { icon: <Church aria-hidden />, bg: "linear-gradient(160deg,#e8dcc0,#fff8ea)", ink: "#7a5c1e" },
  6: { icon: <Heart aria-hidden />, bg: "linear-gradient(160deg,#f78fb3,#ffe3ee)", ink: "#a4133c" },
  7: { icon: <Shield aria-hidden />, bg: "linear-gradient(160deg,#4a6fa5,#cfe3f7)", ink: "#ffffff" },
  8: { icon: <PawPrint aria-hidden />, bg: "linear-gradient(160deg,#f2a65a,#ffe8d1)", ink: "#8c4a12" },
  9: { icon: <Lamp aria-hidden />, bg: "linear-gradient(160deg,#4a4e69,#b8bdd6)", ink: "#fff6d8" },
  10: { icon: <FerrisWheel aria-hidden />, bg: "linear-gradient(160deg,#7b5ea7,#e3d7f7)", ink: "#ffffff" },
  11: { icon: <Scale aria-hidden />, bg: "linear-gradient(160deg,#dfe6ee,#ffffff)", ink: "#3d5a73" },
  12: { icon: <Anchor aria-hidden />, bg: "linear-gradient(160deg,#7fc8bc,#e6f7f2)", ink: "#1f5c50" },
  13: { icon: <Skull aria-hidden />, bg: "linear-gradient(160deg,#2b2d42,#8d99ae)", ink: "#f4f4f8" },
  14: { icon: <Waves aria-hidden />, bg: "linear-gradient(160deg,#90e0d8,#eafff8)", ink: "#16697a" },
  15: { icon: <Ghost aria-hidden />, bg: "linear-gradient(160deg,#3d1d52,#7b4a9e)", ink: "#f3e8ff" },
  16: { icon: <Castle aria-hidden />, bg: "linear-gradient(160deg,#5a4a6a,#f2c14e)", ink: "#ffffff" },
  17: { icon: <Star aria-hidden />, bg: "linear-gradient(160deg,#2b3a67,#9db8e8)", ink: "#fff3b0" },
  18: { icon: <Moon aria-hidden />, bg: "linear-gradient(160deg,#3c3663,#a79fd1)", ink: "#f6f0ff" },
  19: { icon: <Sun aria-hidden />, bg: "linear-gradient(160deg,#ffb703,#fff3c4)", ink: "#8c5a00" },
  20: { icon: <Bell aria-hidden />, bg: "linear-gradient(160deg,#f4e1c1,#fffaf0)", ink: "#96690f" },
  21: { icon: <Globe aria-hidden />, bg: "linear-gradient(160deg,#6abf8a,#e2f7e9)", ink: "#14532d" },
};

const SUIT_ART: Record<string, { icon: ReactNode; bg: string; ink: string; label: string }> = {
  wands: { icon: <Wand aria-hidden />, bg: "linear-gradient(160deg,#f2994a,#fdeeda)", ink: "#9a4a0f", label: "權杖・火" },
  cups: { icon: <Wine aria-hidden />, bg: "linear-gradient(160deg,#5aa9e6,#e3f2fd)", ink: "#17557f", label: "聖杯・水" },
  swords: { icon: <Sword aria-hidden />, bg: "linear-gradient(160deg,#8e9aaf,#eef1f6)", ink: "#3c4a63", label: "寶劍・風" },
  pentacles: { icon: <Coins aria-hidden />, bg: "linear-gradient(160deg,#d9a441,#fdf3d8)", ink: "#7a5410", label: "錢幣・土" },
};

// Classic pip layouts (x%, y%) for ranks 1..10.
const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[50, 22], [50, 78]],
  3: [[50, 20], [50, 50], [50, 80]],
  4: [[28, 24], [72, 24], [28, 76], [72, 76]],
  5: [[28, 22], [72, 22], [50, 50], [28, 78], [72, 78]],
  6: [[28, 20], [72, 20], [28, 50], [72, 50], [28, 80], [72, 80]],
  7: [[28, 18], [72, 18], [50, 34], [28, 50], [72, 50], [28, 82], [72, 82]],
  8: [[28, 16], [72, 16], [28, 39], [72, 39], [28, 61], [72, 61], [28, 84], [72, 84]],
  9: [[28, 15], [72, 15], [28, 38], [72, 38], [50, 50], [28, 62], [72, 62], [28, 85], [72, 85]],
  10: [[28, 13], [72, 13], [50, 26], [28, 39], [72, 39], [28, 61], [72, 61], [50, 74], [28, 87], [72, 87]],
};

const COURT_ICON: Record<number, ReactNode> = {
  11: <Feather aria-hidden />,
  12: <Shield aria-hidden />,
  13: <Crown aria-hidden />,
  14: <Crown aria-hidden />,
};

export function TarotCardFace({ card, small = false }: { card: FaceCard; small?: boolean }) {
  const major = card.arcana === "major" ? MAJOR_ART[card.rank] : undefined;
  const suit = card.suit ? SUIT_ART[card.suit] : undefined;
  const art = major ?? suit ?? SUIT_ART.wands!;
  const isCourt = card.arcana === "minor" && card.rank >= 11;
  const isAce = card.arcana === "minor" && card.rank === 1;
  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden rounded-[10px] shadow-[inset_0_0_0_2px_rgba(184,134,11,0.75),inset_0_0_0_5px_rgba(255,251,240,0.9),inset_0_0_0_7px_rgba(184,134,11,0.55)]"
      style={{ background: art.bg, color: art.ink }}
      role="img"
      aria-label={`${card.name}${card.reversed ? "（逆位）" : "（正位）"}`}
    >
      <div className={`flex h-full flex-col ${card.reversed ? "rotate-180" : ""}`}>
        <div className={`flex items-start justify-between px-2 ${small ? "pt-1" : "pt-1.5"}`}>
          <span className={`${small ? "text-[10px]" : "text-[13px]"} font-black leading-none tracking-wide`}>
            {card.arcana === "major" ? card.numeral : card.numeral}
          </span>
          <span className="[&>svg]:h-3.5 [&>svg]:w-3.5 opacity-80">{art.icon}</span>
        </div>
        <div className="relative min-h-0 flex-1">
          {card.arcana === "major" || isAce ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
              <span className={`flex items-center justify-center rounded-full bg-white/35 shadow-[inset_0_0_0_2px_rgba(184,134,11,0.6)] ${small ? "h-10 w-10 [&>svg]:h-6 [&>svg]:w-6" : "h-14 w-14 [&>svg]:h-9 [&>svg]:w-9"}`}>
                {art.icon}
              </span>
              {!small && (
                <span className="flex gap-1 opacity-70 [&>svg]:h-3 [&>svg]:w-3">
                  <Star aria-hidden /><Sparkles aria-hidden /><Star aria-hidden />
                </span>
              )}
            </div>
          ) : isCourt ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5">
              <span className={`${small ? "[&>svg]:h-5 [&>svg]:w-5" : "[&>svg]:h-7 [&>svg]:w-7"}`}>
                {COURT_ICON[card.rank]}
              </span>
              <span className={`flex items-center justify-center rounded-full bg-white/35 shadow-[inset_0_0_0_2px_rgba(184,134,11,0.6)] ${small ? "h-9 w-9 [&>svg]:h-5 [&>svg]:w-5" : "h-12 w-12 [&>svg]:h-7 [&>svg]:w-7"}`}>
                {art.icon}
              </span>
            </div>
          ) : (
            (PIPS[card.rank] ?? []).map(([x, y], i) => (
              <span
                key={i}
                className={`absolute -translate-x-1/2 -translate-y-1/2 ${small ? "[&>svg]:h-3.5 [&>svg]:w-3.5" : "[&>svg]:h-5 [&>svg]:w-5"} ${y > 55 ? "rotate-180" : ""}`}
                style={{ left: `${x}%`, top: `${y}%` }}
              >
                {art.icon}
              </span>
            ))
          )}
        </div>
        <div className={`px-1 text-center ${small ? "pb-1" : "pb-1.5"}`}>
          <p className={`${small ? "text-[10px]" : "text-[13px]"} font-black leading-tight`}>{card.name}</p>
          {!small && (
            <p className="text-[7.5px] font-bold uppercase leading-tight tracking-[0.08em] opacity-75">
              {card.en}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function TarotCardBack({ shuffling = false }: { shuffling?: boolean }) {
  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden rounded-[10px] shadow-[inset_0_0_0_2px_rgba(232,197,106,0.9),inset_0_0_0_5px_rgba(46,26,82,1),inset_0_0_0_7px_rgba(232,197,106,0.55)] ${shuffling ? "tarot-shuffle" : ""}`}
      style={{
        background:
          "radial-gradient(circle at 50% 42%, #5b3a8c 0%, #3a2166 55%, #241243 100%)",
      }}
      role="img"
      aria-label="塔羅牌牌背"
    >
      <span
        className="absolute inset-2 rounded-[8px] opacity-60"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,233,180,0.85) 1px, transparent 1.6px)",
          backgroundSize: "14px 14px",
        }}
        aria-hidden
      />
      <span className="relative flex h-14 w-14 items-center justify-center rounded-full text-[#ffe9b4] shadow-[inset_0_0_0_2px_rgba(232,197,106,0.8)] [&>svg]:h-8 [&>svg]:w-8">
        <MoonStar aria-hidden />
      </span>
      <span className="absolute left-2 top-2 text-[#ffe9b4]/80 [&>svg]:h-3 [&>svg]:w-3"><Star aria-hidden /></span>
      <span className="absolute bottom-2 right-2 text-[#ffe9b4]/80 [&>svg]:h-3 [&>svg]:w-3"><Star aria-hidden /></span>
      <span className="absolute bottom-2 left-2 text-[#ffe9b4]/60 [&>svg]:h-3 [&>svg]:w-3"><Sparkles aria-hidden /></span>
      <span className="absolute right-2 top-2 text-[#ffe9b4]/60 [&>svg]:h-3 [&>svg]:w-3"><Sparkles aria-hidden /></span>
    </div>
  );
}

function Stars({ n }: { n: number }) {
  return (
    <span className="flex items-center gap-0.5" aria-label={`今日運勢 ${n} 顆星，滿分 5 顆`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={18}
          aria-hidden
          className={i <= n ? "fill-[#f2b705] text-[#f2b705]" : "text-black/20 dark:text-white/25"}
        />
      ))}
    </span>
  );
}

export function TarotDialog({
  data,
  drawing,
  onDraw,
  onClose,
}: {
  data: Room;
  drawing: boolean;
  onDraw: () => void;
  onClose: () => void;
}) {
  const today = data.tarot.today;
  const [phase, setPhase] = useState<"intro" | "shuffling" | "revealed">(
    today ? "revealed" : "intro",
  );
  const [flipped, setFlipped] = useState(today ? 3 : 0);
  const [selected, setSelected] = useState(1);
  const [historyOpen, setHistoryOpen] = useState<string | null>(null);
  const shuffleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // When the draw lands while shuffling, reveal with staggered flips.
  useEffect(() => {
    if (phase === "shuffling" && today) {
      const t = setTimeout(() => {
        setPhase("revealed");
        setFlipped(0);
        [0, 1, 2].forEach((i) =>
          setTimeout(() => setFlipped(i + 1), 350 + i * 650),
        );
      }, 900);
      return () => clearTimeout(t);
    }
  }, [phase, today]);

  useEffect(() => () => {
    if (shuffleTimer.current) clearTimeout(shuffleTimer.current);
  }, []);

  const startDraw = () => {
    setPhase("shuffling");
    onDraw();
  };

  const sel: DrawnCard | undefined = today?.cards[selected];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-3 pb-safe-offset-4 sm:items-center">
      <button type="button" aria-label="關閉塔羅占卜" onClick={onClose} className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" />
      <div
        role="dialog"
        aria-label="塔羅占卜"
        className="bubble-in relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-[28px] bg-[var(--surface)] shadow-2xl"
      >
        <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden">
          <img
            src={tarotKitaImg}
            alt="占卜師造型的喜多郁代披著星月斗篷，坐在水晶球與塔羅牌前邀請你占卜"
            className="absolute inset-0 h-full w-full object-cover object-[50%_30%]"
          />
          <span className="absolute left-3 top-3 rounded-full bg-[#3a2166] px-3 py-1 text-[11px] font-black leading-[1.4] tracking-[0.14em] text-[#ffe9b4] shadow">
            每日塔羅
          </span>
          <button
            type="button"
            aria-label="先關閉"
            onClick={onClose}
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm"
          >
            <X size={16} aria-hidden />
          </button>
        </div>

        <div className="px-5 pb-5 pt-4">
          <h2 className="flex items-center gap-2 text-[19px] font-black leading-[1.35] tracking-wide">
            <MoonStar size={20} className="text-[#5b3a8c] dark:text-[#c9aef5]" aria-hidden />
            喜多的塔羅占卜室
          </h2>
          <p className="mt-1.5 text-sm font-medium leading-[1.7] text-[var(--dim)]">
            {phase === "revealed" && today
              ? `${getPlayerName()}，這是你今天（${today.date}）的運勢牌陣。點任一張牌，我會逐張講解給你聽喔！`
              : `${getPlayerName()}，歡迎來到我的占卜室！心裡想著「我今天的運勢如何」，我會為你洗牌抽牌喔。`}
          </p>

          <details className="mt-3 rounded-2xl bg-[#f1eafd] px-3.5 py-2.5 dark:bg-[#352452]">
            <summary className="cursor-pointer text-sm font-black text-[#4a2d7a] dark:text-[#d9c8ff]">
              占卜規則與牌陣說明
            </summary>
            <div className="mt-2 space-y-1.5 text-[13px] font-medium leading-[1.75] text-[#4a2d7a] dark:text-[#e6dbff]">
              <p>使用完整 78 張塔羅牌：22 張大阿爾克那（愚者～世界，代表人生大主題）＋ 56 張小阿爾克那（權杖＝火・行動、聖杯＝水・情感、寶劍＝風・思考、錢幣＝土・金錢與健康，各 14 張）。</p>
              <p>洗牌後抽三張「過去／現在／未來」牌陣：過去看影響今天的背景，現在是今日運勢主軸，未來指出今天的走向與提醒。</p>
              <p>牌面正著出現是「正位」，能量順暢發揮；倒著出現是「逆位」，代表能量受阻、內化或需要調整，逆位不一定是壞事。</p>
              <p>每天（台北時間）可以占卜一次，抽過的結果會保存，明天再來抽新的。占卜僅供娛樂參考，重要決定還是要靠自己的判斷喔！</p>
            </div>
          </details>

          {/* Spread */}
          <div className="mt-4 grid grid-cols-3 gap-2.5" aria-label="三張牌陣：過去、現在、未來">
            {(["過去", "現在", "未來"] as const).map((label, i) => {
              const card = today?.cards[i];
              const isFlipped = phase === "revealed" && flipped > i;
              return (
                <div key={label} className="flex flex-col items-center gap-1.5">
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-black tracking-[0.2em] ${i === 1 ? "bg-[#5b3a8c] text-[#ffe9b4]" : "bg-black/[0.06] text-[var(--dim)] dark:bg-white/10"}`}>
                    {label}
                  </span>
                  <button
                    type="button"
                    disabled={!card || phase !== "revealed"}
                    onClick={() => setSelected(i)}
                    aria-label={card && isFlipped
                      ? `${label}牌：${card.name}${card.reversed ? "逆位" : "正位"}，點我看講解`
                      : `${label}牌，尚未翻開`}
                    className={`aspect-[7/12] w-full max-w-[118px] rounded-[10px] transition-transform [perspective:700px] ${selected === i && phase === "revealed" ? "ring-[3px] ring-[#e8a33d] ring-offset-2 ring-offset-[var(--surface)]" : ""}`}
                  >
                    <span
                      className="relative block h-full w-full transition-transform duration-700 [transform-style:preserve-3d]"
                      style={{ transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)" }}
                    >
                      <span className="absolute inset-0 [backface-visibility:hidden]">
                        <TarotCardBack shuffling={phase === "shuffling"} />
                      </span>
                      <span className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]">
                        {card ? <TarotCardFace card={card} /> : <TarotCardBack />}
                      </span>
                    </span>
                  </button>
                  <span className="min-h-[18px] text-center text-xs font-black leading-tight">
                    {card && isFlipped
                      ? <>{card.name}<span className={card.reversed ? "text-[#c2436b]" : "text-[#2e7d5b] dark:text-[#8fd8b8]"}>・{card.reversed ? "逆位" : "正位"}</span></>
                      : phase === "shuffling" ? "洗牌中…" : "？"}
                  </span>
                </div>
              );
            })}
          </div>

          {phase !== "revealed" && (
            <button
              type="button"
              disabled={drawing || phase === "shuffling"}
              onClick={startDraw}
              aria-label="洗牌並抽三張牌占卜今日運勢"
              className="mt-4 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#6d46a8] to-[#3a2166] px-3 py-2.5 text-[15px] font-black leading-snug text-[#ffe9b4] shadow-md transition-transform active:scale-[0.98] disabled:opacity-60"
            >
              <Sparkles size={18} aria-hidden />
              {phase === "shuffling" ? "洗牌中…把心願交給星星" : "洗牌並抽牌（每天一次）"}
            </button>
          )}

          {phase === "revealed" && today && sel && (
            <>
              <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl bg-[#fff6e0] px-3.5 py-2.5 dark:bg-[#4a3a1a]">
                <span className="text-sm font-black text-[#8c5a00] dark:text-[#ffd98a]">今日運勢</span>
                <Stars n={today.stars} />
              </div>

              {/* Selected card reading */}
              <section aria-label={`${sel.position}牌講解`} className="mt-3 rounded-2xl bg-black/[0.04] px-4 py-3 dark:bg-white/[0.07]">
                <h3 className="text-base font-black leading-snug">
                  {sel.position}｜{sel.name}
                  <span className={`ml-1.5 rounded-full px-2 py-0.5 text-[11px] font-black text-white ${sel.reversed ? "bg-[#c2436b]" : "bg-[#2e7d5b]"}`}>
                    {sel.reversed ? "逆位" : "正位"}
                  </span>
                  <span className="ml-1.5 text-xs font-bold text-[var(--dim)]">
                    {sel.arcana === "major" ? `大阿爾克那 ${sel.numeral}` : sel.suit ? SUIT_ART[sel.suit]!.label : ""}・{sel.en}
                  </span>
                </h3>
                <p className="mt-1 text-xs font-bold text-[var(--dim)]">{sel.positionDesc}</p>
                <p className="mt-2 flex flex-wrap gap-1.5" aria-label="關鍵字">
                  {sel.keywords.map((k) => (
                    <span key={k} className="rounded-full bg-[#e8defc] px-2.5 py-0.5 text-xs font-black text-[#4a2d7a] dark:bg-[#453068] dark:text-[#e6dbff]">{k}</span>
                  ))}
                </p>
                <p className="mt-2 text-sm font-medium leading-[1.75]">{sel.meaning}</p>
                <p className="mt-1.5 text-sm font-medium leading-[1.75] text-[var(--dim)]">{sel.positionText}</p>
              </section>

              {/* Overall fortune */}
              <section aria-label="今日運勢綜合解讀" className="mt-3 space-y-2.5">
                <h3 className="text-base font-black">喜多的綜合解讀</h3>
                {([
                  ["整體運勢", today.overall],
                  ["工作／學業", today.work],
                  ["感情", today.love],
                  ["人際", today.social],
                  ["健康提醒", today.health],
                ] as const).map(([label, text]) => (
                  <p key={label} className="text-sm font-medium leading-[1.75]">
                    <span className="mr-1.5 rounded-md bg-[#5b3a8c] px-1.5 py-0.5 text-[11px] font-black text-[#ffe9b4]">{label}</span>
                    {text}
                  </p>
                ))}
                <div className="flex flex-wrap gap-1.5 pt-0.5" aria-label="幸運小物">
                  <span className="rounded-full bg-[#ffe9ee] px-3 py-1 text-xs font-black text-[#a4133c] dark:bg-[#55263a] dark:text-[#ffc9d9]">幸運色：{today.luckyColor}</span>
                  <span className="rounded-full bg-[#e3f2fd] px-3 py-1 text-xs font-black text-[#17557f] dark:bg-[#274b63] dark:text-[#bcd8ee]">幸運物：{today.luckyItem}</span>
                  <span className="rounded-full bg-[#fff3d6] px-3 py-1 text-xs font-black text-[#8c5a00] dark:bg-[#4a3a1a] dark:text-[#ffd98a]">幸運數字：{today.luckyNumber}</span>
                </div>
                <p className="rounded-2xl bg-[#ffe9ee] px-4 py-3 text-sm font-bold leading-[1.75] text-[#8c2b4a] dark:bg-[#55263a] dark:text-[#ffc9d9]">
                  喜多郁代 說：{today.kitaLine}
                </p>
                <p className="text-center text-xs font-bold text-[var(--dim)]">
                  今天已經占卜過囉，結果會保存在這裡，明天再來抽新的運勢吧！
                </p>
              </section>
            </>
          )}

          {/* History */}
          {data.tarot.history.length > 0 && (
            <section aria-label="過去的占卜紀錄" className="mt-4">
              <h3 className="text-base font-black">占卜歷史紀錄</h3>
              <div className="mt-2 space-y-2">
                {data.tarot.history.map((h) => (
                  <div key={h.date} className="rounded-2xl bg-black/[0.04] px-3.5 py-2.5 dark:bg-white/[0.07]">
                    <button
                      type="button"
                      aria-label={`${h.date}的占卜紀錄，${historyOpen === h.date ? "收起" : "展開"}查看`}
                      aria-expanded={historyOpen === h.date}
                      onClick={() => setHistoryOpen(historyOpen === h.date ? null : h.date)}
                      className="flex w-full items-center gap-2 text-left"
                    >
                      <span className="text-sm font-black tabular-nums">{h.date}</span>
                      <Stars n={h.stars} />
                      <span className="ml-auto min-w-0 truncate text-xs font-bold text-[var(--dim)]">
                        {h.cards.map((c) => `${c.name}${c.reversed ? "・逆" : ""}`).join("／")}
                      </span>
                    </button>
                    {historyOpen === h.date && (
                      <div className="mt-2.5">
                        <div className="grid grid-cols-3 gap-2.5">
                          {h.cards.map((c: HistoryCard) => (
                            <div key={c.id + c.position} className="flex flex-col items-center gap-1">
                              <div className="aspect-[7/12] w-full max-w-[92px]">
                                <TarotCardFace card={c} small />
                              </div>
                              <span className="text-center text-[11px] font-black leading-tight">
                                {c.position}・{c.name}{c.reversed ? "（逆位）" : ""}
                              </span>
                            </div>
                          ))}
                        </div>
                        <p className="mt-2 text-[13px] font-medium leading-[1.7]">{h.overall}</p>
                        <p className="mt-1 text-xs font-bold text-[var(--dim)]">
                          幸運色：{h.luckyColor}・幸運物：{h.luckyItem}・幸運數字：{h.luckyNumber}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          <p className="mt-4 text-center text-[11px] font-bold leading-[1.7] text-[var(--dim)]">
            塔羅占卜僅供娛樂參考，運勢是參考，日子是自己過的喔！
          </p>
          <button
            type="button"
            onClick={onClose}
            className="mt-2 w-full rounded-2xl bg-black/[0.06] py-3 text-sm font-black dark:bg-white/10"
          >
            關閉占卜室
          </button>
        </div>
      </div>
    </div>
  );
}
