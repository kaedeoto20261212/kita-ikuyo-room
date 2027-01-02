// 抽卡收藏 UI (2026-12-13; 十連抽 added 2026-12-17): diamond
// card draws (single 10 / ten 100) + the 卡片 collection
// tab that replaced 直播. 440 cards, 22 characters （孤獨搖滾 7 +
// MyGO!!!!! 5 + Ave Mujica 5 + Girls Band Cry 5, added
// 2026-12-17; the HOLOLIVE 35 characters added 2026-12-19 were
// removed the same day at the user's request; filter groups
// by work) × R2/SR3/SSR4/UR5/LR6 (the +1 per rarity is the
// 2027-01-02 新年參拜 card, previewed then shipped at the
// user's confirmation; the preview dialog is gone); rarity frames and glow
// escalate with rarity (R plain silver → LR animated
// prismatic + holo shine), matching the art escalation baked
// into each illustration. Cards are pure collection — no
// stats, no effects.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { FastForward, Gem, Lock, Sparkles, Star, X } from "lucide-react";
import type { api, ApiResponse } from "./api";
import { CARD_IMAGES } from "./cardImages";
import {
CardAudio, cardSoundEnabled, primeCardAudio,
} from "./cardAudio";

type Room = ApiResponse<typeof api, "getRoom">;
export type CardInfo = Room["cards"]["catalog"][number];
type Rarity = CardInfo["rarity"];

const RARITY_STYLE: Record<
  Rarity,
  { frame: string; pad: number; badge: string; glow: string; stars: number }
> = {
  R: {
    frame: "linear-gradient(160deg,#d7dde6,#9aa7b8)",
    pad: 3,
    badge: "bg-[#8b98a9] text-white",
    glow: "0 2px 8px rgba(90,105,125,.35)",
    stars: 1,
  },
  SR: {
    frame: "linear-gradient(160deg,#9fd0ff,#3a7bd5)",
    pad: 4,
    badge: "bg-[#3a7bd5] text-white",
    glow: "0 3px 12px rgba(58,123,213,.45)",
    stars: 2,
  },
  SSR: {
    frame: "linear-gradient(160deg,#e3c2ff,#8c5cff 60%,#5b3a8c)",
    pad: 4,
    badge: "bg-[#8c5cff] text-white",
    glow: "0 4px 16px rgba(140,92,255,.55)",
    stars: 3,
  },
  UR: {
    frame: "linear-gradient(160deg,#ffe9a8,#e8a33d 55%,#9a6a12)",
    pad: 5,
    badge: "bg-gradient-to-b from-[#f5c542] to-[#c77f14] text-white",
    glow: "0 5px 22px rgba(232,163,61,.65)",
    stars: 4,
  },
  LR: {
    frame: "",
    pad: 5,
    badge: "bg-gradient-to-r from-[#f2708f] via-[#e8a33d] to-[#8c5cff] text-white",
    glow: "0 6px 28px rgba(240,106,138,.7), 0 0 18px rgba(140,92,255,.55)",
    stars: 5,
  },
};

export function RarityStars({ rarity, size = 13 }: { rarity: Rarity; size?: number }) {
  const n = RARITY_STYLE[rarity].stars;
  return (
    <span className="inline-flex items-center gap-px" aria-label={`${rarity}，${n} 星`}>
      {Array.from({ length: n }, (_, i) => (
        <Star key={i} size={size} className="fill-[#ffd98a] text-[#e8a33d]" aria-hidden />
      ))}
    </span>
  );
}

// One framed card. Unowned cards render as a silhouette with the
// name dimmed, so the collection grid doubles as a checklist.
export function CardArt({
  card,
  ownedCount,
  compact = false,
}: {
  card: CardInfo;
  ownedCount: number;
  compact?: boolean;
}) {
  const style = RARITY_STYLE[card.rarity];
  const owned = ownedCount > 0;
  return (
    <div
      className={`relative aspect-[3/4] w-full overflow-hidden rounded-[14px] ${
        card.rarity === "LR" ? "card-frame-lr" : ""
      }`}
      style={{
        background: card.rarity === "LR" ? undefined : style.frame,
        padding: style.pad,
        boxShadow: style.glow,
      }}
    >
      <div className="relative h-full w-full overflow-hidden rounded-[10px] bg-[#241228]">
        <img
          src={CARD_IMAGES[card.id]}
          alt={owned ? `${card.character} ${card.rarity}卡「${card.name}」卡面` : `${card.character} ${card.rarity}卡「${card.name}」尚未收集剪影`}
          loading="lazy"
          decoding="async"
          className={`absolute inset-0 h-full w-full object-cover ${
            owned ? "" : "opacity-40 brightness-0"
          }`}
        />
        {owned && (card.rarity === "UR" || card.rarity === "LR") && (
          <span className="card-holo" aria-hidden />
        )}
        <span
          className={`absolute left-1.5 top-1.5 rounded-full px-2 py-0.5 font-black leading-none shadow ${style.badge} ${
            compact ? "text-[10px]" : "text-xs"
          }`}
        >
          {card.rarity}
        </span>
        {/* Duplicate count (×N) badge intentionally not shown on the
            card face (2026-12-13 user request); the count still
            appears in the card detail info. */}
        {!owned && (
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-white/85">
            <Lock size={compact ? 18 : 26} aria-hidden />
            <span className={`font-black ${compact ? "text-[10px]" : "text-xs"}`}>尚未收集</span>
          </span>
        )}
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/45 to-transparent px-2 pb-1.5 pt-5">
          <span
            className={`block truncate font-bold leading-tight text-white/85 ${
              compact ? "text-[9px]" : "text-[11px]"
            }`}
          >
            {card.character}
          </span>
          <span
            className={`block truncate font-black leading-tight ${
              owned ? "text-white" : "text-white/60"
            } ${compact ? "text-[11px]" : "text-sm"}`}
          >
            {card.name}
          </span>
        </span>
      </div>
    </div>
  );
}

