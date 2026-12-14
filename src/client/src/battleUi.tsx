// Concert battle cutscene (expanded 2026-12-13 at the user's
// request): VS intro against one of 50 rival bands (each with its
// own emblem, colours and motto), then five position duels —
// 主唱/吉他手/貝斯手/鼓手/支持者 — where our member faces the
// rival's pale grey-white silhouette counterpart wearing the band emblem,
// then the original three-song crowd-heat decider, then the result
// with the full assessment breakdown. Duel scores and the verdict
// are deterministic server-side assessment (see actions.ts); the
// heat tug-of-war swings with each duel but always settles exactly
// on the real power share. 7s total (2026-12-14, user request:
// VS 0.75s + five duels 1.05s each + decider 1s), skippable;
// reduced motion
// jumps straight to the result.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
Coins, Crown, Gem, Sparkles, Swords, Trophy,
} from "lucide-react";
import type { ApiResponse } from "./api";
import type { api } from "./api";
import { BattleAudio, battleSoundEnabled } from "./battleAudio";
import eventConcertImg from "./assets/event2-concert.webp";
import eventKitaImg from "./assets/event2-kita.webp";
import eventBocchiImg from "./assets/event2-bocchi.webp";
import eventNijikaImg from "./assets/event2-nijika.webp";
import eventRyoImg from "./assets/event2-ryo.webp";
import eventGroupImg from "./assets/event2-group.webp";

type Room = ApiResponse<typeof api, "getRoom">;
export type BattleResult = NonNullable<Room["battleResult"]>;
type Duel = BattleResult["duels"][number];

// ---- Rival band emblems --------------------------------------------
// One simple SVG shape per emblem id (server/src/features.ts
// RIVAL_BANDS); drawn in the band's primary colour. 50 bands share
// ~32 shapes, but name + shape + colour pairing is unique per band.
const EMBLEM_SHAPES: Record<string, ReactNode> = {
  star: <path d="M50 6 L62 38 L96 39 L69 60 L79 94 L50 74 L21 94 L31 60 L4 39 L38 38 Z" />,
  moon: <path d="M66 8 A42 42 0 1 0 66 92 A34 34 0 1 1 66 8 Z" />,
  bolt: <path d="M56 4 L22 54 L44 54 L38 96 L80 42 L56 42 Z" />,
  wave: <path d="M4 38 Q18 22 32 38 T60 38 T88 38 L96 38 L96 52 Q82 66 68 52 T40 52 T12 52 L4 52 Z M4 66 Q18 50 32 66 T60 66 T88 66 L96 66 L96 80 Q82 94 68 80 T40 80 T12 80 L4 80 Z" />,
  cat: <path d="M22 30 L18 8 L40 20 Q50 16 60 20 L82 8 L78 30 Q90 42 88 60 Q86 86 50 88 Q14 86 12 60 Q10 42 22 30 Z" />,
  soda: <path d="M30 22 L70 22 L64 92 Q50 97 36 92 Z M56 22 L68 4 L76 8 L64 22 Z" />,
  vinyl: <><circle cx="50" cy="50" r="44" /><circle cx="50" cy="50" r="15" fill="#1d1226" /><circle cx="50" cy="50" r="5" /></>,
  heart: <path d="M50 90 Q8 60 12 32 Q16 10 36 12 Q48 14 50 26 Q52 14 64 12 Q84 10 88 32 Q92 60 50 90 Z" />,
  sun: <><circle cx="50" cy="50" r="22" />{[0, 45, 90, 135, 180, 225, 270, 315].map((d) => (
    <rect key={d} x="46" y="4" width="8" height="18" rx="4" transform={`rotate(${d} 50 50)`} />
  ))}</>,
  rain: <path d="M28 58 Q10 58 12 42 Q14 28 30 26 Q36 12 52 14 Q68 16 70 30 Q86 30 87 44 Q88 58 72 58 Z M26 70 L20 88 M48 70 L42 88 M70 70 L64 88" stroke="currentColor" strokeWidth="7" strokeLinecap="round" fill="currentColor" />,
  rocket: <path d="M50 4 Q70 26 68 56 L84 76 L64 72 Q58 82 50 88 Q42 82 36 72 L16 76 L32 56 Q30 26 50 4 Z" />,
  flower: <>{[0, 72, 144, 216, 288].map((d) => (
    <ellipse key={d} cx="50" cy="26" rx="14" ry="20" transform={`rotate(${d} 50 50)`} />
  ))}<circle cx="50" cy="50" r="11" fill="#1d1226" /></>,
  crown: <path d="M10 78 L16 34 L38 54 L50 24 L62 54 L84 34 L90 78 Z M14 86 L86 86 L86 94 L14 94 Z" />,
  diamond: <path d="M50 94 L14 40 L32 12 L68 12 L86 40 Z" />,
  flame: <path d="M50 4 Q60 26 74 38 Q88 52 82 72 Q76 92 50 94 Q24 92 18 72 Q14 56 26 44 Q28 58 38 62 Q34 34 50 4 Z" />,
  snow: <g stroke="currentColor" strokeWidth="8" strokeLinecap="round">{[0, 60, 120].map((d) => (
    <line key={d} x1="50" y1="8" x2="50" y2="92" transform={`rotate(${d} 50 50)`} />
  ))}</g>,
  bubble: <><circle cx="38" cy="62" r="26" opacity="0.85" /><circle cx="68" cy="38" r="20" opacity="0.65" /><circle cx="78" cy="72" r="13" opacity="0.5" /></>,
  train: <path d="M26 10 L74 10 Q84 10 84 22 L84 62 Q84 72 74 72 L26 72 Q16 72 16 62 L16 22 Q16 10 26 10 Z M24 84 L38 72 M76 84 L62 72" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />,
  key: <><circle cx="34" cy="34" r="22" fill="none" stroke="currentColor" strokeWidth="11" /><path d="M48 48 L88 88 M74 74 L88 62 M62 62 L76 50" stroke="currentColor" strokeWidth="11" strokeLinecap="round" fill="none" /></>,
  anchor: <path d="M50 14 L50 82 M30 34 L70 34 M18 62 Q20 88 50 90 Q80 88 82 62 M18 62 L10 76 M18 62 L32 70 M82 62 L90 76 M82 62 L68 70" stroke="currentColor" strokeWidth="9" strokeLinecap="round" fill="none" />,
  comet: <><circle cx="68" cy="32" r="18" /><path d="M56 44 L14 84 L30 86 L52 58 L22 92 L40 90 L60 60 Z" opacity="0.75" /></>,
  leaf: <path d="M86 12 Q40 14 22 44 Q10 66 16 86 Q40 88 62 72 Q88 52 86 12 Z M20 84 Q40 52 78 20" stroke="currentColor" strokeWidth="5" />,
  gear: <>{[0, 45, 90, 135, 180, 225, 270, 315].map((d) => (
    <rect key={d} x="43" y="4" width="14" height="22" rx="4" transform={`rotate(${d} 50 50)`} />
  ))}<circle cx="50" cy="50" r="30" /><circle cx="50" cy="50" r="13" fill="#1d1226" /></>,
  lantern: <><ellipse cx="50" cy="52" rx="32" ry="38" /><rect x="38" y="6" width="24" height="9" rx="3" /><rect x="38" y="89" width="24" height="9" rx="3" /><path d="M34 24 Q26 52 34 80 M66 24 Q74 52 66 80" stroke="#1d1226" strokeWidth="4" fill="none" opacity="0.45" /></>,
  onsen: <path d="M14 66 Q50 52 86 66 L80 88 Q50 96 20 88 Z M36 46 Q30 34 36 24 Q42 34 36 46 M56 46 Q50 34 56 24 Q62 34 56 46" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />,
  atom: <><circle cx="50" cy="50" r="9" /><g fill="none" stroke="currentColor" strokeWidth="6">{[0, 60, 120].map((d) => (
    <ellipse key={d} cx="50" cy="50" rx="44" ry="17" transform={`rotate(${d} 50 50)`} />
  ))}</g></>,
  skull: <path d="M50 8 Q84 8 86 44 Q87 64 74 72 L74 90 L60 90 L60 78 L52 78 L52 90 L40 90 L40 78 L32 78 L32 90 L26 90 L26 72 Q13 64 14 44 Q16 8 50 8 Z M36 52 a8 10 0 1 0 0.1 0 M64 52 a8 10 0 1 0 0.1 0" fillRule="evenodd" />,
  rose: <><path d="M50 44 Q30 44 30 26 Q30 10 48 10 Q66 10 68 26 Q69 40 56 44 Q72 46 74 60 Q75 76 58 78 Q44 80 38 68" fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" /><path d="M50 78 L50 96 M50 86 Q34 88 28 76 Q42 74 50 86 M50 90 Q66 92 72 80 Q58 78 50 90" stroke="currentColor" strokeWidth="7" strokeLinecap="round" fill="none" /></>,
  dice: <><rect x="12" y="12" width="76" height="76" rx="16" />{[[32, 32], [68, 32], [50, 50], [32, 68], [68, 68]].map(([x, y]) => (
    <circle key={`${x}-${y}`} cx={x} cy={y} r="8" fill="#1d1226" />
  ))}</>,
  spray: <><rect x="36" y="30" width="28" height="62" rx="7" /><rect x="42" y="16" width="16" height="14" rx="3" /><path d="M66 14 L88 4 M70 24 L94 22 M66 34 L88 42" stroke="currentColor" strokeWidth="6" strokeLinecap="round" /></>,
  grid: <path d="M50 8 L94 84 L6 84 Z M50 34 L78 84 M50 34 L22 84 M32 58 L68 58" fill="none" stroke="currentColor" strokeWidth="6" strokeLinejoin="round" />,
  rainbow: <path d="M8 84 A42 42 0 0 1 92 84 L78 84 A28 28 0 0 0 22 84 Z M36 84 A14 14 0 0 1 64 84 Z" />,
  wing: <path d="M14 82 Q20 34 88 10 Q82 40 58 54 Q82 50 90 44 Q84 74 48 82 Q28 86 14 82 Z" />,
};