function CardBack() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-[14px] bg-gradient-to-b from-[#2e5f8c] via-[#1d3a5f] to-[#241228] shadow-[0_6px_24px_rgba(46,125,217,.5)] ring-2 ring-[#8ec9ff]/60">
      <Gem size={54} className="text-[#bfe6ff]" aria-hidden />
      <span className="flex items-center gap-1 text-sm font-black tracking-[0.3em] text-[#bfe6ff]">
        <Sparkles size={14} aria-hidden /> 少女樂團 <Sparkles size={14} aria-hidden />
      </span>
      <span className="text-[11px] font-bold text-white/60">卡片收藏</span>
    </div>
  );
}

// ---- 抽卡演出 (2026-12-13, user request): ~3s gacha sequence in
// the style of mobile-game summon animations. A ring of card backs
// spins around a glowing orb, then converges into a rarity cue —
// SSR: gold rays + one random character's surprised avatar pop;
// UR/LR: light pillar (gold / rainbow), several surprised avatars,
// confetti (LR adds a shake + rainbow rays) — then the drawn card
// shoots out and flips over. Skippable at any point; reduced-motion
// users go straight to the reveal. Pure CSS transforms/opacity so
// it stays smooth on phones.
type DrawPhase = "idle" | "orbit" | "cue" | "reveal";
type DrawTier = "normal" | "rare" | "ultra" | "legend";
type CardCharacterInfo = Room["cards"]["characters"][number];

function tierOf(rarity: Rarity | undefined): DrawTier {
  if (rarity === "LR") return "legend";
  if (rarity === "UR") return "ultra";
  if (rarity === "SSR") return "rare";
  return "normal";
}

const CUE_MS: Record<DrawTier, number> = {
  normal: 450,
  rare: 900,
  ultra: 1050,
  legend: 1200,
};
const AVATAR_COUNT: Record<DrawTier, number> = {
  normal: 0,
  rare: 1,
  ultra: 3,
  legend: 5,
};
const CUE_TEXT: Record<DrawTier, string> = {
  normal: "卡片要出來了…！",
  rare: "金光閃爍…稀有卡出現！？",
  ultra: "光柱沖天！超稀有卡要來了！！",
  legend: "彩虹光柱！！傳說級卡片降臨！！！",
};
// Avatar pop spots around the stage (percent offsets), in pop order.
const AVATAR_SPOTS = [
  { left: "-4%", top: "6%" },
  { right: "-4%", top: "6%" },
  { left: "-4%", bottom: "10%" },
  { right: "-4%", bottom: "10%" },
  { left: "50%", top: "-7%", marginLeft: -30 },
] as const;
const CONFETTI_COLORS = ["#f2708f", "#ffd98a", "#8ec9ff", "#9be3b8", "#c9a8ff", "#ffb3d9"];

function MiniCardBack({ index }: { index: number }) {
  return (
    <div
      className="draw-card-pop flex h-[62px] w-[46px] flex-col items-center justify-center gap-0.5 rounded-[8px] bg-gradient-to-b from-[#2e5f8c] via-[#1d3a5f] to-[#241228] shadow-[0_4px_14px_rgba(46,125,217,.55)] ring-1 ring-[#8ec9ff]/70"
      style={{ animationDelay: `${index * 45}ms` }}
    >
      <Gem size={18} className="text-[#bfe6ff]" aria-hidden />
      <Sparkles size={10} className="text-[#bfe6ff]/80" aria-hidden />
    </div>
  );
}

// Per-character face position in their R card art, as the CSS
// translate percentages that center the face in the avatar circle
// (image shown at 215% width; face height differs per character —
// Bocchi/Nijika/Futari sit low in their art, so a single shared
// offset cut their faces off, 2026-12-13 user report).
const AVATAR_FACE_OFFSET: Record<string, { x: number; y: number; w: number }> = {
  kita: { x: -50, y: -9, w: 215 },
  bocchi: { x: -47, y: -28, w: 215 },
  // Nijika's R art was redrawn 2026-12-13 (the old one had three
  // arms); the new face sits centered, so x moved -52 -> -50.
  nijika: { x: -50, y: -23, w: 215 },
  ryo: { x: -52, y: -16, w: 215 },
  seika: { x: -50, y: -9, w: 215 },
  // Kikuri's R art is a closer crop, so zoom out to fit her face.
  kikuri: { x: -57, y: -4, w: 170 },
  futari: { x: -50, y: -26, w: 215 },
  tomori: { x: -30, y: 0, w: 155 },
  anon: { x: -52, y: -5, w: 179 },
  // MyGO!!!!! R art redrawn 2026-12-17 per the official-site
  // references the user supplied; face offsets re-simulated.
  rana: { x: -36, y: -7, w: 194 },
  soyo: { x: -42, y: -5, w: 194 },
  taki: { x: -58, y: -1, w: 155 },
  // Ave Mujica R art redrawn 2026-12-17 per the character
  // references the user supplied; face offsets re-simulated
  // (Nyamu's new R art is a closer crop, so zoom out).
  sakiko: { x: -40, y: -16, w: 215 },
  uika: { x: -43, y: -15, w: 215 },
  mutsumi: { x: -43, y: -11, w: 215 },
  umiri: { x: -43, y: -10, w: 215 },
  nyamu: { x: -42, y: -17, w: 170 },
  nina: { x: -42, y: -12, w: 215 },
  // Momoka's R art is a full-body composition, face small and
  // high, so zoom in further (300%).
  momoka: { x: -45, y: -14, w: 300 },
  subaru: { x: -47, y: -12, w: 215 },
  tomo: { x: -50, y: -13, w: 215 },
  rupa: { x: -45, y: -8, w: 215 },
};

// Surprised-character avatar: face crop of that character's R card
// art in a colored ring, with a 「！」bubble and name tag.
function SurpriseAvatar({
  character,
  index,
  marks,
  settled = false,
}: {
  character: CardCharacterInfo;
  index: number;
  marks: string;
  settled?: boolean;
}) {
  const spot = AVATAR_SPOTS[index % AVATAR_SPOTS.length]!;
  return (
    <div
      className={`absolute z-20 flex w-[60px] flex-col items-center ${
        settled ? "draw-avatar-float" : "draw-avatar-pop"
      }`}
      style={{ ...spot, animationDelay: settled ? `${index * 220}ms` : `${index * 130}ms` }}
      aria-hidden
    >
      <div
        className="relative h-[54px] w-[54px] overflow-hidden rounded-full bg-[#241228] shadow-[0_6px_18px_rgba(0,0,0,.5)]"
        style={{ boxShadow: `0 0 0 3px ${character.color}, 0 6px 18px rgba(0,0,0,.5)` }}
      >
        <img
          src={CARD_IMAGES[`${character.id}_r_1`]}
          alt=""
          decoding="async"
          className="absolute left-1/2 top-0 max-w-none"
          style={{
            width: `${(AVATAR_FACE_OFFSET[character.id] ?? { x: -50, y: -13, w: 215 }).w}%`,
            transform: `translate(${(AVATAR_FACE_OFFSET[character.id] ?? { x: -50, y: -13, w: 215 }).x}%, ${(AVATAR_FACE_OFFSET[character.id] ?? { x: -50, y: -13, w: 215 }).y}%)`,
          }}
        />
      </div>
      <span className="draw-avatar-marks absolute -right-1 -top-2 rotate-12 rounded-full bg-[#ffd98a] px-1.5 py-0.5 text-[13px] font-black leading-none text-[#7a4a00] shadow">
        {marks}
      </span>
      <span
        className="mt-1 rounded-full px-2 py-0.5 text-[10px] font-black leading-none text-white shadow"
        style={{ background: character.color }}
      >
        {character.short}
      </span>
    </div>
  );
}