export function BandEmblem({ id, color, size = 44 }: { id: string; color: string; size?: number }) {
  return (
    <svg
      viewBox="0 0 100 100" width={size} height={size} aria-hidden
      style={{ color, filter: `drop-shadow(0 0 7px ${color}aa)` }}
      fill="currentColor"
    >
      {EMBLEM_SHAPES[id] ?? EMBLEM_SHAPES.star}
    </svg>
  );
}

// ---- Rival member silhouettes ---------------------------------------
// Pale grey-white pictogram poses （白灰人影； originally black, but
// the user found the dark figures hard to see against the dark
// panel and asked for white-grey on 2026-12-14): one per position,
// rim-lit by the band colour. The emblem badge is overlaid by the
// panel so the same five poses serve all 50 bands.
const INK = "#e6e3ee";
function Silhouette({ role, accent }: { role: Duel["role"]; accent: string }) {
  const limb = {
    stroke: INK, strokeWidth: 15, strokeLinecap: "round" as const, fill: "none",
  };
  const head = <><circle cx="100" cy="44" r="17" fill={INK} />
    <path d="M82 42 Q82 20 104 23 Q124 27 119 48 Q112 33 97 33 Q86 33 82 42 Z" fill={INK} /></>;
  const torso = <path d="M79 70 Q100 60 121 70 L128 128 Q100 139 72 128 Z" fill={INK} />;
  const legs = <><path d="M88 130 L72 172" {...limb} /><path d="M112 130 L130 172" {...limb} /></>;
  return (
    <svg
      viewBox="0 0 200 190" className="battle-silhouette h-full w-full" aria-hidden
      style={{ filter: `drop-shadow(0 0 9px ${accent}88) drop-shadow(0 2px 3px rgba(20,10,30,0.55))` }}
    >
      {role === "vocal" && <>
        {legs}{torso}{head}
        <path d="M117 80 L146 48" {...limb} />
        <path d="M146 48 L157 35" stroke={INK} strokeWidth="7" strokeLinecap="round" />
        <circle cx="161" cy="31" r="9" fill={accent} />
        <path d="M83 82 L52 106" {...limb} />
        <path d="M168 14 Q182 30 172 48 M178 4 Q198 28 184 54" stroke={accent} strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.85" />
      </>}
      {role === "guitar" && <>
        <path d="M88 130 L64 172" {...limb} /><path d="M112 130 L138 170" {...limb} />
        {torso}{head}
        <path d="M62 118 Q50 94 76 90 Q88 78 105 89 Q124 96 117 117 Q110 140 85 137 Q65 135 62 118 Z" fill={INK} stroke={accent} strokeWidth="3" />
        <path d="M104 93 L156 57" stroke={INK} strokeWidth="10" strokeLinecap="round" />
        <path d="M156 57 L169 47" stroke={INK} strokeWidth="14" strokeLinecap="round" />
        <path d="M84 82 L72 112" {...limb} />
        <path d="M116 80 L139 65" {...limb} />
      </>}
      {role === "bass" && <>
        <path d="M88 130 L66 172" {...limb} /><path d="M112 130 L134 172" {...limb} />
        {torso}{head}
        <path d="M58 124 Q48 100 72 97 Q84 86 100 96 Q117 103 111 122 Q105 143 82 141 Q62 139 58 124 Z" fill={INK} stroke={accent} strokeWidth="3" />
        <path d="M99 99 L163 39" stroke={INK} strokeWidth="9" strokeLinecap="round" />
        <path d="M163 39 L175 28" stroke={INK} strokeWidth="13" strokeLinecap="round" />
        <path d="M83 83 L68 116" {...limb} />
        <path d="M116 79 L143 57" {...limb} />
      </>}
      {role === "drums" && <>
        {torso}
        <circle cx="100" cy="50" r="16" fill={INK} />
        <path d="M83 48 Q83 28 103 30 Q121 34 117 53 Q110 39 96 39 Q86 39 83 48 Z" fill={INK} />
        <path d="M83 84 L55 58" {...limb} />
        <path d="M117 84 L147 50" {...limb} />
        <path d="M55 58 L40 36" stroke={accent} strokeWidth="5" strokeLinecap="round" />
        <path d="M147 50 L165 30" stroke={accent} strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="40" cy="82" rx="27" ry="7" fill={accent} opacity="0.9" />
        <ellipse cx="161" cy="76" rx="29" ry="7" fill={accent} opacity="0.9" />
        <path d="M40 89 L40 150 M161 83 L161 150" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        <circle cx="71" cy="106" r="17" fill={INK} stroke={accent} strokeWidth="3" />
        <circle cx="129" cy="106" r="17" fill={INK} stroke={accent} strokeWidth="3" />
        <circle cx="100" cy="142" r="35" fill={INK} stroke={accent} strokeWidth="3.5" />
        <circle cx="100" cy="142" r="13" fill={accent} opacity="0.85" />
      </>}
      {role === "supporters" && <>
        <path d="M30 190 L34 128 Q52 116 70 128 L74 190 Z" fill={INK} />
        <path d="M126 190 L130 128 Q148 116 166 128 L170 190 Z" fill={INK} />
        <path d="M72 190 L76 112 Q100 100 124 112 L128 190 Z" fill={INK} />
        <circle cx="52" cy="104" r="15" fill={INK} />
        <circle cx="148" cy="104" r="15" fill={INK} />
        <circle cx="100" cy="86" r="17" fill={INK} />
        <path d="M40 128 L24 88" {...limb} /><path d="M64 128 L80 92" {...limb} />
        <path d="M136 128 L122 92" {...limb} /><path d="M160 128 L178 88" {...limb} />
        <path d="M82 112 L62 66" {...limb} /><path d="M118 112 L140 64" {...limb} />
        {[[24, 88, 16, 52], [80, 92, 86, 56], [122, 92, 116, 56], [178, 88, 186, 52], [62, 66, 50, 28], [140, 64, 152, 26]].map(([x1, y1, x2, y2], i) => (
          <g key={i}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={accent} strokeWidth="7" strokeLinecap="round" />
            <circle cx={x2} cy={y2} r="6" fill={accent} opacity="0.55" />
          </g>
        ))}
      </>}
    </svg>
  );
}