function Confetti({ count, seed }: { count: number; seed: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        // Deterministic pseudo-random spread per draw.
        const r = (n: number) => {
          const x = Math.sin(seed * 127.1 + i * 311.7 + n * 74.7) * 43758.5453;
          return x - Math.floor(x);
        };
        return {
          left: `${r(1) * 100}%`,
          delay: `${r(2) * 0.55}s`,
          duration: `${1.5 + r(3) * 0.9}s`,
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length]!,
          size: 6 + Math.floor(r(4) * 6),
          round: r(5) > 0.6,
          drift: `${(r(6) - 0.5) * 90}px`,
          spin: `${360 + Math.floor(r(7) * 540)}deg`,
        };
      }),
    [count, seed],
  );
  return (
    <div className="pointer-events-none absolute -inset-x-10 -top-8 bottom-0 z-30 overflow-hidden" aria-hidden>
      {pieces.map((piece, i) => (
        <span
          key={i}
          className="draw-confetti-piece"
          style={
            {
              left: piece.left,
              width: piece.size,
              height: piece.round ? piece.size : piece.size * 0.45,
              background: piece.color,
              borderRadius: piece.round ? "50%" : 2,
              animationDelay: piece.delay,
              animationDuration: piece.duration,
              "--drift": piece.drift,
              "--spin": piece.spin,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

// Orbit + rarity-cue stage shown while the ~3s sequence plays.
function DrawStage({
  phase,
  tier,
  cast,
  seed,
}: {
  phase: "orbit" | "cue";
  tier: DrawTier;
  cast: CardCharacterInfo[];
  seed: number;
}) {
  const cue = phase === "cue";
  const orbColor =
    tier === "legend"
      ? "radial-gradient(circle,#fff 0%,#ffd6ec 35%,#c9a8ff 65%,rgba(140,92,255,0) 78%)"
      : tier === "ultra"
        ? "radial-gradient(circle,#fff 0%,#ffe9a8 40%,#e8a33d 68%,rgba(232,163,61,0) 80%)"
        : tier === "rare"
          ? "radial-gradient(circle,#fff 0%,#ffe9a8 45%,rgba(232,163,61,0) 75%)"
          : "radial-gradient(circle,#fff 0%,#bfe6ff 45%,rgba(56,182,217,0) 75%)";
  return (
    <div
      className={`relative aspect-[3/4] ${cue && tier === "legend" ? "draw-shake" : ""}`}
      aria-hidden
    >
      {/* Rotating rays behind the stage (SSR gold, UR/LR richer) */}
      {cue && tier !== "normal" && (
        <span
          className={`draw-rays pointer-events-none absolute -inset-16 rounded-full ${
            tier === "legend" ? "draw-rays-rainbow" : "draw-rays-gold"
          }`}
        />
      )}
      {/* Light pillar for UR/LR */}
      {cue && (tier === "ultra" || tier === "legend") && (
        <span
          className={`draw-pillar pointer-events-none absolute left-1/2 top-1/2 z-10 h-[135%] w-[104px] ${
            tier === "legend" ? "draw-pillar-rainbow" : "draw-pillar-gold"
          }`}
        />
      )}
      {/* Ring of spinning card backs (outer spins continuously so a
          slow server response never freezes it; inner converges) */}
      <div className="draw-ring-spin absolute inset-0">
        <div className={`absolute inset-0 ${cue ? "draw-converge" : "draw-ring-enter"}`}>
          {Array.from({ length: 8 }, (_, i) => (
            <div
              key={i}
              className="absolute left-1/2 top-1/2"
              style={{
                transform: `translate(-50%,-50%) rotate(${i * 45}deg) translateY(-104px)`,
              }}
            >
              <MiniCardBack index={i} />
            </div>
          ))}
        </div>
      </div>
      {/* Center orb */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <div
          className={`draw-orb flex h-[104px] w-[104px] items-center justify-center rounded-full ${
            cue ? "draw-orb-flare" : ""
          }`}
          style={{ background: orbColor }}
        >
          <Gem
            size={44}
            className={cue && tier !== "normal" ? "text-[#7a4a00]" : "text-[#1d5f8c]"}
            aria-hidden
          />
        </div>
      </div>
      {/* Cue flash */}
      {cue && (
        <span
          className={`draw-flash pointer-events-none absolute -inset-6 z-20 rounded-full ${
            tier === "legend"
              ? "bg-[radial-gradient(circle,rgba(255,255,255,.95),rgba(255,180,220,.5)_55%,transparent_75%)]"
              : tier === "normal"
                ? "bg-[radial-gradient(circle,rgba(191,230,255,.8),transparent_70%)]"
                : "bg-[radial-gradient(circle,rgba(255,240,200,.95),rgba(255,217,138,.45)_55%,transparent_75%)]"
          }`}
        />
      )}
      {/* Surprised character avatars */}
      {cue &&
        cast.map((character, i) => (
          <SurpriseAvatar
            key={character.id}
            character={character}
            index={i}
            marks={tier === "legend" ? "！！" : "！"}
          />
        ))}
      {cue && (tier === "ultra" || tier === "legend") && (
        <Confetti count={tier === "legend" ? 46 : 30} seed={seed} />
      )}
    </div>
  );
}

// 十連抽 reveal (2026-12-17, {name}）: only the NEW cards pop out
// (staggered, NEW! badge); duplicates never show their card face,
// just how many fragments they converted into — a total plus a
// per-rarity breakdown. No new cards at all shows the fragment
// total big instead of a grid.
function TenDrawReveal({
  data,
  results,
}: {
  data: Room;
  results: Room["cardResults"];
}) {
  const { cards } = data;
  const newOnes = results.filter((r) => r.isNew);
  const dups = results.filter((r) => !r.isNew);
  const fragmentsTotal = dups.reduce((sum, r) => sum + r.fragmentsGain, 0);
  const dupByRarity = (["LR", "UR", "SSR", "SR", "R"] as const)
    .map((rarity) => {
      const mine = dups.filter((r) => r.rarity === rarity);
      return {
        rarity,
        count: mine.length,
        fragments: mine.reduce((sum, r) => sum + r.fragmentsGain, 0),
      };
    })
    .filter((g) => g.count > 0);
  const cols =
    newOnes.length >= 7
      ? "grid-cols-5"
      : newOnes.length >= 5
        ? "grid-cols-4"
        : newOnes.length >= 3
          ? "grid-cols-3"
          : "grid-cols-2";
  return (
    <div className="relative">
      {newOnes.length > 0 ? (
        <div
          className={`mx-auto grid ${cols} gap-2 ${
            newOnes.length === 1 ? "max-w-[170px] grid-cols-1" : ""
          } ${newOnes.length === 2 ? "max-w-[300px]" : ""}`}
        >
          {newOnes.map((r, i) => {
            const card = cards.catalog.find((c) => c.id === r.cardId);
            if (!card) return null;
            return (
              <div
                key={`${r.cardId}-${i}`}
                className="draw-card-pop relative"
                style={{ animationDelay: `${i * 120}ms` }}
              >
                <CardArt card={card} ownedCount={r.ownedCount} compact />
                <span className="absolute -right-1.5 -top-1.5 z-20 rotate-12 rounded-full bg-[#e5484d] px-2 py-0.5 text-[11px] font-black shadow-lg">
                  NEW!
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="draw-card-pop mx-auto flex aspect-[3/4] w-[min(56vw,218px)] flex-col items-center justify-center gap-2 rounded-[14px] bg-gradient-to-b from-[#2e5f8c] via-[#1d3a5f] to-[#241228] shadow-[0_6px_24px_rgba(46,125,217,.5)] ring-2 ring-[#8ec9ff]/60">
          <Gem size={54} className="text-[#bfe6ff]" aria-hidden />
          <p className="text-3xl font-black tabular-nums text-[#ffd98a]">
            +{fragmentsTotal.toLocaleString("zh-TW")}
          </p>
          <p className="text-sm font-black tracking-[0.3em] text-[#bfe6ff]">
            保底碎片
          </p>
        </div>
      )}
      {dups.length > 0 && newOnes.length > 0 && (
        <div className="card-result-in mt-3 rounded-2xl bg-white/[0.07] px-3 py-2.5 text-center">
          <p className="text-sm font-black">
            重複卡 ×{dups.length}
            <span className="ml-2 text-[#ffd98a]">
              保底碎片 +{fragmentsTotal.toLocaleString("zh-TW")}
            </span>
          </p>
          <p className="mt-1 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[11px] font-bold tabular-nums text-white/65">
            {dupByRarity.map((g) => (
              <span key={g.rarity}>
                {g.rarity} ×{g.count}（+{g.fragments}）
              </span>
            ))}
          </p>
        </div>
      )}
    </div>
  );
}

// 抽卡 dialog: balance, pity-fragment progress, rates, ~3s draw
// animation (orbit → rarity cue → shoot-out flip reveal), skippable.
// 十連抽 (2026-12-17) shares the orbit/cue (tier = best rarity of
// the ten) and reveals via TenDrawReveal: new cards pop out,
// duplicates show fragments only. Synthesized BGM + rarity SFX
// (cardAudio.ts, 2026-12-13 user request) loop while the dialog
// is open; header toggle persists.
export function DrawCardDialog({
  data,
  results,
  drawing,
  onDraw,
  onClose,
  onOpenCollection,
}: {
  data: Room;
  results: Room["cardResults"];
  drawing: boolean;
  onDraw: (count: 1 | 10) => void;
  onClose: () => void;
  onOpenCollection: () => void;
}) {
  const { cards } = data;
  const affordOne = data.diamonds >= cards.drawCost;
  const affordTen = data.diamonds >= cards.drawTenCost;
  const isTen = results.length === 10;
  const rarityRank = { R: 0, SR: 1, SSR: 2, UR: 3, LR: 4 } as const;
  const result =
    results.length > 0
      ? results.reduce((a, b) =>
          rarityRank[b.rarity] > rarityRank[a.rarity] ? b : a,
        )
      : null;
  const newCount = results.filter((r) => r.isNew).length;
  const fragmentsTotal = results.reduce((sum, r) => sum + r.fragmentsGain, 0);
  const pityTriggered = results.some((r) => r.pityTriggered);
  const resultCard = result
    ? cards.catalog.find((c) => c.id === result.cardId)
    : undefined;
  const tier = tierOf(result?.rarity);
  const burstColor =
    result?.rarity === "LR"
      ? "radial-gradient(circle, rgba(255,180,220,.85), rgba(140,92,255,.35) 55%, transparent 72%)"
      : result?.rarity === "UR"
        ? "radial-gradient(circle, rgba(255,217,138,.9), rgba(232,163,61,.35) 55%, transparent 72%)"
        : result?.rarity === "SSR"
          ? "radial-gradient(circle, rgba(255,233,168,.85), rgba(232,163,61,.3) 55%, transparent 72%)"
          : "radial-gradient(circle, rgba(191,230,255,.65), transparent 70%)";

  const [phase, setPhase] = useState<DrawPhase>("idle");
  const [cast, setCast] = useState<CardCharacterInfo[]>([]);
  const [pendingCount, setPendingCount] = useState<1 | 10>(1);
  const startedAtRef = useRef(0);
  const seenDrawCountRef = useRef(cards.drawCount);
  const skipRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const animating = phase === "orbit" || phase === "cue";

  // BGM session for the open dialog, governed by the room's
  // master 語音 switch (2026-12-13: all small sound buttons
  // removed); closing the dialog fades it out (effect cleanup).
  const [soundOn] = useState(cardSoundEnabled);
  const audioRef = useRef<CardAudio | null>(null);
  // Draw count whose reveal fanfare already played, so a result
  // that was already showing (or a mid-reveal toggle) never replays.
  const fanfareForRef = useRef(cards.drawCount);
  useEffect(() => {
    if (!soundOn) return;
    const audio = new CardAudio();
    audioRef.current = audio;
    audio.start();
    return () => {
      audio.stop();
      if (audioRef.current === audio) audioRef.current = null;
    };
  }, [soundOn]);
  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };
  useEffect(() => clearTimers, []);

  const later = (ms: number, fn: () => void) => {
    timersRef.current.push(window.setTimeout(fn, ms));
  };

  // Result arrived while orbiting: hold the ring for a minimum spin
  // (~1.15s from the tap) so the whole sequence lands near 3s, then
  // play the rarity cue, then reveal.
  useEffect(() => {
    if (phase !== "orbit" || !result || cards.drawCount === seenDrawCountRef.current) {
      return;
    }
    seenDrawCountRef.current = cards.drawCount;
    if (skipRef.current) {
      setPhase("reveal");
      return;
    }
    const wait = Math.max(0, 1150 - (Date.now() - startedAtRef.current));
    later(wait, () => {
      const shuffled = [...cards.characters].sort(() => Math.random() - 0.5);
      setCast(shuffled.slice(0, AVATAR_COUNT[tier]));
      setPhase("cue");
      audioRef.current?.cue(tier);
      later(CUE_MS[tier], () => setPhase("reveal"));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, result, cards.drawCount]);

  // Draw request failed (e.g. diamonds raced): leave the orbit and
  // fall back to whatever was showing before.
  useEffect(() => {
    if (phase !== "orbit" || drawing) return;
    const t = window.setTimeout(() => {
      if (cards.drawCount === seenDrawCountRef.current) {
        setPhase(result ? "reveal" : "idle");
        audioRef.current?.drawFailed();
        audioRef.current?.setIntensity(0);
      }
    }, 900);
    return () => window.clearTimeout(t);
  }, [phase, drawing, cards.drawCount, result]);

  // Reveal fanfare, once per draw: on the flip reveal (normal or
  // skipped), or straight away for reduced-motion draws that never
  // leave the idle phase.
  useEffect(() => {
    if (!result || cards.drawCount === fanfareForRef.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (phase === "reveal" || (phase === "idle" && reduced)) {
      fanfareForRef.current = cards.drawCount;
      audioRef.current?.reveal(tier, newCount > 0);
      audioRef.current?.setIntensity(0);
    }
  }, [phase, result, cards.drawCount, tier, newCount]);

  const handleDraw = (count: 1 | 10) => {
    if (animating || drawing) return;
    if (count === 1 ? !affordOne : !affordTen) return;
    skipRef.current = false;
    setCast([]);
    setPendingCount(count);
    primeCardAudio();
    audioRef.current?.drawStart();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onDraw(count);
      return;
    }
    audioRef.current?.setIntensity(1);
    startedAtRef.current = Date.now();
    setPhase("orbit");
    onDraw(count);
  };

  const skip = () => {
    if (!animating) return;
    skipRef.current = true;
    clearTimers();
    audioRef.current?.skip();
    if (result && cards.drawCount !== seenDrawCountRef.current) {
      seenDrawCountRef.current = cards.drawCount;
      setPhase("reveal");
    } else if (phase === "cue") {
      setPhase("reveal");
    }
    // Still waiting on the server: skipRef makes the reveal instant
    // the moment the result lands.
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-3 pb-safe-offset-4 sm:items-center">
      <button
        type="button"
        aria-label="關閉抽卡"
        onClick={onClose}
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-label="抽卡"
        className="bubble-in relative max-h-[94dvh] w-full max-w-md overflow-x-hidden overflow-y-auto rounded-[28px] bg-gradient-to-b from-[#1d2a4a] via-[#241228] to-[#170d20] p-4 text-white shadow-2xl"
      >
        <div className="flex items-center gap-2">
          <h2 className="flex items-center gap-1.5 text-lg font-black">
            <Gem size={20} className="text-[#8ec9ff]" aria-hidden /> 抽卡
          </h2>
          <span className="ml-auto flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-sm font-black tabular-nums">
            <Gem size={15} className="text-[#8ec9ff]" aria-hidden /> {data.diamonds} 鑽石
          </span>
          <button
            type="button"
            aria-label="關閉"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10"
          >
            <X size={16} aria-hidden />
          </button>
        </div>

        {/* Pity fragments */}
        <div className="mt-3 rounded-2xl bg-white/[0.07] px-3 py-2.5">
          <p className="flex flex-wrap items-center justify-between gap-1 text-xs font-black">
            <span>保底碎片 {cards.fragments.toLocaleString("zh-TW")} / {cards.pityThreshold.toLocaleString("zh-TW")}</span>
            <span className={cards.pityReady ? "text-[#ffd98a]" : "text-white/60"}>
              {cards.pityReady ? "下次抽卡必出 UR 或 LR！" : "集滿下次必出 UR/LR"}
            </span>
          </p>
          <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-black/45">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#8ec9ff] via-[#c9a8ff] to-[#ffd98a] transition-all"
              style={{ width: `${Math.min(100, (cards.fragments / cards.pityThreshold) * 100)}%` }}
            />
          </div>
          <p className="mt-1.5 flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] font-bold tabular-nums text-white/65">
            {cards.rarities.map((r) => (
              <span key={r.id}>
                {r.id} {r.rate}%（重複 +{r.fragments} 碎片）
              </span>
            ))}
          </p>
          <p className="mt-1 text-[11px] font-bold leading-relaxed text-white/55">
            同一張卡持有滿 100 張後，重複碎片以 200% 結算；滿 200 張 300%，每多 100 張再 +100%。
          </p>
        </div>

        {/* Reveal stage */}
        <div
          className={`relative mx-auto mt-4 ${
            !animating && isTen ? "w-full" : "w-[min(56vw,218px)]"
          }`}
        >
          {animating ? (
            <button
              type="button"
              onClick={skip}
              aria-label="跳過抽卡動畫，直接看結果"
              className="block w-full cursor-pointer"
            >
              <DrawStage
                phase={phase}
                tier={tier}
                cast={cast}
                seed={cards.drawCount}
              />
            </button>
          ) : isTen ? (
            <>
              {(tier === "ultra" || tier === "legend") && (
                <Confetti count={tier === "legend" ? 46 : 30} seed={cards.drawCount + 500} />
              )}
              <TenDrawReveal data={data} results={results} />
            </>
          ) : result && resultCard ? (
            <>
              <span
                aria-hidden
                className="card-burst pointer-events-none absolute -inset-10 rounded-full"
                style={{ background: burstColor }}
              />
              {(tier === "rare" || tier === "ultra" || tier === "legend") && (
                <span
                  aria-hidden
                  className={`draw-rays pointer-events-none absolute -inset-16 rounded-full ${
                    tier === "legend" ? "draw-rays-rainbow" : "draw-rays-gold"
                  }`}
                />
              )}
              <div className="draw-shoot relative">
                <div className="card-flip-scene relative aspect-[3/4]">
                  <div key={`${cards.drawCount}-${result.cardId}`} className="card-flip h-full w-full">
                    <div className="card-face">
                      <CardBack />
                    </div>
                    <div className="card-face card-face-front">
                      <CardArt card={resultCard} ownedCount={result.ownedCount} />
                    </div>
                  </div>
                  {result.isNew && (
                    <span className="card-result-in absolute -right-2 -top-2 z-20 rotate-12 rounded-full bg-[#e5484d] px-3 py-1 text-sm font-black shadow-lg">
                      NEW!
                    </span>
                  )}
                </div>
              </div>
              {/* Surprised avatars linger around the revealed card */}
              {cast.map((character, i) => (
                <SurpriseAvatar
                  key={character.id}
                  character={character}
                  index={i}
                  marks={tier === "legend" ? "！！" : "！"}
                  settled
                />
              ))}
              {(tier === "ultra" || tier === "legend") && (
                <Confetti count={tier === "legend" ? 46 : 30} seed={cards.drawCount + 500} />
              )}
            </>
          ) : (
            <div className="relative aspect-[3/4]">
              <CardBack />
            </div>
          )}
        </div>

        <div className="mt-3 flex min-h-[62px] flex-col items-center justify-center text-center" aria-live="polite">
          {animating ? (
            <p
              key={phase}
              className={`text-base font-black ${
                phase === "cue" && tier !== "normal" ? "text-[#ffd98a]" : "text-white/85"
              }`}
            >
              {phase === "orbit"
                ? pendingCount === 10
                  ? "十張卡旋轉中…命運即將揭曉！"
                  : "卡片旋轉中…命運即將揭曉！"
                : CUE_TEXT[tier]}
            </p>
          ) : isTen && result ? (
            <div key={`text-${cards.drawCount}`} className="card-result-in">
              <p className="flex items-center justify-center gap-2 text-base font-black">
                十連抽
                {newCount > 0 ? `・新卡 ${newCount} 張入手！` : "・這次都是重複卡"}
                <RarityStars rarity={result.rarity} />
              </p>
              <p className="mt-1 text-sm font-bold leading-relaxed text-white/85">
                {pityTriggered && "保底觸發！"}
                {newCount > 0
                  ? `最稀有 ${result.rarity}「${result.name}」，收藏進度 ${cards.collectedCount}/${cards.total}！`
                  : `保底碎片 +${fragmentsTotal.toLocaleString("zh-TW")}（共 ${cards.fragments.toLocaleString("zh-TW")} 個）`}
              </p>
            </div>
          ) : result && resultCard ? (
            <div key={`text-${cards.drawCount}`} className="card-result-in">
              <p className="flex items-center justify-center gap-2 text-base font-black">
                {result.rarity}「{result.name}」
                <RarityStars rarity={result.rarity} />
              </p>
              <p className="mt-1 text-sm font-bold leading-relaxed text-white/85">
                {result.pityTriggered && "保底觸發！"}
                {result.isNew
                  ? `${result.character}的新卡入手，收藏進度 ${cards.collectedCount}/${cards.total}！`
                  : `重複卡，獲得保底碎片 +${result.fragmentsGain}${result.fragmentsMultiplier > 1 ? `（基礎 ${result.fragmentsBase} × ${result.fragmentsMultiplier * 100}%）` : ""}（持有 ×${result.ownedCount}，碎片共 ${result.fragmentsAfter.toLocaleString("zh-TW")} 個）`}
              </p>
            </div>
          ) : (
            <p className="text-sm font-bold leading-relaxed text-white/75">
              {cards.characters.length} 位角色共 {cards.total} 張卡，越稀有卡面越華麗。
              <br />
              卡片純收藏、沒有能力效果，集齊全套吧！
            </p>
          )}
        </div>

        {animating ? (
          <button
            type="button"
            onClick={skip}
            aria-label="跳過抽卡動畫"
            className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-2xl bg-white/15 py-3.5 text-base font-black shadow-lg transition-transform active:scale-[0.98]"
          >
            <FastForward size={18} aria-hidden /> 跳過動畫
          </button>
        ) : (
          <>
            <button
              type="button"
              disabled={drawing || !affordOne}
              aria-label={
                affordOne
                  ? `抽卡一次，花費 ${cards.drawCost} 顆鑽石`
                  : `鑽石不足，抽卡需要 ${cards.drawCost} 顆，目前 ${data.diamonds} 顆`
              }
              onClick={() => handleDraw(1)}
              className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-b from-[#38b6d9] to-[#2e7dd9] py-3.5 text-base font-black shadow-lg transition-transform active:scale-[0.98] disabled:opacity-45"
            >
              <Gem size={18} aria-hidden />
              {drawing
                ? "抽卡中…"
                : affordOne
                  ? `${result ? "再抽一次" : "抽卡一次"}（${cards.drawCost} 鑽石）`
                  : `鑽石不足（${data.diamonds}/${cards.drawCost}）`}
            </button>
            <button
              type="button"
              disabled={drawing || !affordTen}
              aria-label={
                affordTen
                  ? `抽卡十次，花費 ${cards.drawTenCost} 顆鑽石，一次抽十張`
                  : `鑽石不足，抽卡十次需要 ${cards.drawTenCost} 顆，目前 ${data.diamonds} 顆`
              }
              onClick={() => handleDraw(10)}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-b from-[#8c5cff] via-[#6d4bd8] to-[#4c2a9e] py-3.5 text-base font-black shadow-[0_8px_24px_rgba(109,75,216,0.45)] ring-1 ring-[#c9a8ff]/50 transition-transform active:scale-[0.98] disabled:opacity-45"
            >
              <Sparkles size={18} aria-hidden />
              {drawing
                ? "抽卡中…"
                : affordTen
                  ? `${result ? "再抽十次" : "抽卡十次"}（${cards.drawTenCost} 鑽石）`
                  : `鑽石不足（${data.diamonds}/${cards.drawTenCost}）`}
            </button>
          </>
        )}
        {!affordOne && !animating && (
          <p className="mt-2 text-center text-xs font-bold text-[#ffd98a]">
            樂團對戰獲勝可以隨機獲得 1~5 顆鑽石喔！
          </p>
        )}
        <button
          type="button"
          disabled={animating}
          onClick={onOpenCollection}
          className="mt-2 w-full rounded-2xl bg-white/10 py-3 text-sm font-black transition-transform active:scale-[0.98] disabled:opacity-45"
        >
          查看卡片收藏（{cards.collectedCount}/{cards.total}）
        </button>
      </div>
    </div>
  );
}

// 卡片 collection tab (replaced 直播）: filters + silhouette grid +
// tap-to-open large view.
export function CardCollection({
  data,
  onOpenDraw,
}: {
  data: Room;
  onOpenDraw: () => void;
}) {
  const { cards } = data;
  const [workFilter, setWorkFilter] = useState("all");
  const [rarityFilter, setRarityFilter] = useState("all");
  const [onlyOwned, setOnlyOwned] = useState(false);
  const [selected, setSelected] = useState<CardInfo | null>(null);

  const visible = cards.catalog.filter(
    (c) =>
      (workFilter === "all" || c.works.includes(workFilter)) &&
      (rarityFilter === "all" || c.rarity === rarityFilter) &&
      (!onlyOwned || (cards.owned[c.id] ?? 0) > 0),
  );
  const chip = (active: boolean) =>
    `rounded-full px-3 py-1.5 text-xs font-black transition-transform active:scale-95 ${
      active ? "bg-[var(--accent)] text-white" : "bg-black/[0.05] dark:bg-white/10"
    }`;

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm font-black">
          卡片收藏 {cards.collectedCount}/{cards.total}
          <span className="ml-1 tabular-nums text-[var(--dim)]">
            （{Math.round((cards.collectedCount / cards.total) * 100)}%）
          </span>
        </p>
        <span className="flex items-center gap-1 rounded-full bg-[#e3f2fb] px-2.5 py-1 text-xs font-black tabular-nums text-[#1d5f8c] dark:bg-[#1d3a52] dark:text-[#bfe6ff]">
          <Gem size={13} aria-hidden /> {data.diamonds} 鑽石
        </span>
        <span className="rounded-full bg-black/[0.05] px-2.5 py-1 text-xs font-black tabular-nums dark:bg-white/10">
          保底碎片 {cards.fragments.toLocaleString("zh-TW")}/{cards.pityThreshold.toLocaleString("zh-TW")}
          {cards.pityReady ? "・必出UR/LR！" : ""}
        </span>
        <span className="ml-auto flex items-center gap-1 rounded-full bg-gradient-to-b from-[#e5484d] to-[#b02a30] px-3.5 py-1.5 text-xs font-black text-white shadow">
          <Sparkles size={13} aria-hidden /> 新年參拜卡已加入卡池
        </span>
        <button
          type="button"
          onClick={onOpenDraw}
          aria-label={`抽卡，花費 ${cards.drawCost} 顆鑽石`}
          className="flex items-center gap-1 rounded-full bg-gradient-to-b from-[#38b6d9] to-[#2e7dd9] px-3.5 py-1.5 text-xs font-black text-white shadow transition-transform active:scale-95"
        >
          <Gem size={13} aria-hidden /> 抽卡（{cards.drawCost}鑽石）
        </button>
      </div>
      <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-black/10 dark:bg-white/15">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#38b6d9] via-[#8c5cff] to-[#e8a33d] transition-all"
          style={{ width: `${(cards.collectedCount / cards.total) * 100}%` }}
        />
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label="依作品篩選卡片">
        <button type="button" className={chip(workFilter === "all")} aria-label="全部作品" onClick={() => setWorkFilter("all")}>
          全部
        </button>
        {[...new Set([
          ...cards.characters.map((ch) => ch.work),
          ...cards.characters.flatMap((ch) => ch.works),
        ])].map((work) => {
          const mine = cards.catalog.filter((c) => c.works.includes(work));
          const got = mine.filter((c) => (cards.owned[c.id] ?? 0) > 0).length;
          return (
            <button
              key={work}
              type="button"
              className={chip(workFilter === work)}
              aria-label={`${work}的卡片，已收集 ${got}/${mine.length}`}
              onClick={() => setWorkFilter(work)}
            >
              {work} {got}/{mine.length}
            </button>
          );
        })}
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5" role="group" aria-label="依稀有度篩選卡片">
        <button type="button" className={chip(rarityFilter === "all")} aria-label="全部稀有度" onClick={() => setRarityFilter("all")}>
          全部稀有度
        </button>
        {cards.rarities.map((r) => (
          <button
            key={r.id}
            type="button"
            className={chip(rarityFilter === r.id)}
            aria-label={`${r.id} 稀有度，機率 ${r.rate}%`}
            onClick={() => setRarityFilter(r.id)}
          >
            {r.id}
          </button>
        ))}
        <button
          type="button"
          className={chip(onlyOwned)}
          aria-pressed={onlyOwned}
          aria-label="只看已收集的卡片"
          onClick={() => setOnlyOwned((v) => !v)}
        >
          只看已收集
        </button>
      </div>

      {visible.length === 0 ? (
        <p className="mt-4 text-center text-sm font-bold text-[var(--dim)]">
          {cards.collectedCount === 0
            ? "還沒有收集到卡片。對戰獲勝賺鑽石，10 顆就能抽一次喔！"
            : "這個篩選下沒有卡片，換個條件看看。"}
        </p>
      ) : (
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {visible.map((card) => {
            const n = cards.owned[card.id] ?? 0;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setSelected(card)}
                aria-label={`${card.character} ${card.rarity}卡「${card.name}」${n > 0 ? `，持有 ${n} 張，點開看大圖` : "，尚未收集，點開看詳情"}`}
                className="text-left transition-transform active:scale-[0.97]"
              >
                <CardArt card={card} ownedCount={n} compact />
              </button>
            );
          })}
        </div>
      )}

      {selected && (
        <CardDetail
          data={data}
          card={selected}
          onClose={() => setSelected(null)}
          onOpenDraw={() => {
            setSelected(null);
            onOpenDraw();
          }}
        />
      )}
    </div>
  );
}

function CardDetail({
  data,
  card,
  onClose,
  onOpenDraw,
}: {
  data: Room;
  card: CardInfo;
  onClose: () => void;
  onOpenDraw: () => void;
}) {
  const n = data.cards.owned[card.id] ?? 0;
  const rarity = data.cards.rarities.find((r) => r.id === card.rarity);
  // Next duplicate of this card pays base x (100% + 100% per full
  // 100 copies already held) — mirrors server duplicateFragmentMultiplier.
  const fragMultiplier = 1 + Math.floor(n / 100);
  const fragNext = (rarity?.fragments ?? 0) * fragMultiplier;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-3 pb-safe-offset-4 sm:items-center">
      <button
        type="button"
        aria-label="關閉卡片詳情"
        onClick={onClose}
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-label={`${card.character} ${card.rarity}卡「${card.name}」`}
        className="bubble-in relative max-h-[94dvh] w-full max-w-md overflow-y-auto rounded-[28px] bg-[var(--surface)] p-4 shadow-2xl"
      >
        <div className="mx-auto w-[min(68vw,270px)]">
          <CardArt card={card} ownedCount={n} />
        </div>
        <p className="mt-3 flex items-center justify-center gap-2 text-center text-lg font-black">
          {card.rarity}「{card.name}」
          <RarityStars rarity={card.rarity} size={15} />
        </p>
        <p className="mt-1 text-center text-sm font-bold leading-relaxed text-[var(--dim)]">
          {n > 0 ? card.flavor : "尚未收集這張卡，抽卡時有機會遇見它。"}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-center text-sm">
          {(
            [
              ["角色", card.character],
              ["作品", card.work],
              ["稀有度", `${card.rarity}（機率 ${rarity?.rate ?? "?"}%）`],
              ["持有數量", n > 0 ? `×${n}` : "尚未收集"],
              [
                "重複碎片",
                rarity
                  ? fragMultiplier > 1
                    ? `+${fragNext} 個（${rarity.fragments}×${fragMultiplier * 100}%）`
                    : `+${rarity.fragments} 個`
                  : "?",
              ],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="rounded-2xl bg-black/[0.04] px-2 py-2 dark:bg-white/[0.07]">
              <p className="text-[11px] font-black text-[var(--dim)]">{label}</p>
              <p className="mt-0.5 font-black tabular-nums">{value}</p>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={onOpenDraw}
          aria-label={`去抽卡，花費 ${data.cards.drawCost} 顆鑽石`}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-b from-[#38b6d9] to-[#2e7dd9] py-3 text-sm font-black text-white shadow transition-transform active:scale-[0.98]"
        >
          <Gem size={16} aria-hidden /> 去抽卡（{data.cards.drawCost} 鑽石）
        </button>
        <button
          type="button"
          onClick={onClose}
          className="mt-2 w-full rounded-2xl bg-black/[0.06] py-3 text-sm font-black dark:bg-white/10"
        >
          關閉
        </button>
      </div>
    </div>
  );
}