const OUR_DUEL_IMAGES: Record<Duel["role"], { src: string; alt: string }> = {
  vocal: { src: eventKitaImg, alt: "喜多郁代拿著麥克風唱歌" },
  guitar: { src: eventBocchiImg, alt: "後藤一里彈吉他" },
  bass: { src: eventRyoImg, alt: "山田涼彈貝斯" },
  drums: { src: eventNijikaImg, alt: "伊地知虹夏打鼓" },
  supporters: { src: eventGroupImg, alt: "結束樂團四人與支持者" },
};
const ROLE_SHORT: Record<Duel["role"], string> = {
  vocal: "主唱", guitar: "吉他", bass: "貝斯", drums: "鼓手", supporters: "應援",
};

// Settlement (2026-12-14): one press consumes all accumulated
// charges; the result shows totals as single-battle × chargesUsed.
// Stages: 0 VS, 1-5 position duels, 6 three-song decider, 7 result.
// Stage durations sum to exactly 7,000ms (2026-12-14 user request).
const BATTLE_DURATIONS = [750, 1050, 1050, 1050, 1050, 1050, 1000];
const RESULT_STAGE = 7;

export function BattleOverlay({
  result,
  onClose,
  onResultShown,
}: {
  result: BattleResult;
  onClose: () => void;
  onResultShown?: () => void;
}) {
  const [stage, setStage] = useState(0);
  const [reduced] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  // Synthesized BGM + SFX, governed by the room's master 語音
  // switch (2026-12-13: all small sound buttons removed, one
  // switch controls every sound); read once at mount.
  const [soundOn] = useState(battleSoundEnabled);
  const audioRef = useRef<BattleAudio | null>(null);
  const stageRef = useRef(0);
  useEffect(() => {
    if (!soundOn) return;
    const audio = new BattleAudio();
    audioRef.current = audio;
    audio.start();
    audio.phase(stageRef.current, result.win);
    if (stageRef.current >= RESULT_STAGE) {
      window.setTimeout(() => audio.stop(0.9), 650);
    }
    return () => {
      audio.stop(0.25);
      if (audioRef.current === audio) audioRef.current = null;
    };
    // Session starts once per toggle-on; phase effects handle stages.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [soundOn]);
  useEffect(() => {
    if (stage === stageRef.current) return;
    stageRef.current = stage;
    audioRef.current?.phase(stage, result.win);
    if (stage >= RESULT_STAGE) {
      const audio = audioRef.current;
      if (audio) window.setTimeout(() => audio.stop(0.9), 650);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);
  const totalOurs = result.rounds.reduce((a, r) => a + r.ours, 0);
  const totalTheirs = result.rounds.reduce((a, r) => a + r.theirs, 0);
  const totalHeat = Math.max(1, totalOurs + totalTheirs);
  const finalShare = (totalOurs / totalHeat) * 100;

  // Heat-share target per stage: each duel pulls the bar toward the
  // cumulative duel-score share, blended with the drift toward the
  // final power share; the decider settles exactly on finalShare.
  const clampShare = (v: number) => Math.min(94, Math.max(6, v));
  let cumOurs = 0;
  let cumTheirs = 0;
  const duelTargets = result.duels.map((d, i) => {
    cumOurs += d.ours;
    cumTheirs += d.theirs;
    const cumShare = (cumOurs / Math.max(1, cumOurs + cumTheirs)) * 100;
    const baseline = 50 + ((finalShare - 50) * (i + 1)) / 6;
    return clampShare(0.55 * cumShare + 0.45 * baseline);
  });
  const targets = [50, ...duelTargets, finalShare, finalShare];

  // Smoothly tween the heat share toward each stage's target.
  const [share, setShare] = useState(50);
  const shareRef = useRef(50);
  useEffect(() => {
    if (stage >= RESULT_STAGE) {
      shareRef.current = finalShare;
      setShare(finalShare);
      return;
    }
    const target = targets[stage] ?? finalShare;
    const from = shareRef.current;
    const duration = Math.max(300, (BATTLE_DURATIONS[stage] ?? 600) - 120);
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      // Clamp both ends: a frame timestamp earlier than `start`
      // (clock jumps, throttled tabs) would otherwise make p
      // negative and the easing explode the share far past 0–100.
      const p = Math.min(1, Math.max(0, (now - start) / duration));
      const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      const value = Math.min(100, Math.max(0, from + (target - from) * eased));
      shareRef.current = value;
      setShare(value);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // targets are derived from the fixed result; re-run per stage only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  useEffect(() => {
    if (stage >= RESULT_STAGE) return;
    const t = setTimeout(
      () => setStage(stage + 1),
      reduced ? 200 : (BATTLE_DURATIONS[stage] ?? 600),
    );
    return () => clearTimeout(t);
  }, [stage, reduced]);

  const resultShownRef = useRef(false);
  useEffect(() => {
    if (stage >= RESULT_STAGE && !resultShownRef.current) {
      resultShownRef.current = true;
      onResultShown?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  const duelIndex = stage >= 1 && stage <= 5 ? stage - 1 : -1;
  const duel = duelIndex >= 0 ? result.duels[duelIndex] : undefined;
  const revealedDuels = stage >= 6 ? 5 : Math.max(0, stage);
  const duelWins = result.duels.slice(0, revealedDuels).filter((d) => d.win === true).length;
  const duelLosses = result.duels.slice(0, revealedDuels).filter((d) => d.win === false).length;
  const activeSide: "ours" | "theirs" | null = duel
    ? duel.win === true ? "ours" : duel.win === false ? "theirs" : null
    : stage === 6 ? (result.win ? "ours" : "theirs") : null;
  const ourHeatPts = Math.round((totalHeat * share) / 100);
  const theirHeatPts = totalHeat - ourHeatPts;

  const phaseLabels = [
    "即將開演…",
    ...result.duels.map((d) => d.label),
    "三曲決勝",
    "演出結束",
  ];
  const narration = [
    `結束樂團 對上 ${result.opponent.name}（${result.opponent.genre}）——「${result.opponent.motto}」演唱會對決開始！`,
    ...result.duels.map((d) => d.note),
    result.win
      ? "開場曲、副歌高潮、安可曲——三曲熱度決勝，螢光棒匯成一片海！"
      : "三曲決勝，對手的熱度完全壓了過來…",
    result.win ? "結束樂團勝利！" : "這次落敗了",
  ];
  const callout = duel
    ? duel.win === true
      ? `${duel.label}拿下！${duel.ours}：${duel.theirs}`
      : duel.win === false
        ? `${duel.label}被壓制… ${duel.ours}：${duel.theirs}`
        : `${duel.label}平手！${duel.ours}：${duel.theirs}`
    : stage === 6
      ? result.win ? "三曲決勝——熱度衝上最高點！" : "三曲決勝——對手壓軸！"
      : null;
  // Which ability row glows during each phase （樂團/唱功/吉他）.
  const focusStat = duel
    ? duel.role === "vocal" ? 1 : duel.role === "guitar" ? 2 : duel.role === "supporters" ? null : 0
    : stage === 6 ? 0 : null;
  const badgeText = duel
    ? ROLE_SHORT[duel.role]
    : stage === 6 ? "決勝" : stage >= RESULT_STAGE ? (result.win ? "勝利" : "敗北") : "VS";

  const statRow = (label: string, ours: number, theirs: number, index: number) => (
    <div
      key={label}
      className={`flex items-center justify-between rounded-lg px-2 py-0.5 text-xs font-black tabular-nums transition-all duration-500 ${
        focusStat === index ? "bg-[#ffd98a]/20 ring-1 ring-[#ffd98a]/60" : ""
      }`}
    >
      <span className={ours >= theirs ? "text-[#ffd98a]" : "text-white/85"}>{ours.toLocaleString("zh-TW")}</span>
      <span className="text-white/60">{label}</span>
      <span className={theirs > ours ? "text-[#ffd98a]" : "text-white/85"}>{theirs.toLocaleString("zh-TW")}</span>
    </div>
  );

  const panelMotion = (side: "ours" | "theirs") =>
    stage === 0
      ? side === "ours" ? "battle-panel-in-left" : "battle-panel-in-right"
      : activeSide === side
        ? "battle-panel-active"
        : activeSide !== null
          ? "battle-panel-hit"
          : "";

  const opp = result.opponent;
  // Batch settlement (2026-12-14): one press consumed all
  // accumulated charges; totals are single-battle amounts ×
  // chargesUsed, shown as （單場 X × N 次） when N > 1.
  const chargesUsed = result.chargesUsed;
  const settleBase = result.settlementBase;
  const timesNote = (base: number) => chargesUsed > 1
    ? `（單場 ${base.toLocaleString("zh-TW")} × ${chargesUsed} 次）` : "";
  const ourPanelLabel = duel ? duel.ourName : "結束樂團";
  const theirPanelLabel = duel ? duel.theirName : opp.name;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-3 pb-safe-offset-4 sm:items-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" aria-hidden />
      <div
        role="dialog"
        aria-label={`樂團對戰：結束樂團對上${opp.name}`}
        className={`bubble-in relative max-h-[94dvh] w-full max-w-md overflow-y-auto overflow-x-hidden rounded-[28px] bg-gradient-to-b from-[#241228] via-[#3a1630] to-[#1d1226] text-white shadow-2xl ${stage === 6 ? "battle-shake" : stage >= 1 && stage <= 5 ? (stage % 2 === 1 ? "battle-shake-duel-a" : "battle-shake-duel-b") : ""}`}
      >
        <p className="sr-only" role="status">{narration[stage]}</p>
        {/* Stage spotlights, waves, flying notes, flash, confetti */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <span
            className={`battle-spotlight battle-spotlight-left ${
              activeSide === "ours" || stage === 6
                ? "battle-spotlight-focus"
                : activeSide === "theirs"
                  ? "battle-spotlight-dim"
                  : ""
            } ${stage === 2 || stage === 6 ? "battle-spotlight-flicker" : ""}`}
          />
          <span
            className={`battle-spotlight battle-spotlight-right ${
              activeSide === "theirs" || stage === 6
                ? "battle-spotlight-focus"
                : activeSide === "ours"
                  ? "battle-spotlight-dim"
                  : ""
            } ${stage === 5 || stage === 6 ? "battle-spotlight-flicker" : ""}`}
          />
          {activeSide !== null &&
            [0, 1, 2, 3, 4].map((i) => (
              <span
                key={`wave-${stage}-${i}`}
                className="battle-wave"
                style={{
                  left: activeSide === "ours" ? "25%" : "75%",
                  top: "34%",
                  borderColor: activeSide === "ours" ? "rgba(240,106,138,0.85)" : `${opp.color}cc`,
                  animationDelay: `${i * 0.12}s`,
                }}
              />
            ))}
          {activeSide !== null &&
            [0, 1, 2].map((i) => (
              <span
                key={`cwave-${stage}-${i}`}
                className="battle-wave battle-wave-counter"
                style={{
                  left: activeSide === "ours" ? "75%" : "25%",
                  top: "34%",
                  borderColor: activeSide === "ours" ? `${opp.color}99` : "rgba(240,106,138,0.6)",
                  animationDelay: `${0.06 + i * 0.14}s`,
                }}
              />
            ))}
          {activeSide !== null && (
            <span key={`clash-${stage}`} className="battle-clash" style={{ left: `${share}%`, top: "34%" }}>
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <span key={deg} className="battle-clash-ray" style={{ transform: `rotate(${deg}deg)` }} />
              ))}
            </span>
          )}
          {activeSide !== null &&
            ["♪", "♫", "♪", "♬", "♪", "♫", "♪", "♬", "♪", "♫", "♪", "♬", "♪", "♫"].map((n, i) => (
              <span
                key={`note-${stage}-${i}`}
                className="battle-note-fly"
                style={
                  {
                    left: `${(activeSide === "ours" ? 14 : 82) + ([-6, 0, 6, -3, 3, -8, 8, -1, 5, -5, 1, 7, -7, 2][i] ?? 0)}%`,
                    top: `${24 + (i % 5) * 7}%`,
                    fontSize: `${15 + (i % 4) * 4}px`,
                    color: activeSide === "ours" ? "#ffb9cc" : opp.color,
                    animationDelay: `${i * 0.055}s`,
                    "--fly-x": activeSide === "ours" ? "110px" : "-110px",
                  } as CSSProperties
                }
              >
                {n}
              </span>
            ))}
          {stage === 2 && <span className="battle-flash battle-flash-soft" />}
          {stage === 6 && <span className="battle-flash" />}
          {((stage >= 6 && result.win) || (stage === 6 && !result.win)) &&
            Array.from({ length: result.win ? 30 : 16 }, (_, i) => (
              <span
                key={`c-${i}`}
                className="battle-confetti"
                style={{
                  left: `${(i * 53) % 96}%`,
                  background: result.win
                    ? ["#ffd98a", "#f06a8a", opp.color, "#9be3b8"][i % 4]
                    : [opp.color, "#bcd8ee", "#e8e8f0"][i % 3],
                  animationDelay: `${(i % 6) * 0.09}s`,
                }}
              />
            ))}
        </div>

        <div className="relative p-4">
          <div className="relative flex items-center justify-center">
            <p className="flex items-center justify-center gap-2 text-center text-sm font-black tracking-widest text-[#ffb9cc]">
              <Swords size={16} aria-hidden /> 演唱會對決 <Swords size={16} aria-hidden />
            </p>
          </div>
          <p className="mt-1.5 flex min-h-10 items-center justify-center break-words text-center text-sm font-bold leading-snug text-white/90">
            {narration[stage]}
          </p>

          {/* Duel tally pips */}
          <div className="mt-1 flex items-center justify-center gap-2" aria-hidden>
            <span className="text-[11px] font-black text-white/60">對位對決</span>
            {result.duels.map((d, i) => (
              <span
                key={d.role}
                title={d.label}
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-black transition-all duration-500 ${
                  i < revealedDuels
                    ? d.win === true
                      ? "bg-[#e5484d] text-white"
                      : d.win === false
                        ? "text-white"
                        : "bg-white/30 text-white"
                    : "bg-white/10 text-white/40"
                } ${i === duelIndex ? "ring-2 ring-[#ffd98a]" : ""}`}
                style={i < revealedDuels && d.win === false ? { background: opp.color2 } : undefined}
              >
                {ROLE_SHORT[d.role][0]}
              </span>
            ))}
            <span className="text-[11px] font-black tabular-nums text-white/75">
              {revealedDuels > 0 ? `${duelWins}：${duelLosses}` : "—"}
            </span>
          </div>

          {/* VS panels */}
          <div className="relative mt-2 grid grid-cols-2 gap-3">
            <div
              className={`overflow-hidden rounded-3xl ring-2 transition-all duration-500 ${panelMotion("ours")} ${
                activeSide === "ours" ? "ring-[#ffd98a]" : "ring-white/15"
              } ${stage >= RESULT_STAGE && !result.win ? "opacity-60 saturate-50" : ""} ${duel && duel.win === false ? "opacity-80 saturate-[0.7]" : ""}`}
            >
              <div className="relative aspect-[4/3]">
                <img
                  key={duel ? duel.role : "band"}
                  src={duel ? OUR_DUEL_IMAGES[duel.role].src : eventConcertImg}
                  alt={duel ? OUR_DUEL_IMAGES[duel.role].alt : "結束樂團四人在舞台上開演唱會"}
                  className="battle-panel-img absolute inset-0 h-full w-full object-cover"
                />
                <span className="absolute left-2 top-2 rounded-full bg-[#e5484d] px-2 py-0.5 text-[11px] font-black">
                  {duel ? duel.label : `等級 ${result.ours.rank}`}
                </span>
                {duel && (
                  <span
                    key={`score-ours-${stage}`}
                    className={`battle-score-pop absolute bottom-2 right-2 rounded-full px-2.5 py-0.5 text-base font-black tabular-nums shadow-lg ${
                      duel.win === true ? "bg-[#ffd98a] text-[#6d214f]" : "bg-black/55 text-white/85"
                    }`}
                  >
                    {duel.ours}
                  </span>
                )}
              </div>
              <p className="truncate bg-white/10 px-2 py-1.5 text-center text-sm font-black">{ourPanelLabel}</p>
            </div>
            <div
              className={`overflow-hidden rounded-3xl ring-2 transition-all duration-500 ${panelMotion("theirs")} ${
                activeSide === "theirs" ? "ring-[#ffd98a]" : "ring-white/15"
              } ${stage >= RESULT_STAGE && result.win ? "opacity-60 saturate-50" : ""} ${duel && duel.win === true ? "opacity-80 saturate-[0.7]" : ""}`}
            >
              <div
                className="relative aspect-[4/3]"
                style={{ background: `linear-gradient(150deg, ${opp.color2} 0%, #241228 78%)` }}
              >
                {duel ? (
                  <>
                    <div key={duel.role} className="battle-panel-img absolute inset-0 px-6 py-1">
                      <Silhouette role={duel.role} accent={opp.color} />
                    </div>
                    <span className="absolute bottom-2 left-2 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 ring-1 ring-white/25">
                      <BandEmblem id={opp.emblem} color={opp.color} size={24} />
                    </span>
                    <span
                      key={`score-theirs-${stage}`}
                      className={`battle-score-pop absolute bottom-2 right-2 rounded-full px-2.5 py-0.5 text-base font-black tabular-nums shadow-lg ${
                        duel.win === false ? "bg-[#ffd98a] text-[#6d214f]" : "bg-black/55 text-white/85"
                      }`}
                    >
                      {duel.theirs}
                    </span>
                  </>
                ) : (
                  <>
                    <div className="battle-emblem-pop absolute inset-0 flex flex-col items-center justify-center gap-1 px-3 pb-9">
                      <BandEmblem id={opp.emblem} color={opp.color} size={54} />
                      <p className="max-w-full truncate text-center text-[11px] font-black" style={{ color: opp.color }}>
                        「{opp.motto}」
                      </p>
                    </div>
                    <div className="absolute inset-x-3 bottom-0.5 flex h-8 items-end justify-between opacity-75" aria-hidden>
                      {result.duels.map((d) => (
                        <span key={d.role} className="h-9 w-9">
                          <Silhouette role={d.role} accent={opp.color} />
                        </span>
                      ))}
                    </div>
                  </>
                )}
                <span
                  className="absolute left-2 top-2 rounded-full px-2 py-0.5 text-[11px] font-black text-white"
                  style={{ background: opp.color2 }}
                >
                  {duel ? duel.label : `等級 ${opp.rank}`}
                </span>
                {!duel && (
                  <span className="absolute right-2 top-2 rounded-full bg-black/40 px-2 py-0.5 text-[10px] font-bold">
                    {opp.genre}
                  </span>
                )}
              </div>
              <p className="truncate bg-white/10 px-2 py-1.5 text-center text-sm font-black">{theirPanelLabel}</p>
            </div>
            <span
              key={badgeText + stage}
              className="battle-vs absolute left-1/2 top-[38%] flex h-12 w-12 items-center justify-center rounded-full bg-[#ffd98a] text-sm font-black text-[#6d214f] shadow-xl ring-4 ring-[#3a1630]"
              aria-hidden
            >
              {badgeText}
            </span>
          </div>

          {/* Callout popup */}
          <div className="mt-2 flex h-9 items-center justify-center" aria-hidden>
            {callout && (
              <span
                key={stage}
                className={`battle-callout max-w-full break-words rounded-full px-3 py-1.5 text-center text-sm font-black leading-snug shadow-lg sm:text-base ${
                  activeSide === "theirs"
                    ? "text-white"
                    : "bg-gradient-to-r from-[#e5484d] to-[#f06a8a] text-white"
                }`}
                style={activeSide === "theirs"
                  ? { background: `linear-gradient(90deg, ${opp.color2}, ${opp.color})` }
                  : undefined}
              >
                {callout}
              </span>
            )}
          </div>

          {/* Ability comparison */}
          <div className="mt-1 space-y-1 rounded-2xl bg-black/25 px-2 py-2">
            {statRow("樂團", result.ours.band, opp.band, 0)}
            {statRow("唱功", result.ours.vocal, opp.vocal, 1)}
            {statRow("吉他", result.ours.guitar, opp.guitar, 2)}
          </div>

          {/* Crowd heat tug-of-war + glow sticks */}
          <div className="mt-3" aria-hidden>
            <div className="flex justify-between text-[11px] font-black text-white/70">
              <span>觀眾熱度</span>
              <span>{phaseLabels[stage]}</span>
            </div>
            <div className="relative mt-1 h-4">
              <div className="absolute inset-0 overflow-hidden rounded-full" style={{ background: opp.color2 }}>
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#e5484d] to-[#f06a8a]"
                  style={{ width: `${share}%` }}
                />
                <span className="absolute left-1/2 top-0 h-full w-0.5 -translate-x-1/2 bg-white/70" />
              </div>
              <span
                className="battle-heat-knob absolute top-1/2 h-5 w-2 rounded-full bg-[#ffd98a]"
                style={{ left: `${share}%` }}
              />
            </div>
            <div className="mt-1 flex justify-between text-xs font-black tabular-nums">
              <span className="text-[#ffb9cc]">{stage === 0 ? "—" : ourHeatPts}</span>
              <span style={{ color: opp.color }}>{stage === 0 ? "—" : theirHeatPts}</span>
            </div>
            <div className="mt-0.5 flex h-7 items-end justify-between rounded-2xl bg-black/20 px-3 pb-1 pt-1">
              {Array.from({ length: 20 }, (_, i) => (
                <span
                  key={i}
                  className="battle-stick w-[3px] rounded-full transition-colors duration-700"
                  style={{
                    height: `${13 + ((i * 29) % 10)}px`,
                    background:
                      i < share / 5
                        ? ["#f06a8a", "#ffb9cc", "#ffd98a"][i % 3]
                        : [opp.color, "#bcd8ee"][i % 2],
                    animationDelay: `${i * 0.06}s`,
                    animationDuration: `${0.45 + (i % 4) * 0.09}s`,
                  }}
                />
              ))}
            </div>
          </div>

          {/* Duel scores during the duels; song rounds at the decider */}
          {stage < 6 ? (
            <div className="mt-2 space-y-1">
              {result.duels.map((d, i) => (
                <div
                  key={d.role}
                  className={`flex items-center justify-between rounded-xl px-3 py-1 text-[13px] font-black tabular-nums transition-all duration-500 ${
                    i < revealedDuels ? "bg-white/10 opacity-100" : "bg-white/[0.04] opacity-35"
                  } ${i === duelIndex ? "ring-1 ring-[#ffd98a]/70" : ""}`}
                >
                  <span className={d.win === true ? "text-[#ffd98a]" : ""}>{i < revealedDuels ? d.ours : "?"}</span>
                  <span className="text-xs text-white/70">
                    {d.label}
                    {i < revealedDuels && (
                      <span className={`ml-1.5 ${d.win === true ? "text-[#9be3b8]" : d.win === false ? "text-[#ffb9cc]" : "text-white/60"}`}>
                        {d.win === true ? "勝" : d.win === false ? "敗" : "平"}
                      </span>
                    )}
                  </span>
                  <span className={d.win === false ? "text-[#ffd98a]" : ""}>{i < revealedDuels ? d.theirs : "?"}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-2 space-y-1">
              {result.rounds.map((r, i) => (
                <div
                  key={r.label}
                  className="battle-round-in flex items-center justify-between rounded-xl bg-white/10 px-3 py-1.5 text-sm font-black tabular-nums"
                  style={{ animationDelay: `${i * 0.28}s` }}
                >
                  <span className={r.ours >= r.theirs ? "text-[#ffd98a]" : ""}>{r.ours}</span>
                  <span className="text-xs text-white/70">{r.label}</span>
                  <span className={r.theirs > r.ours ? "text-[#ffd98a]" : ""}>{r.theirs}</span>
                </div>
              ))}
              <p className="pt-0.5 text-center text-[11px] font-black text-white/60">
                對位對決 {duelWins} 勝 {duelLosses} 敗
                {5 - duelWins - duelLosses > 0 ? ` ${5 - duelWins - duelLosses} 平` : ""}
              </p>
            </div>
          )}

          {stage < RESULT_STAGE ? (
            <>
              <div className="mt-3 flex items-center justify-center gap-1.5" aria-hidden>
                {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                  <span
                    key={i}
                    className={`h-1.5 rounded-full transition-all duration-500 ${
                      i === stage ? "w-6 bg-[#ffd98a]" : i < stage ? "w-3 bg-[#f06a8a]" : "w-3 bg-white/20"
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setStage(RESULT_STAGE)}
                aria-label="跳過對戰動畫，直接看結果"
                className="mt-3 w-full rounded-2xl bg-white/10 py-3 text-sm font-black transition-transform active:scale-[0.98]"
              >
                跳過動畫，直接看結果
              </button>
            </>
          ) : (
            <div className="bubble-in mt-4">
              <p className={`flex items-center justify-center gap-2 text-center text-2xl font-black ${result.win ? "text-[#ffd98a]" : "text-white/85"}`}>
                {result.win ? <Trophy size={26} aria-hidden /> : <Swords size={24} aria-hidden />}
                {result.win ? "結束樂團勝利！" : "這次落敗了"}
              </p>
              <p className="mt-1 flex items-center justify-center gap-2 text-center text-xs font-black text-white/70">
                <BandEmblem id={opp.emblem} color={opp.color} size={18} />
                對手：{opp.name}（{opp.genre}・等級 {opp.rank}）「{opp.motto}」
              </p>
              {chargesUsed > 1 && (
                <p className="mt-2 text-center">
                  <span className="inline-block rounded-full bg-[#ffd98a] px-3 py-1 text-xs font-black text-[#6d214f] shadow">
                    一次消耗 {chargesUsed} 次對戰・結算 ×{chargesUsed}
                  </span>
                </p>
              )}
              <p className="mt-1.5 break-words text-center text-sm font-bold leading-relaxed text-white/90">{result.line}</p>
              <p className="mt-2 break-words rounded-2xl bg-black/25 px-3 py-2 text-center text-xs font-bold leading-relaxed text-white/85">
                {result.verdict}
              </p>
              <p className="mt-1.5 break-words text-center text-[11px] font-bold leading-relaxed text-white/60">
                匹配說明：{result.matchNote}
              </p>
              {/* Position-duel recap */}
              <div className="mt-2 space-y-1 rounded-2xl bg-black/25 px-3 py-2">
                <p className="flex items-center justify-between text-[11px] font-black text-white/60">
                  <span>對位對決戰績</span>
                  <span>
                    {duelWins} 勝 {duelLosses} 敗
                    {5 - duelWins - duelLosses > 0 ? ` ${5 - duelWins - duelLosses} 平` : ""}
                  </span>
                </p>
                {result.duels.map((d) => (
                  <p key={d.role} className="flex items-center justify-between gap-2 text-xs font-bold tabular-nums">
                    <span className="min-w-0 truncate text-white/85">
                      {d.label}：{d.ourName} 對 {d.theirName}
                    </span>
                    <span className="shrink-0 whitespace-nowrap">
                      <span className={d.win === true ? "font-black text-[#ffd98a]" : "text-white/85"}>{d.ours}</span>
                      <span className="text-white/50">：</span>
                      <span className={d.win === false ? "font-black text-[#ffd98a]" : "text-white/85"}>{d.theirs}</span>
                      <span className={`ml-1.5 rounded-full px-1.5 py-px text-[10px] font-black ${d.win === true ? "bg-[#e5484d]/80 text-white" : d.win === false ? "text-white" : "bg-white/15 text-white/70"}`}
                        style={d.win === false ? { background: opp.color2 } : undefined}>
                        {d.win === true ? "勝" : d.win === false ? "敗" : "平"}
                      </span>
                    </span>
                  </p>
                ))}
              </div>
              <p className="mt-2 break-words rounded-2xl bg-[#ffd98a]/15 px-3 py-2 text-center text-xs font-black leading-relaxed text-[#ffd98a]">
                {result.summary}
              </p>
              <div className="mt-2 space-y-1 rounded-2xl bg-black/25 px-3 py-2 text-xs font-bold leading-relaxed text-white/85">
                <p className="flex flex-wrap items-center justify-between gap-x-2 text-[11px] font-black text-white/60">
                  <span>評估要素（我方 / 對手）</span>
                  <span>對手等級範圍 {result.opponentRange}</span>
                </p>
                {result.factors.map((f) => {
                  const diff = f.ours - f.theirs;
                  return (
                    <div key={f.label} className="border-b border-white/[0.06] pb-1 last:border-0 last:pb-0">
                      <p className="flex items-center justify-between gap-2 tabular-nums">
                        <span className="min-w-0 truncate font-black text-white/90">{f.label}</span>
                        <span className="shrink-0 whitespace-nowrap">
                          <span className={diff >= 0 ? "font-black text-[#ffd98a]" : "text-white/85"}>{f.ours}</span>
                          <span className="text-white/50"> / </span>
                          <span className={diff < 0 ? "font-black text-[#bcd8ee]" : "text-white/85"}>{f.theirs}</span>
                          <span className={`ml-1.5 rounded-full px-1.5 py-px text-[10px] font-black ${diff > 0 ? "bg-[#e5484d]/70 text-white" : diff < 0 ? "bg-[#33658a]/80 text-white" : "bg-white/15 text-white/70"}`}>
                            {diff > 0 ? `+${diff}` : diff}
                          </span>
                        </span>
                      </p>
                      <p className="break-words text-[11px] font-bold leading-snug text-white/55">{f.note}</p>
                    </div>
                  );
                })}
                <p className="flex items-center justify-between pt-1 text-sm font-black tabular-nums">
                  <span>總戰力</span>
                  <span>
                    <span className="text-[#ffd98a]">{result.ours.totalPower.toLocaleString("zh-TW")}</span>
                    <span className="text-white/50"> / </span>
                    <span className="text-[#bcd8ee]">{result.opponent.totalPower.toLocaleString("zh-TW")}</span>
                  </span>
                </p>
              </div>
              {result.levelUp && (
                <p className="battle-levelup mt-3 flex flex-wrap items-center justify-center gap-2 break-words rounded-2xl bg-gradient-to-r from-[#e8a33d] to-[#f06a8a] px-3 py-3 text-center text-base font-black shadow-lg sm:text-lg">
                  <Crown size={22} aria-hidden />
                  樂團等級提升：{result.levelUp.from} → {result.levelUp.to}！
                  <Sparkles size={20} aria-hidden />
                </p>
              )}
              {result.levelDown && (
                <p className="mt-3 flex flex-wrap items-center justify-center gap-2 break-words rounded-2xl bg-white/10 px-3 py-3 text-center text-base font-black text-white/90 sm:text-lg">
                  <Swords size={20} aria-hidden />
                  樂團等級下降：{result.levelDown.from} → {result.levelDown.to}
                </p>
              )}
              <p className="mt-3 break-words text-center text-sm font-black leading-relaxed">
                {result.win ? (
                  <span className="text-[#9be3b8]">經驗 +{result.expGain.toLocaleString("zh-TW")}{timesNote(settleBase.exp)}・聲望 +{result.repGain.toLocaleString("zh-TW")}{timesNote(settleBase.rep)}・粉絲 +{result.fansGain.toLocaleString("zh-TW")}{timesNote(settleBase.fans)}</span>
                ) : result.repLoss > 0 || result.expLoss > 0 ? (
                  <span className="text-[#ffb9cc]">
                    經驗 -{result.expLoss.toLocaleString("zh-TW")}{chargesUsed > 1 ? `（單場 -${settleBase.expLoss.toLocaleString("zh-TW")} × ${chargesUsed} 次${result.expLoss < settleBase.expLoss * chargesUsed ? "，扣到 0 為止" : ""}）` : ""}・聲望 -{result.repLoss.toLocaleString("zh-TW")}{chargesUsed > 1 ? `（單場 -${settleBase.repLoss.toLocaleString("zh-TW")} × ${chargesUsed} 次${result.repLoss < settleBase.repLoss * chargesUsed ? "，扣到 0 為止" : ""}）` : ""}（依 {result.ours.rank} 經驗門檻 {result.expLossBase.toLocaleString("zh-TW")}／聲望門檻 {result.repLossBase.toLocaleString("zh-TW")} 的 {result.repLossPct}% 隨機扣減並翻倍）・不扣金幣，下次贏回來！
                  </span>
                ) : (
                  <span className="text-[#ffb9cc]">經驗與聲望不足，這次不扣・不扣金幣</span>
                )}
              </p>
              <p className="mt-2 break-words text-center text-sm font-black leading-relaxed">
                {result.win ? (
                  <span className="text-[#ffd98a]">
                    <Coins size={15} className="mr-1 inline-block align-[-2px]" aria-hidden />
                    勝利金幣 +{result.coinGain.toLocaleString("zh-TW")}{timesNote(settleBase.coins)}・{result.winStreak} 連勝
                    {result.streakBonusPct > 0
                      ? `（連勝加成 +${result.streakBonusPct}%）`
                      : `（下次勝利連勝加成 +${result.winStreak * 10}%）`}
                  </span>
                ) : result.prevWinStreak >= 1 ? (
                  <span className="text-white/75">
                    {result.prevWinStreak} 連勝中斷，連勝重置為 0
                  </span>
                ) : (
                  <span className="text-white/75">贏了可得 10 金幣，連勝每多 1 場再多 10%</span>
                )}
              </p>
              <p className="mt-2 break-words text-center text-sm font-black leading-relaxed">
                {result.win ? (
                  <span className="text-[#bfe6ff]">
                    <Gem size={15} className="mr-1 inline-block align-[-2px]" aria-hidden />
                    鑽石 +{result.diamondGain.toLocaleString("zh-TW")}{timesNote(settleBase.diamonds)}（集滿 10 顆可以抽卡收藏喔！）
                  </span>
                ) : (
                  <span className="text-white/75">贏了還能隨機獲得單場 1~5 顆鑽石{chargesUsed > 1 ? ` × ${chargesUsed} 次` : ""}，10 顆抽一次卡</span>
                )}
              </p>
              <p className="mt-1 text-center text-xs font-bold text-white/65">
                {chargesUsed > 1
                  ? `已一次消耗 ${chargesUsed} 次對戰次數，剩 ${result.chargesLeft} 次`
                  : `對戰次數剩 ${result.chargesLeft} 次`}
              </p>
              <button
                type="button"
                onClick={onClose}
                aria-label="回到房間"
                className="mt-3 w-full rounded-2xl bg-[#e5484d] py-3 text-sm font-black text-white shadow-md transition-transform active:scale-[0.98]"
              >
                回到房間
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
