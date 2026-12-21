// 賽馬場 (2026-12-20, 主人's spec): adopt one of three foals
// （弱/中/強）, train 10 rounds (2 points a round into 耐力/速度/
// 場地/後追 plus a random good/bad event), race 10 career races for
// prize money, bet 獨贏/複勝 on any runner in the own-horse race
// or the NPC-only race, then 榮譽退休 with the record kept.
// Server is authoritative (server/src/horse.ts): foal candidates
// and race cards persist until used, odds are Monte-Carlo
// calibrated, settlement happens in runHorseRace; this file
// stages the stable, the betting slip and the race animation.
// The horse is a static Q版 side-view SVG (2026-12-21, 主人's
// reference: round head/body, thick black outline, flat
// colour, transparent background — no badge disc; one drawing,
// 24 coat palettes) so every horse shares one style with no
// white edges; in a race only its position moves.
// Lazy-loaded from App.tsx; the 賽馬場專屬輕快背景音樂
// (horseBgm.ts, dynamically imported on entry, released on
// exit) starts/stops with the dialog.

import { memo, useEffect, useId, useMemo, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen, Cloud, CloudDrizzle, CloudRain, CloudSun, Coins, Crown,
  Flag, Minus, Plus, Sparkles, Sun, Trophy, Wind, X,
} from "lucide-react";
import { api, type ApiResponse } from "./api";

type Room = ApiResponse<typeof api, "getRoom">;
type HorseData = Room["horse"];
type Foal = HorseData["foals"][number];
type RaceCard = NonNullable<HorseData["ownCard"]>;
type Runner = RaceCard["runners"][number];
type RaceResult = NonNullable<Room["horseResult"]>;
type TrainResult = NonNullable<Room["horseTrainResult"]>;
type Stats = { stamina: number; speed: number; track: number };
type StatKey = keyof Stats;

const STAT_ROWS: { key: StatKey; label: string; color: string }[] = [
  { key: "stamina", label: "耐力", color: "#22a06b" },
  { key: "speed", label: "速度", color: "#e5484d" },
  { key: "track", label: "場地", color: "#3b82c4" },
];
const TIER_STYLE: Record<string, { label: string; cls: string }> = {
  weak: { label: "弱・成長型", cls: "bg-[#e6f4ea] text-[#1d7a4c]" },
  mid: { label: "中・均衡型", cls: "bg-[#e3eefb] text-[#2563a8]" },
  strong: { label: "強・即戰力", cls: "bg-[#fde8e8] text-[#c22f35]" },
};

// Coat palettes (server coat index 0-23; 0-7 kinds unchanged
// from the badge era so an existing horse keeps its colour
// family, 8-23 added 2026-12-21 主人定案 24 種）:
// 栗毛/鹿毛/黑毛/蘆毛/栃栗（參考圖黃）/青毛/白毛/斑點（粉底白斑）/
// 橘/紅/紫/葡萄/藍/青綠/綠/深綠/抹茶/薄荷/天藍/櫻粉/桃/奶茶/酒紅/黑白斑.
// Every field follows the coat — mane/tail, muzzle, hoof, ear,
// belly, blush, nostril — so the eight read apart at race size.
const COATS = [
  { body: "#c06a2e", shade: "#9c5222", mane: "#6b3a1e", muzzle: "#f0c090", hoof: "#5d3418", ear: "#f2a65a", belly: "#f7dcbc", blush: "#e87a3c", nostril: "#b05a2a", spot: "" },
  { body: "#6e3b22", shade: "#552b17", mane: "#241408", muzzle: "#c08a5e", hoof: "#2e1a0c", ear: "#d98a5a", belly: "#a8764e", blush: "#c96a3c", nostril: "#7a4526", spot: "" },
  { body: "#3a3a44", shade: "#2b2b33", mane: "#141419", muzzle: "#9a8f98", hoof: "#101014", ear: "#8a7480", belly: "#5a5a66", blush: "#8a5a6e", nostril: "#4a3a44", spot: "" },
  { body: "#c3c9d4", shade: "#9aa2b2", mane: "#6f7787", muzzle: "#eef1f6", hoof: "#596273", ear: "#f0b8c4", belly: "#f4f6fa", blush: "#f09ab0", nostril: "#8a7a86", spot: "" },
  { body: "#f5b921", shade: "#d99a12", mane: "#a85a28", muzzle: "#ffe9d2", hoof: "#b06a2e", ear: "#f59a4e", belly: "#fff3da", blush: "#f28c3c", nostril: "#e88a4e", spot: "" },
  { body: "#6f87a8", shade: "#546c8a", mane: "#2e4258", muzzle: "#c7d6e8", hoof: "#2c3a4c", ear: "#f0b8c4", belly: "#dbe7f4", blush: "#e88aa4", nostril: "#5a6e8a", spot: "" },
  { body: "#fdf6ec", shade: "#e8dcc8", mane: "#e0b45e", muzzle: "#ffe3dc", hoof: "#c9a86a", ear: "#f7b8c4", belly: "#ffffff", blush: "#f49ac1", nostril: "#e88a9a", spot: "" },
  { body: "#f6c6d4", shade: "#e2a4ba", mane: "#a83a5c", muzzle: "#fff0f2", hoof: "#8c3350", ear: "#f28cae", belly: "#fff6f8", blush: "#ef7fa4", nostril: "#d45a7e", spot: "#ffffff" },
  { body: "#f07d1a", shade: "#cf6410", mane: "#7a3a12", muzzle: "#ffd9b8", hoof: "#8a4a1c", ear: "#ffb27a", belly: "#ffe8d2", blush: "#e85a2a", nostril: "#c25a24", spot: "" },
  { body: "#d93a3a", shade: "#b82c2c", mane: "#6e1420", muzzle: "#ffc4b8", hoof: "#7a1c28", ear: "#f28a8a", belly: "#ffe0d8", blush: "#e85a6e", nostril: "#a83a44", spot: "" },
  { body: "#9a6ee0", shade: "#7e54c4", mane: "#4a2a7a", muzzle: "#e2d4fb", hoof: "#3e2470", ear: "#f0b8e8", belly: "#efe6fd", blush: "#d47ee8", nostril: "#7a54b8", spot: "#e2d4fb" },
  { body: "#6e4aa8", shade: "#573a8a", mane: "#2e1c4e", muzzle: "#c4b2e8", hoof: "#241640", ear: "#c49ae0", belly: "#d9cdf2", blush: "#a87ed4", nostril: "#573a8a", spot: "" },
  { body: "#4a90d9", shade: "#3572b8", mane: "#1e3e6e", muzzle: "#cfe6fb", hoof: "#1c3a66", ear: "#f0b8c4", belly: "#e2f0fd", blush: "#e88aa4", nostril: "#3572b8", spot: "" },
  { body: "#2ab8a6", shade: "#1e9688", mane: "#0f5a52", muzzle: "#c8f2ec", hoof: "#0c4a44", ear: "#f7c4a8", belly: "#dcf7f2", blush: "#f09a7a", nostril: "#1e7a6e", spot: "#ffffff" },
  { body: "#6ec24a", shade: "#54a038", mane: "#2e5a1c", muzzle: "#dcf2c8", hoof: "#28501a", ear: "#f7d4a8", belly: "#eaf7dc", blush: "#f09a7a", nostril: "#4a8a34", spot: "" },
  { body: "#3a7a4a", shade: "#2c623a", mane: "#16301e", muzzle: "#b8dcc0", hoof: "#12281a", ear: "#e8b89a", belly: "#cfe8d4", blush: "#d47a6e", nostril: "#2c5a3a", spot: "" },
  { body: "#b8d47a", shade: "#9ab85c", mane: "#5a7a2e", muzzle: "#f0f7dc", hoof: "#4e6a28", ear: "#f7c4a8", belly: "#f7fbe8", blush: "#f0a47a", nostril: "#7a9a44", spot: "" },
  { body: "#a8e6d4", shade: "#86cbb6", mane: "#2e8a76", muzzle: "#f2fbf7", hoof: "#24705e", ear: "#f7b8c4", belly: "#ffffff", blush: "#f49ac1", nostril: "#4aa88e", spot: "" },
  { body: "#a8d8f0", shade: "#86bce0", mane: "#3a6ea8", muzzle: "#f2f9fd", hoof: "#2e5a8a", ear: "#f7b8c4", belly: "#ffffff", blush: "#f49ac1", nostril: "#5a94c4", spot: "" },
  { body: "#fbd0dc", shade: "#f0aec2", mane: "#c45a7e", muzzle: "#fff5f7", hoof: "#a84468", ear: "#f28cae", belly: "#ffffff", blush: "#ef7fa4", nostril: "#d45a7e", spot: "" },
  { body: "#fbc4a0", shade: "#f0a67c", mane: "#b85a34", muzzle: "#fff0e2", hoof: "#9a4a28", ear: "#f28c6e", belly: "#fff7ee", blush: "#f07a4e", nostril: "#d47a4e", spot: "" },
  { body: "#d9b48a", shade: "#c29a6a", mane: "#8a5f36", muzzle: "#f7e8d2", hoof: "#75502e", ear: "#e8a87a", belly: "#fbf2e2", blush: "#e88a5a", nostril: "#a87a4e", spot: "" },
  { body: "#8e2f45", shade: "#74243a", mane: "#42101f", muzzle: "#e8b0bc", hoof: "#380e1a", ear: "#d47a8e", belly: "#f2ccd4", blush: "#c44a66", nostril: "#74243a", spot: "" },
  { body: "#f7f7f7", shade: "#e0e0e0", mane: "#2b2b2b", muzzle: "#ffe3dc", hoof: "#2b2b2b", ear: "#f7b8c4", belly: "#ffffff", blush: "#f49ac1", nostril: "#e88a9a", spot: "#2b2b2b" },
] as const;
// Standard gate cloth colours 1-8.
const GATE_CLOTH = [
  { bg: "#f5f5f5", fg: "#333333" },
  { bg: "#2b2b2b", fg: "#ffffff" },
  { bg: "#d92b2b", fg: "#ffffff" },
  { bg: "#2456c8", fg: "#ffffff" },
  { bg: "#f2c41c", fg: "#333333" },
  { bg: "#1d9e57", fg: "#ffffff" },
  { bg: "#f07d1a", fg: "#ffffff" },
  { bg: "#ef7fb8", fg: "#ffffff" },
] as const;

const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Static Q版 side-view horse (2026-12-21, 主人's reference
// picture): facing right, round head and body, four short
// legs, thick near-black outline, flat colour, big cream
// muzzle with two nostrils, one round eye, wavy forelock and
// neck mane, hanging tail. No background disc or ring — the
// SVG is transparent, so the panel/track shows through with
// no white border on any side (checked on checkerboard and
// dark grounds, all 24 coats). The same drawing serves
// adoption, stable, runner list, retired record and the race;
// in a race only its position moves (transform only, no
// animation frames). A gate number rides on a small saddle
// cloth in the standard gate colour. Memoized: the race clock
// re-renders the dialog ~30x/sec and the horses must not
// repaint with it.
export const HorseFigure = memo(function HorseFigure({
  coat,
  gate,
  className = "",
}: {
  coat: number;
  gate?: number;
  className?: string;
}) {
  const c = COATS[coat % COATS.length] ?? COATS[0];
  const cloth = gate ? GATE_CLOTH[(gate - 1) % GATE_CLOTH.length] : null;
  const line = "#161616";
  const sw = 4;
  // Far legs first (shaded), then near legs; each leg is a
  // rounded stub with the lower segment in the hoof colour.
  const legs = [
    { x: 30, fill: c.shade },
    { x: 72, fill: c.shade },
    { x: 44, fill: c.body },
    { x: 86, fill: c.body },
  ];
  return (
    <svg viewBox="0 0 124 100" className={className} role="img"
      aria-label="Q版小馬">
      {/* tail */}
      <path fill={c.mane} stroke={line} strokeWidth={sw}
        strokeLinejoin="round"
        d="M34 38 C20 32 8 42 8 58 C8 72 13 84 21 86 C27 87 30 82 27 74 C25 66 27 56 34 50 Z" />
      {/* legs + hooves */}
      {legs.map((leg) => (
        <g key={leg.x}>
          <rect x={leg.x} y={60} width={13} height={34} rx={6}
            fill={leg.fill} stroke={line} strokeWidth={sw} />
          <path fill={c.hoof} stroke={line} strokeWidth={sw}
            strokeLinejoin="round"
            d={`M${leg.x} 82 L${leg.x + 13} 82 L${leg.x + 13} 88 Q${leg.x + 13} 94 ${leg.x + 7} 94 L${leg.x + 6} 94 Q${leg.x} 94 ${leg.x} 88 Z`} />
        </g>
      ))}
      {/* body + neck + head, one silhouette */}
      <path fill={c.body} stroke={line} strokeWidth={sw}
        strokeLinejoin="round"
        d="M80 12 Q100 6 112 20 Q121 33 118 50 Q115 64 103 68 Q96 71 90 72 L42 72 Q26 72 25 56 Q24 40 38 36 Q54 32 67 32 Q73 22 80 12 Z" />
      {c.spot ? (
        <>
          <ellipse cx={38} cy={52} rx={9} ry={11} fill={c.spot} opacity={0.85} />
          <ellipse cx={60} cy={62} rx={8} ry={7} fill={c.spot} opacity={0.7} />
        </>
      ) : null}
      {/* belly patch */}
      <path fill={c.belly} d="M54 66 Q62 63 70 66 Q68 70 62 70 Q56 70 54 66 Z" />
      {/* saddle cloth with the gate number (race / runner list) */}
      {cloth && gate ? (
        <>
          <path fill={cloth.bg} stroke={line} strokeWidth={sw}
            strokeLinejoin="round"
            d="M46 38 L70 38 L73 57 Q58 62 43 57 Z" />
          <text x={58} y={55} textAnchor="middle" fontSize={16}
            fontWeight={900} fill={cloth.fg}
            fontFamily="system-ui, sans-serif">{gate}</text>
        </>
      ) : null}
      {/* neck mane */}
      <path fill={c.mane} stroke={line} strokeWidth={sw}
        strokeLinejoin="round"
        d="M78 10 C67 14 60 25 61 37 C61 43 65 48 69 46 C67 41 68 37 70 33 C70 40 73 44 76 44 C75 32 78 19 84 13 Z" />
      {/* ear + inner ear */}
      <path fill={c.body} stroke={line} strokeWidth={sw}
        strokeLinejoin="round"
        d="M71 18 Q66 1 77 0 Q88 1 87 16 Q79 11 71 18 Z" />
      <path fill={c.ear} d="M74 14 Q72 5 77 4 Q82 5 82 13 Q78 10 74 14 Z" />
      {/* wavy forelock */}
      <path fill={c.mane} stroke={line} strokeWidth={sw}
        strokeLinejoin="round"
        d="M74 22 Q76 8 92 7 Q107 7 111 19 Q105 14 101 21 Q97 12 91 20 Q86 11 81 20 Q77 14 74 22 Z" />
      {/* muzzle + nostrils */}
      <ellipse cx={104} cy={50} rx={16} ry={12.5} fill={c.muzzle}
        stroke={line} strokeWidth={sw} />
      <ellipse cx={108} cy={49} rx={1.9} ry={2.6} fill={c.nostril} />
      <ellipse cx={115} cy={48} rx={1.9} ry={2.6} fill={c.nostril} />
      {/* round eye + cheek mark */}
      <circle cx={84} cy={38} r={5} fill={line} />
      <path fill={c.blush} d="M80 56 Q86 53 89 57 Q85 61 80 60 Z" />
    </svg>
  );
});

function StatBars({
  stats,
  potential,
  compact = false,
}: {
  stats: Stats;
  potential?: Stats;
  compact?: boolean;
}) {
  return (
    <div className={compact ? "space-y-1" : "space-y-1.5"}>
      {STAT_ROWS.map(({ key, label, color }) => (
        <div key={key} className="flex items-center gap-2">
          <span className="w-8 shrink-0 text-[13px] font-black text-[#5b3a2e]">
            {label}
          </span>
          <div className="relative h-3 flex-1 overflow-hidden rounded-full bg-black/10">
            {potential && (
              <div className="absolute inset-y-0 left-0 rounded-full opacity-30"
                style={{ width: `${Math.min(100, (potential[key] / 120) * 100)}%`, background: color }} />
            )}
            <div className="absolute inset-y-0 left-0 rounded-full"
              style={{ width: `${Math.min(100, (stats[key] / 120) * 100)}%`, background: color }} />
          </div>
          <span className="w-14 shrink-0 text-right text-[13px] font-black tabular-nums text-[#5b3a2e]">
            {stats[key]}
            {potential && (
              <span className="font-bold text-[#a07a68]">/{potential[key]}</span>
            )}
          </span>
        </div>
      ))}
    </div>
  );
}

// 後追 bar (2026-12-20, 主人澄清「只顯示數值、只有%符號
// 不顯示」): bar plus the plain number (e.g. 後追 45, never
// 45%); faint extension + "/potential" show the training cap.
function ChaseBar({
  chase,
  chasePotential,
  compact = false,
}: {
  chase: number;
  chasePotential?: number;
  compact?: boolean;
}) {
  const color = "#9333ea";
  return (
    <div className={`flex items-center gap-2 ${compact ? "" : ""}`}>
      <span className="w-8 shrink-0 text-[13px] font-black text-[#5b3a2e]">
        後追
      </span>
      <div className="relative h-3 flex-1 overflow-hidden rounded-full bg-black/10">
        {chasePotential !== undefined && (
          <div className="absolute inset-y-0 left-0 rounded-full opacity-30"
            style={{ width: `${Math.min(100, chasePotential)}%`, background: color }} />
        )}
        <div className="absolute inset-y-0 left-0 rounded-full"
          style={{ width: `${Math.min(100, chase)}%`, background: color }} />
      </div>
      <span className="w-14 shrink-0 text-right text-[13px] font-black tabular-nums text-[#5b3a2e]">
        {chase}
        {chasePotential !== undefined && (
          <span className="font-bold text-[#a07a68]">/{chasePotential}</span>
        )}
      </span>
    </div>
  );
}

function GradeBadge({ grade }: { grade: string }) {
  const cls =
    grade === "S"
      ? "bg-gradient-to-b from-[#ffd94d] to-[#f0a81c] text-[#6b4a00]"
      : grade === "A"
        ? "bg-[#fde8e8] text-[#c22f35]"
        : grade === "B"
          ? "bg-[#e3eefb] text-[#2563a8]"
          : "bg-black/[0.06] text-[#7a6a5f]";
  return (
    <span className={`rounded-full px-2 py-0.5 text-[12px] font-black ${cls}`}
      aria-label={`資質 ${grade}`}>
      資質{grade}
    </span>
  );
}

function AptChips({
  distAptLabel,
  surfaceAptLabel,
}: {
  distAptLabel: string;
  surfaceAptLabel: string;
}) {
  return (
    <>
      <span className="rounded-full bg-[#fff3d6] px-2 py-0.5 text-[12px] font-black text-[#9a6a12]">
        {distAptLabel}
      </span>
      <span className="rounded-full bg-[#e6f4ea] px-2 py-0.5 text-[12px] font-black text-[#1d7a4c]">
        {surfaceAptLabel}
      </span>
    </>
  );
}

// Weather reveal (2026-12-20, 主人): rolled at race start,
// shown only on the race/result screen — the betting card
// never carries weather or per-horse percentages.
const WEATHER_ICON: Record<string, typeof Sun> = {
  sunny: Sun,
  partly: CloudSun,
  cloudy: Cloud,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  wind: Wind,
};
const weatherPctText = (pct: number) =>
  `${pct > 0 ? "+" : ""}${pct}%`;

const PANEL = "rounded-[26px] bg-white/92 p-4 shadow-[0_10px_28px_rgba(70,90,40,0.22)]";
const PRIMARY_BTN =
  "flex min-h-[52px] items-center justify-center gap-2 rounded-3xl px-5 text-[16px] font-black text-white shadow-md transition-transform active:scale-[0.97] disabled:opacity-45";

// Racecourse scenery (2026-12-20, 主人「馬場畫得明顯一點」+
// 「有質感一點：光影、材質、層次，不要扁平色塊」): a static
// layered SVG grandstand (sky, sun, hills, floodlights, roofed
// stand with glass boxes, tiered crowd seating, flags, ad
// boards) above a textured track whose surface follows the
// race — mowing-striped turf for 草地， harrowed speckled dirt
// for 泥地， both darkened with a wet sheen when the going is
// 稍重/重. Everything here is paint-once decoration: no
// animation, no filters, so the race clock only moves the
// horses and the frame budget is untouched.
const RacecourseStand = memo(function RacecourseStand({
  weatherId,
}: {
  weatherId?: string;
}) {
  const wet = weatherId === "rain" || weatherId === "drizzle";
  const grey = wet || weatherId === "cloudy";
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = (name: string) => `${name}-${uid}`;
  return (
    <svg viewBox="0 0 600 118" preserveAspectRatio="xMidYMid slice"
      className="block h-[92px] w-full sm:h-[108px]" aria-hidden>
      <defs>
        <linearGradient id={id("sky")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={grey ? "#8fa8ba" : "#7ec8f2"} />
          <stop offset="0.55" stopColor={grey ? "#b9c9d4" : "#b8e6fb"} />
          <stop offset="1" stopColor={grey ? "#d8e2da" : "#e8f9e2"} />
        </linearGradient>
        <linearGradient id={id("roof")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2e9e63" />
          <stop offset="0.5" stopColor="#1d7a4c" />
          <stop offset="1" stopColor="#145c39" />
        </linearGradient>
        <linearGradient id={id("glass")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#cdeffd" />
          <stop offset="0.5" stopColor="#7fb8d9" />
          <stop offset="1" stopColor="#4a86ad" />
        </linearGradient>
        <linearGradient id={id("wall")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fdf6e9" />
          <stop offset="1" stopColor="#e3d0ac" />
        </linearGradient>
        <linearGradient id={id("seats")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6d9c8" />
          <stop offset="1" stopColor="#dfa98c" />
        </linearGradient>
        <pattern id={id("crowd")} width="14" height="9"
          patternUnits="userSpaceOnUse">
          <circle cx="3" cy="4" r="2.1" fill="#e5484d" />
          <circle cx="10" cy="3" r="2" fill="#2563a8" />
          <circle cx="7" cy="7.5" r="2" fill="#f0a81c" />
          <circle cx="13" cy="8" r="1.8" fill="#7c3aed" />
          <circle cx="0.5" cy="8.5" r="1.7" fill="#1d9e75" />
        </pattern>
      </defs>

      {/* sky, sun, clouds */}
      <rect x="0" y="0" width="600" height="118" fill={`url(#${id("sky")})`} />
      {!grey && (
        <>
          <circle cx="536" cy="20" r="27" fill="#fff3b0" opacity="0.5" />
          <circle cx="536" cy="20" r="13" fill="#ffd94d" stroke="#f0a81c" strokeWidth="2" />
        </>
      )}
      <g fill={grey ? "#e8eef2" : "#ffffff"} opacity="0.92">
        <ellipse cx="92" cy="18" rx="34" ry="9" />
        <ellipse cx="116" cy="13" rx="22" ry="8" />
        <ellipse cx="420" cy="12" rx="28" ry="7" />
        <ellipse cx="442" cy="8" rx="17" ry="6" />
      </g>

      {/* distant hills + tree line */}
      <path fill="#8fc7a0" opacity="0.75"
        d="M0 78 Q90 44 190 66 Q300 38 410 62 Q510 42 600 70 L600 118 L0 118 Z" />
      <path fill="#4e9a5f"
        d="M0 96 Q40 78 78 90 Q120 76 165 88 Q215 74 262 87 Q312 75 360 88 Q410 76 455 88 Q505 75 548 89 Q580 80 600 90 L600 118 L0 118 Z" />

      {/* floodlights */}
      {[52, 548].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="34" rx="17" ry="11" fill="#fff8c9" opacity="0.45" />
          <rect x={x - 2} y="34" width="4" height="72" fill="#5b6b7a" />
          <rect x={x - 13} y="22" width="26" height="14" rx="3"
            fill="#33424f" stroke="#22303c" strokeWidth="1.5" />
          {[-8, 0, 8].map((dx) => (
            <g key={dx} fill="#fff3b0">
              <circle cx={x + dx} cy="27" r="2.4" />
              <circle cx={x + dx} cy="32.5" r="2.4" />
            </g>
          ))}
        </g>
      ))}

      {/* grandstand shadow + side wings (depth) */}
      <ellipse cx="300" cy="108" rx="248" ry="8" fill="#2c5a34" opacity="0.35" />
      <polygon points="92,50 60,64 60,104 92,104" fill="#d9c29c" />
      <polygon points="508,50 540,64 540,104 508,104" fill="#cbb086" />
      <polygon points="92,50 60,64 60,72 92,60" fill="#b89a6e" opacity="0.7" />
      <polygon points="508,50 540,64 540,72 508,60" fill="#a8895c" opacity="0.7" />

      {/* main stand body */}
      <rect x="92" y="44" width="416" height="60" fill={`url(#${id("wall")})`} />
      {/* glass boxes under the roof */}
      <rect x="102" y="46" width="396" height="13" fill={`url(#${id("glass")})`} />
      <polygon points="150,59 215,46 265,46 200,59" fill="#ffffff" opacity="0.32" />
      <polygon points="360,59 405,46 438,46 393,59" fill="#ffffff" opacity="0.25" />
      {Array.from({ length: 11 }, (_, i) => 102 + i * 39.6).map((x) => (
        <line key={x} x1={x} y1="46" x2={x} y2="59"
          stroke="#33566e" strokeWidth="2" opacity="0.65" />
      ))}
      {/* tiered crowd seating */}
      <rect x="102" y="60" width="396" height="27" fill={`url(#${id("seats")})`} />
      <rect x="102" y="60" width="396" height="27" fill={`url(#${id("crowd")})`} opacity="0.95" />
      {[66.5, 73, 79.5].map((y) => (
        <line key={y} x1="102" y1={y} x2="498" y2={y}
          stroke="#a9744f" strokeWidth="1.6" opacity="0.55" />
      ))}
      {[168, 234, 300, 366, 432].map((x) => (
        <rect key={x} x={x - 3} y="60" width="6" height="27"
          fill="#fdf6e9" opacity="0.6" />
      ))}
      <rect x="102" y="60" width="396" height="4" fill="#000000" opacity="0.14" />
      {/* base wall with entrance arches */}
      <rect x="92" y="88" width="416" height="16" fill="#a9825c" />
      <rect x="92" y="88" width="416" height="3" fill="#8a6a44" />
      {[140, 215, 290, 365, 440].map((x) => (
        <path key={x} fill="#5f4630"
          d={`M${x - 11} 104 L${x - 11} 97 Q${x} 89 ${x + 11} 97 L${x + 11} 104 Z`} />
      ))}

      {/* roof with stripes, underside shadow and flags */}
      <polygon points="74,46 526,46 496,29 104,29" fill={`url(#${id("roof")})`} />
      {[150, 215, 280, 345, 410, 470].map((x) => (
        <line key={x} x1={x - 14} y1="29.5" x2={x} y2="45.5"
          stroke="#ffffff" strokeWidth="5" opacity="0.13" />
      ))}
      <line x1="104" y1="29" x2="496" y2="29"
        stroke="#bff0d2" strokeWidth="2.5" opacity="0.8" />
      <rect x="74" y="44" width="452" height="5" fill="#0f4a2e" opacity="0.55" />
      {[
        { x: 160, c: "#e5484d" },
        { x: 300, c: "#f0a81c" },
        { x: 440, c: "#2563a8" },
      ].map(({ x, c }) => (
        <g key={x}>
          <line x1={x} y1="29" x2={x} y2="11" stroke="#5b4a3a" strokeWidth="2.4" />
          <polygon points={`${x},11 ${x + 20},15 ${x},19`} fill={c} />
        </g>
      ))}

      {/* flanking trees */}
      {[34, 566].map((x) => (
        <g key={x}>
          <rect x={x - 3} y="92" width="6" height="16" fill="#6b4a30" />
          <circle cx={x} cy="80" r="17" fill="#35784a" />
          <circle cx={x - 12} cy="90" r="12" fill="#2c6b40" />
          <circle cx={x + 12} cy="90" r="12" fill="#43945c" />
          <circle cx={x - 5} cy="73" r="7" fill="#57b06e" opacity="0.85" />
        </g>
      ))}

      {/* advertising boards along the track */}
      <rect x="0" y="104" width="600" height="3" fill="#000000" opacity="0.18" />
      {["#e5484d", "#2563a8", "#f0a81c", "#1d9e75", "#7c3aed", "#e56aa0"].map(
        (c, i) => (
          <g key={c}>
            <rect x={i * 100} y="107" width="100" height="11" fill={c} />
            <circle cx={i * 100 + 22} cy="112.5" r="4" fill="#ffffff" opacity="0.9" />
            <rect x={i * 100 + 34} y="110.5" width="46" height="4" rx="2"
              fill="#ffffff" opacity="0.75" />
            <line x1={i * 100} y1="107" x2={i * 100} y2="118"
              stroke="#000000" strokeWidth="2" opacity="0.2" />
          </g>
        ),
      )}
    </svg>
  );
});

// Track surface paint: layered gradients only (mowing stripes /
// harrow lines, speckle texture, sun highlight, going-based
// darkening + wet sheen), applied once to the lane container.
function trackSurfaceStyle(surface: string, condition: string) {
  const heavy = condition === "重";
  const soft = condition === "稍重" || heavy;
  const layers: [string, string, string][] = []; // image, size, position
  if (soft) {
    layers.push(
      ["radial-gradient(ellipse 34% 16% at 30% 38%, rgba(190,220,240,0.30), transparent 70%)", "auto", "0 0"],
      ["radial-gradient(ellipse 26% 13% at 72% 66%, rgba(190,220,240,0.24), transparent 70%)", "auto", "0 0"],
      [`linear-gradient(rgba(24,36,24,${heavy ? 0.26 : 0.13}), rgba(24,36,24,${heavy ? 0.26 : 0.13}))`, "auto", "0 0"],
    );
  }
  if (surface === "泥地") {
    layers.push(
      ["radial-gradient(ellipse 70% 46% at 18% 0%, rgba(255,236,200,0.35), transparent 65%)", "auto", "0 0"],
      ["repeating-linear-gradient(90deg, rgba(255,240,210,0.10) 0 26px, rgba(90,55,25,0.10) 26px 52px)", "auto", "0 0"],
      ["radial-gradient(rgba(80,50,25,0.35) 1.1px, transparent 1.6px)", "15px 11px", "0 0"],
      ["radial-gradient(rgba(255,238,205,0.4) 1px, transparent 1.5px)", "19px 13px", "7px 5px"],
      ["linear-gradient(180deg, #cf9f66 0%, #b4834f 52%, #96683a 100%)", "auto", "0 0"],
    );
  } else {
    layers.push(
      ["radial-gradient(ellipse 70% 46% at 18% 0%, rgba(255,255,210,0.32), transparent 65%)", "auto", "0 0"],
      ["repeating-linear-gradient(90deg, rgba(255,255,255,0.11) 0 44px, rgba(0,70,25,0.11) 44px 88px)", "auto", "0 0"],
      ["radial-gradient(rgba(20,80,30,0.30) 1px, transparent 1.5px)", "13px 10px", "0 0"],
      ["radial-gradient(rgba(220,255,190,0.35) 0.9px, transparent 1.4px)", "17px 12px", "6px 4px"],
      ["linear-gradient(180deg, #7cc45f 0%, #5aa848 54%, #478a3a 100%)", "auto", "0 0"],
    );
  }
  return {
    backgroundImage: layers.map((l) => l[0]).join(","),
    backgroundSize: layers.map((l) => l[1]).join(","),
    backgroundPosition: layers.map((l) => l[2]).join(","),
  };
}

export function HorseDialog({
  data,
  onClose,
}: {
  data: Room;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const hd = data.horse;
  const horse = hd.horse;
  const [tab, setTab] = useState<"stable" | "race" | "retired">("stable");
  const [raceKind, setRaceKind] = useState<"own" | "bet">("own");
  const [betIndex, setBetIndex] = useState<number | null>(null);
  const [betType, setBetType] = useState<"win" | "place">("win");
  const [stake, setStake] = useState(25);
  const [alloc, setAlloc] = useState<Stats & { chase: number }>({ stamina: 0, speed: 0, track: 0, chase: 0 });
  const [trainResult, setTrainResult] = useState<TrainResult | null>(null);
  const [raceResult, setRaceResult] = useState<RaceResult | null>(null);
  const [racePhase, setRacePhase] = useState<"idle" | "running" | "done">("idle");
  const [raceT, setRaceT] = useState(0);
  const [notice, setNotice] = useState("");
  const [confirmRetire, setConfirmRetire] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const rafRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const card: RaceCard | null = raceKind === "own" ? hd.ownCard : hd.betCard;
  const horseReady = !!horse && horse.trainRound >= hd.trainRounds;

  // Every round starts with its full 2 points unspent （剩 2 點）:
  // the player allocates them with the + buttons. (2026-12-20:
  // this used to pre-fill an even 1+1 split, so the badge read
  // 剩 0 點 at round start and 主人 read it as no points granted.
  // Points aren't stored server-side — each trainHorse call
  // requires exactly that round's 2 — so an in-progress horse
  // picks up its current round's 2 points on open, no refill
  // exploit: spending them advances the round.)
  const allocKey = horse ? `${horse.id}:${horse.trainRound}` : "none";
  const lastAllocKey = useRef("");
  useEffect(() => {
    if (lastAllocKey.current === allocKey) return;
    lastAllocKey.current = allocKey;
    setAlloc({ stamina: 0, speed: 0, track: 0, chase: 0 });
  }, [allocKey]);

  useEffect(() => () => {
    if (rafRef.current) clearInterval(rafRef.current);
  }, []);

  const onError = (e: unknown) =>
    setNotice(e instanceof Error ? e.message : "出了點問題，再試一次吧！");

  const adopt = useMutation({
    mutationFn: (foalId: string) => api.adoptHorse({ foalId }),
    onSuccess: (next) => {
      queryClient.setQueryData(["room"], next);
      setNotice("");
    },
    onError,
  });
  const train = useMutation({
    mutationFn: () => api.trainHorse(alloc),
    onSuccess: (next) => {
      queryClient.setQueryData(["room"], next);
      setTrainResult(next.horseTrainResult);
      setNotice("");
    },
    onError,
  });
  const retire = useMutation({
    mutationFn: () => api.retireHorse({}),
    onSuccess: (next) => {
      queryClient.setQueryData(["room"], next);
      setConfirmRetire(false);
      setNotice("");
    },
    onError,
  });
  const runRace = useMutation({
    mutationFn: () =>
      api.runHorseRace({
        kind: raceKind,
        betIndex,
        betType,
        stake: betIndex === null ? 0 : stake,
      }),
    onSuccess: (next) => {
      queryClient.setQueryData(["room"], next);
      setNotice("");
      const result = next.horseResult;
      if (!result) return;
      setRaceResult(result);
      if (reducedMotion()) {
        setRacePhase("done");
        return;
      }
      setRacePhase("running");
      setRaceT(0);
      const start = performance.now();
      const DURATION = 8500; // speed doubled again 2026-12-20 (winner ~6.75s)
      // Interval clock, not rAF: the race must still finish and
      // settle if the page is backgrounded mid-animation. ~30fps
      // is plenty for transform-only horse movement.
      const timer = setInterval(() => {
        const t = performance.now() - start;
        setRaceT(t);
        if (t >= DURATION) {
          clearInterval(timer);
          setRacePhase("done");
        }
      }, 33);
      rafRef.current = timer;
    },
    onError,
  });

  const skipRace = () => {
    if (rafRef.current) clearInterval(rafRef.current);
    setRacePhase("done");
  };
  const closeRaceResult = () => {
    setRaceResult(null);
    setRacePhase("idle");
    setBetIndex(null);
  };

  const headroom: Stats = horse
    ? {
        stamina: Math.max(0, horse.potential.stamina - horse.stats.stamina),
        speed: Math.max(0, horse.potential.speed - horse.stats.speed),
        track: Math.max(0, horse.potential.track - horse.stats.track),
      }
    : { stamina: 0, speed: 0, track: 0 };
  // 後追 training: 1 point = +1% (2026-12-20 主人，與其他素質一致）.
  const chaseHeadroomPoints = horse
    ? Math.max(0, horse.chasePotential - horse.chase)
    : 0;
  const requiredPoints = Math.min(
    hd.trainPoints,
    headroom.stamina + headroom.speed + headroom.track + chaseHeadroomPoints,
  );
  const spentPoints = alloc.stamina + alloc.speed + alloc.track + alloc.chase;

  const raceCost =
    (raceKind === "own" ? hd.entryFee : 0) + (betIndex === null ? 0 : stake);
  const canRun =
    !!card &&
    !runRace.isPending &&
    data.coins >= raceCost &&
    (raceKind === "own" ? horseReady : betIndex !== null);

  const foalCard = (foal: Foal) => {
    const tier = TIER_STYLE[foal.tier] ?? TIER_STYLE.mid!;
    const afford = data.coins >= foal.price;
    return (
      <div key={foal.id} className={PANEL}>
        <div className="flex items-start gap-3">
          <div className="w-[88px] shrink-0">
            <HorseFigure coat={foal.coat} className="h-auto w-full" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[17px] font-black text-[#4a2e20]">{foal.name}</span>
              <span className={`rounded-full px-2 py-0.5 text-[12px] font-black ${tier.cls}`}>
                {tier.label}
              </span>
              <GradeBadge grade={foal.grade} />
              <AptChips distAptLabel={foal.distAptLabel} surfaceAptLabel={foal.surfaceAptLabel} />
            </div>
            <div className="mt-2 space-y-1">
              <StatBars stats={foal.stats} potential={foal.potential} compact />
              <ChaseBar chase={foal.chase} chasePotential={foal.chasePotential} compact />
            </div>
          </div>
        </div>
        <button
          type="button"
          disabled={!afford || adopt.isPending}
          aria-label={`領養${foal.name}，${foal.price}金幣`}
          onClick={() => adopt.mutate(foal.id)}
          className={`${PRIMARY_BTN} mt-3 w-full bg-gradient-to-b from-[#3fae6a] to-[#1d7a4c]`}
        >
          <Coins size={17} aria-hidden />
          {afford ? `領養 ${foal.price} 金幣` : `金幣不足（要 ${foal.price}）`}
        </button>
      </div>
    );
  };

  const runnerRow = (runner: Runner, index: number) => {
    const selected = betIndex === index;
    const cloth = GATE_CLOTH[index % GATE_CLOTH.length]!;
    return (
      <div
        key={`${runner.name}-${index}`}
        className={`rounded-3xl p-2.5 transition-shadow ${
          selected
            ? "bg-[#fff3d6] shadow-[0_0_0_3px_#f0a81c]"
            : runner.own
              ? "bg-[#ffeef2] shadow-[0_0_0_2px_#f2a7bb]"
              : "bg-white/92"
        }`}
      >
        <div className="flex items-center gap-2">
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[15px] font-black"
            style={{ background: cloth.bg, color: cloth.fg }}
            aria-hidden
          >
            {index + 1}
          </span>
          <div className="w-[64px] shrink-0">
            <HorseFigure coat={runner.coat} gate={index + 1} className="h-auto w-full" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-[15px] font-black text-[#4a2e20]">
                {runner.name}
              </span>
              {runner.own && (
                <span className="shrink-0 rounded-full bg-[#e5484d] px-2 py-0.5 text-[11px] font-black text-white">
                  自己的馬
                </span>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[12.5px] font-bold tabular-nums text-[#7a5a48]">
              <span>耐 {runner.stats.stamina}</span>
              <span>速 {runner.stats.speed}</span>
              <span>場 {runner.stats.track}</span>
              <span className="text-[#9333ea]">後追 {runner.chase}</span>
              <span className={runner.aptFactor > 1 ? "text-[#1d7a4c]" : runner.aptFactor < 1 ? "text-[#c22f35]" : undefined}>
                {runner.distAptLabel}・{runner.surfaceAptLabel}
                {runner.aptFactor !== 1 &&
                  ` ${runner.aptFactor > 1 ? "+" : ""}${Math.round((runner.aptFactor - 1) * 100)}%`}
              </span>
            </div>
          </div>
          <div className="flex shrink-0 flex-col gap-1.5">
            {(
              [
                ["win", "獨贏", runner.oddsWin],
                ["place", "複勝", runner.oddsPlace],
              ] as const
            ).map(([type, label, odds]) => {
              const active = selected && betType === type;
              return (
                <button
                  key={type}
                  type="button"
                  aria-label={`賭${runner.name}${label}，賠率${odds.toFixed(1)}倍`}
                  aria-pressed={active}
                  onClick={() => {
                    if (active) {
                      setBetIndex(null);
                    } else {
                      setBetIndex(index);
                      setBetType(type);
                    }
                  }}
                  className={`min-w-[86px] rounded-full px-2.5 py-1.5 text-[13px] font-black tabular-nums transition-transform active:scale-95 ${
                    active
                      ? "bg-gradient-to-b from-[#f2708f] to-[#e5484d] text-white shadow"
                      : "bg-black/[0.06] text-[#5b3a2e]"
                  }`}
                >
                  {label} {odds.toFixed(1)}倍
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  // Race animation: straight left-to-right, speed doubled again
  // 2026-12-20 (winner ~6.75s, last ~8.5s, skippable). Finish
  // time is proportional to
  // performance (fair version — no power curve amplifying the
  // gap); 速度型 starts fast, 耐力型 finishes strong.
  const raceLanes = useMemo(() => {
    if (!raceResult) return [];
    const maxPerf = Math.max(...raceResult.order.map((f) => f.perf));
    return [...raceResult.order]
      .sort((a, b) => a.cardIndex - b.cardIndex)
      .map((f) => {
        const finishMs = Math.min(
          8500,
          6750 * (maxPerf / Math.max(1, f.perf)),
        );
        const exponent = 1 + (f.stats.stamina - f.stats.speed) / 260;
        return { ...f, finishMs, exponent };
      });
  }, [raceResult]);

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-b from-[#8fd0ee] via-[#cdeffd] to-[#b5e3a8] text-[#4a2e20]">
      <div className="mx-auto flex h-full w-full max-w-[600px] flex-col px-3 pb-safe pt-2">
        {/* Header */}
        <div className="flex items-center gap-2">
          <h2 className="flex items-center gap-2 rounded-full bg-white/85 py-1.5 pl-3 pr-4 text-[17px] font-black shadow">
            <Flag size={17} className="text-[#1d7a4c]" aria-hidden />
            賽馬場
          </h2>
          <span className="ml-auto flex items-center gap-1.5 rounded-full bg-[#5b3a2e] px-3 py-1.5 text-[14px] font-black tabular-nums text-[#ffe9c9] shadow"
            aria-label={`持有 ${data.coins} 金幣`}>
            <Coins size={15} aria-hidden /> {data.coins.toLocaleString()}
          </span>
          <button type="button" aria-label="關閉賽馬場" onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/85 shadow transition-transform active:scale-95">
            <X size={18} aria-hidden />
          </button>
        </div>

        {/* Tabs */}
        <div className="mt-2.5 grid grid-cols-3 gap-1.5" role="tablist" aria-label="賽馬場分頁">
          {(
            [
              ["stable", horse ? "我的馬" : "領養小馬"],
              ["race", "賽事"],
              ["retired", "退休紀錄"],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id}
              aria-label={`${label}分頁`}
              onClick={() => setTab(id)}
              className={`min-h-[44px] rounded-3xl text-[15px] font-black shadow-sm transition-transform active:scale-[0.97] ${
                tab === id
                  ? "bg-gradient-to-b from-[#3fae6a] to-[#1d7a4c] text-white"
                  : "bg-white/75 text-[#5b3a2e]"
              }`}>
              {label}
            </button>
          ))}
        </div>

        {notice && (
          <p role="alert" className="mt-2 rounded-2xl bg-[#c2436b] px-3 py-2 text-center text-[14px] font-black text-white shadow">
            {notice}
          </p>
        )}

        <div className="mt-2.5 min-h-0 flex-1 overflow-y-auto pb-3">
          {tab === "stable" && !horse && (
            <div className="space-y-2.5">
              {hd.foals.map(foalCard)}
            </div>
          )}

          {tab === "stable" && horse && (
            <div className="space-y-2.5">
              <div className={PANEL}>
                <div className="rounded-[22px] bg-gradient-to-b from-[#bfe6f7] to-[#d8f3c8] px-3 py-3">
                  <HorseFigure coat={horse.coat} className="mx-auto h-auto w-[150px] max-w-full" />
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[19px] font-black">{horse.name}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[12px] font-black ${(TIER_STYLE[horse.tier] ?? TIER_STYLE.mid!).cls}`}>
                    {(TIER_STYLE[horse.tier] ?? TIER_STYLE.mid!).label}
                  </span>
                  <GradeBadge grade={horse.grade} />
                  <AptChips distAptLabel={horse.distAptLabel} surfaceAptLabel={horse.surfaceAptLabel} />
                  <span className="ml-auto text-[14px] font-black tabular-nums text-[#7a5a48]">
                    {horseReady
                      ? `出賽 ${horse.races}/${hd.maxRaces}・${horse.wins}勝・入賞${horse.top3}`
                      : `養成 ${horse.trainRound}/${hd.trainRounds} 回合`}
                  </span>
                </div>
                <div className="mt-2.5 space-y-1.5">
                  <StatBars stats={horse.stats} potential={horse.potential} />
                  <ChaseBar chase={horse.chase} chasePotential={horse.chasePotential} />
                </div>
                {horse.rankHistory.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5" aria-label="生涯名次">
                    {horse.rankHistory.map((rank, i) => (
                      <span key={i}
                        className={`flex h-7 w-7 items-center justify-center rounded-full text-[13px] font-black tabular-nums ${
                          rank === 1
                            ? "bg-gradient-to-b from-[#ffd94d] to-[#f0a81c] text-[#6b4a00]"
                            : rank <= 3
                              ? "bg-[#fde8e8] text-[#c22f35]"
                              : "bg-black/[0.06] text-[#7a6a5f]"
                        }`}>
                        {rank}
                      </span>
                    ))}
                    <span className="ml-1 text-[13px] font-bold tabular-nums text-[#7a5a48]">
                      累積獎金 {horse.prizeTotal.toLocaleString()}
                    </span>
                  </div>
                )}
              </div>

              {!horseReady && hd.ownCard && (
                <div className="flex flex-wrap items-center gap-1.5 rounded-[22px] bg-white/85 px-3.5 py-2.5 shadow-sm">
                  <Flag size={15} className="text-[#1d7a4c]" aria-hidden />
                  <span className="text-[14px] font-black tabular-nums">
                    下一場 {hd.ownCard.distance}m・{hd.ownCard.surface}・馬場{hd.ownCard.condition}
                  </span>
                  {(() => {
                    const own = hd.ownCard.runners.find((r) => r.own);
                    if (!own || own.aptFactor === 1) return null;
                    const pct = Math.round((own.aptFactor - 1) * 100);
                    return (
                      <span className={`rounded-full px-2 py-0.5 text-[12px] font-black ${
                        pct > 0 ? "bg-[#e6f4ea] text-[#1d7a4c]" : "bg-[#fde8e8] text-[#c22f35]"
                      }`}>
                        {pct > 0 ? `合拍加成 +${pct}%` : `不合扣減 ${pct}%`}
                      </span>
                    );
                  })()}
                </div>
              )}

              {!horseReady && (
                <div className={PANEL}>
                  <div className="flex items-center justify-between">
                    <span className="text-[16px] font-black">
                      第 {horse.trainRound + 1} 回合訓練
                    </span>
                    <span className={`rounded-full px-2.5 py-1 text-[13px] font-black tabular-nums ${
                      spentPoints === requiredPoints
                        ? "bg-[#e6f4ea] text-[#1d7a4c]"
                        : "bg-[#fff3d6] text-[#9a6a12]"
                    }`}>
                      剩 {requiredPoints - spentPoints} 點
                    </span>
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {STAT_ROWS.map(({ key, label, color }) => (
                      <div key={key} className="flex items-center gap-2">
                        <span className="w-10 text-[15px] font-black">{label}</span>
                        <span className="w-16 text-[13px] font-bold tabular-nums text-[#7a5a48]">
                          {horse.stats[key]}
                          {alloc[key] > 0 && (
                            <span style={{ color }}> +{alloc[key]}</span>
                          )}
                          <span className="text-[#b09a8a]">/{horse.potential[key]}</span>
                        </span>
                        <div className="ml-auto flex items-center gap-2">
                          <button type="button" aria-label={`${label}少一點`}
                            disabled={alloc[key] <= 0}
                            onClick={() => setAlloc({ ...alloc, [key]: alloc[key] - 1 })}
                            className="flex h-10 w-10 items-center justify-center rounded-full bg-black/[0.06] transition-transform active:scale-90 disabled:opacity-35">
                            <Minus size={18} aria-hidden />
                          </button>
                          <span className="w-7 text-center text-[17px] font-black tabular-nums">
                            {alloc[key]}
                          </span>
                          <button type="button" aria-label={`${label}多一點`}
                            disabled={alloc[key] >= headroom[key] || spentPoints >= requiredPoints}
                            onClick={() => setAlloc({ ...alloc, [key]: alloc[key] + 1 })}
                            className="flex h-10 w-10 items-center justify-center rounded-full text-white shadow transition-transform active:scale-90 disabled:opacity-35"
                            style={{ background: color }}>
                            <Plus size={18} aria-hidden />
                          </button>
                        </div>
                      </div>
                    ))}
                    <div className="flex items-center gap-2">
                      <span className="w-10 text-[15px] font-black">後追</span>
                      <span className="w-16 text-[13px] font-bold tabular-nums text-[#7a5a48]">
                        {horse.chase}
                        {alloc.chase > 0 && (
                          <span className="text-[#9333ea]"> +{alloc.chase}</span>
                        )}
                        <span className="text-[#b09a8a]">/{horse.chasePotential}</span>
                      </span>
                      <div className="ml-auto flex items-center gap-2">
                        <button type="button" aria-label="後追少一點"
                          disabled={alloc.chase <= 0}
                          onClick={() => setAlloc({ ...alloc, chase: alloc.chase - 1 })}
                          className="flex h-10 w-10 items-center justify-center rounded-full bg-black/[0.06] transition-transform active:scale-90 disabled:opacity-35">
                          <Minus size={18} aria-hidden />
                        </button>
                        <span className="w-7 text-center text-[17px] font-black tabular-nums">
                          {alloc.chase}
                        </span>
                        <button type="button" aria-label="後追多一點"
                          disabled={alloc.chase >= chaseHeadroomPoints || spentPoints >= requiredPoints}
                          onClick={() => setAlloc({ ...alloc, chase: alloc.chase + 1 })}
                          className="flex h-10 w-10 items-center justify-center rounded-full bg-[#9333ea] text-white shadow transition-transform active:scale-90 disabled:opacity-35">
                          <Plus size={18} aria-hidden />
                        </button>
                      </div>
                    </div>
                  </div>
                  <button type="button"
                    disabled={spentPoints !== requiredPoints || train.isPending}
                    aria-label={`開始第${horse.trainRound + 1}回合訓練`}
                    onClick={() => train.mutate()}
                    className={`${PRIMARY_BTN} mt-3.5 w-full bg-gradient-to-b from-[#f2708f] to-[#e5484d]`}>
                    <Sparkles size={17} aria-hidden />
                    {train.isPending ? "訓練中…" : "開始訓練"}
                  </button>
                </div>
              )}

              {horseReady && (
                <button type="button"
                  aria-label="去賽事出賽"
                  onClick={() => { setRaceKind("own"); setTab("race"); }}
                  className={`${PRIMARY_BTN} w-full bg-gradient-to-b from-[#f2708f] to-[#e5484d]`}>
                  <Flag size={17} aria-hidden /> 出賽去！
                </button>
              )}

              {!confirmRetire ? (
                <button type="button" aria-label="提前退休"
                  onClick={() => setConfirmRetire(true)}
                  className="w-full rounded-3xl bg-white/60 py-2.5 text-[13.5px] font-black text-[#7a5a48] transition-transform active:scale-[0.98]">
                  提前退休
                </button>
              ) : (
                <div className="flex gap-2">
                  <button type="button" aria-label="確定提前退休"
                    disabled={retire.isPending}
                    onClick={() => retire.mutate()}
                    className="min-h-[46px] flex-1 rounded-3xl bg-[#c2436b] text-[15px] font-black text-white shadow transition-transform active:scale-[0.97] disabled:opacity-45">
                    提前退休
                  </button>
                  <button type="button" aria-label="取消提前退休"
                    onClick={() => setConfirmRetire(false)}
                    className="min-h-[46px] flex-1 rounded-3xl bg-white/80 text-[15px] font-black text-[#5b3a2e] shadow-sm transition-transform active:scale-[0.97]">
                    再想想
                  </button>
                </div>
              )}
            </div>
          )}

          {tab === "race" && (
            <div className="space-y-2.5">
              <div className="flex gap-1.5" role="group" aria-label="賽事種類">
                <button type="button" aria-pressed={raceKind === "own"}
                  aria-label="我的馬出賽"
                  onClick={() => { setRaceKind("own"); setBetIndex(null); }}
                  className={`min-h-[46px] flex-1 rounded-3xl text-[15px] font-black shadow-sm transition-transform active:scale-[0.97] ${
                    raceKind === "own"
                      ? "bg-gradient-to-b from-[#f2708f] to-[#e5484d] text-white"
                      : "bg-white/75 text-[#5b3a2e]"
                  }`}>
                  我的馬出賽
                </button>
                <button type="button" aria-pressed={raceKind === "bet"}
                  aria-label="賭馬場次"
                  onClick={() => { setRaceKind("bet"); setBetIndex(null); }}
                  className={`min-h-[46px] flex-1 rounded-3xl text-[15px] font-black shadow-sm transition-transform active:scale-[0.97] ${
                    raceKind === "bet"
                      ? "bg-gradient-to-b from-[#f2708f] to-[#e5484d] text-white"
                      : "bg-white/75 text-[#5b3a2e]"
                  }`}>
                  賭馬場次
                </button>
                <button type="button" aria-label="賽馬規則說明"
                  onClick={() => setShowRules(true)}
                  className="flex min-h-[46px] shrink-0 items-center gap-1 rounded-3xl bg-[#5b3a2e] px-4 text-[15px] font-black text-white shadow-sm transition-transform active:scale-[0.97]">
                  <BookOpen size={16} aria-hidden /> 規則
                </button>
              </div>

              {raceKind === "own" && !horseReady && (
                <div className={`${PANEL} text-center`}>
                  <p className="text-[16px] font-black">
                    {horse
                      ? `「${horse.name}」養成 ${horse.trainRound}/${hd.trainRounds} 回合`
                      : "還沒有自己的馬"}
                  </p>
                  <button type="button" aria-label="去馬廄"
                    onClick={() => setTab("stable")}
                    className={`${PRIMARY_BTN} mx-auto mt-3 bg-gradient-to-b from-[#3fae6a] to-[#1d7a4c]`}>
                    {horse ? "繼續訓練" : "領養小馬"}
                  </button>
                </div>
              )}

              {card && (raceKind === "bet" || horseReady) && (
                <>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[#5b3a2e] px-3 py-1.5 text-[14px] font-black tabular-nums text-white shadow">
                      {card.distance}m
                    </span>
                    <span className="rounded-full bg-white/85 px-3 py-1.5 text-[14px] font-black shadow-sm">
                      {card.surface}
                    </span>
                    <span className="rounded-full bg-white/85 px-3 py-1.5 text-[14px] font-black shadow-sm">
                      馬場：{card.condition}
                    </span>
                    {raceKind === "own" && horse && (
                      <span className="ml-auto rounded-full bg-white/85 px-3 py-1.5 text-[13.5px] font-black tabular-nums shadow-sm">
                        第 {horse.races + 1}/{hd.maxRaces} 場
                      </span>
                    )}
                  </div>
                  {raceKind === "own" && (
                    <div className="flex flex-wrap gap-1.5" aria-label="名次獎金">
                      {hd.prizes.slice(0, 5).map((prize, i) => (
                        <span key={i} className="rounded-full bg-[#fff3d6] px-2.5 py-1 text-[12.5px] font-black tabular-nums text-[#9a6a12]">
                          第{i + 1}名 {prize}
                        </span>
                      ))}
                      <span className="rounded-full bg-white/70 px-2.5 py-1 text-[12.5px] font-black tabular-nums text-[#7a5a48]">
                        入場 {hd.entryFee}
                      </span>
                    </div>
                  )}
                  <div className="space-y-2">
                    {card.runners.map((runner, i) => runnerRow(runner, i))}
                  </div>
                  <div className={PANEL}>
                    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="下注金額">
                      {hd.betStakes.map((amount) => (
                        <button key={amount} type="button"
                          aria-label={`下注${amount}金幣`}
                          aria-pressed={stake === amount}
                          onClick={() => setStake(amount)}
                          className={`min-h-[42px] flex-1 rounded-full text-[15px] font-black tabular-nums transition-transform active:scale-95 ${
                            stake === amount
                              ? "bg-gradient-to-b from-[#7c3aed] to-[#4c1d95] text-white shadow"
                              : "bg-black/[0.06] text-[#5b3a2e]"
                          }`}>
                          {amount}
                        </button>
                      ))}
                    </div>
                    <button type="button" disabled={!canRun}
                      aria-label={
                        raceKind === "own"
                          ? `開跑，入場${hd.entryFee}金幣${betIndex !== null ? `加下注${stake}金幣` : ""}`
                          : betIndex === null
                            ? "先選一匹馬下注"
                            : `開跑，下注${stake}金幣`
                      }
                      onClick={() => runRace.mutate()}
                      className={`${PRIMARY_BTN} mt-3 w-full bg-gradient-to-b from-[#3fae6a] to-[#1d7a4c]`}>
                      <Flag size={18} aria-hidden />
                      {runRace.isPending
                        ? "開跑中…"
                        : raceKind === "bet" && betIndex === null
                          ? "先選一匹馬下注"
                          : data.coins < raceCost
                            ? "金幣不足"
                            : "開跑！"}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {tab === "retired" && (
            <div className="space-y-2.5">
              {hd.retired.length === 0 && (
                <div className={`${PANEL} text-center`}>
                  <Trophy size={30} className="mx-auto text-[#d9c9a8]" aria-hidden />
                  <p className="mt-2 text-[15px] font-black text-[#7a5a48]">
                    還沒有退休的馬
                  </p>
                </div>
              )}
              {hd.retired.map((r, i) => (
                <div key={`${r.name}-${i}`}
                  className={`rounded-[26px] p-4 shadow-[0_10px_28px_rgba(70,90,40,0.22)] ${
                    r.early
                      ? "bg-white/85"
                      : "bg-gradient-to-b from-[#fff6d8] to-[#ffe9a8]"
                  }`}>
                  <div className="flex items-center gap-3">
                    <div className="w-[76px] shrink-0">
                      <HorseFigure coat={r.coat} className="h-auto w-full" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[17px] font-black">{r.name}</span>
                        {r.early ? (
                          <span className="rounded-full bg-black/[0.07] px-2 py-0.5 text-[12px] font-black text-[#7a6a5f]">
                            提前退休
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 rounded-full bg-gradient-to-b from-[#ffd94d] to-[#f0a81c] px-2 py-0.5 text-[12px] font-black text-[#6b4a00]">
                            <Crown size={12} aria-hidden /> 榮譽退休
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[13.5px] font-bold tabular-nums text-[#7a5a48]">
                        出賽 {r.races} 場・{r.wins} 勝・入賞 {r.top3}・獎金 {r.prizeTotal.toLocaleString()}
                        {r.chase !== null && <>・後追 {r.chase}</>}
                      </p>
                      {r.rankHistory.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1" aria-label="生涯名次">
                          {r.rankHistory.map((rank, j) => (
                            <span key={j}
                              className={`flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-black tabular-nums ${
                                rank === 1
                                  ? "bg-gradient-to-b from-[#ffd94d] to-[#f0a81c] text-[#6b4a00]"
                                  : rank <= 3
                                    ? "bg-[#fde8e8] text-[#c22f35]"
                                    : "bg-black/[0.06] text-[#7a6a5f]"
                              }`}>
                              {rank}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Rules */}
      {showRules && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center p-3 pb-safe-offset-4 sm:items-center">
          <button type="button" aria-label="關閉規則"
            onClick={() => setShowRules(false)}
            className="absolute inset-0 bg-black/45" />
          <div role="dialog" aria-label="賽馬規則"
            className="bubble-in relative max-h-[86dvh] w-full max-w-md overflow-y-auto rounded-[30px] bg-white p-5 shadow-2xl">
            <p className="text-[18px] font-black text-[#4a2e20]">賽馬規則</p>
            <div className="mt-3 space-y-3 text-[14.5px] font-bold leading-relaxed text-[#5b3a2e]">
              <p>
                <span className="font-black text-[#c22f35]">下注</span>
                ：「我的馬出賽」和「賭馬場次」都能下注，任一匹馬都可以賭，不只賭自己的馬。
              </p>
              <p>
                <span className="font-black text-[#c22f35]">獨贏</span>
                ：猜第 1 名。賠率高，但比較難中。
                <br />
                <span className="font-black text-[#c22f35]">複勝</span>
                ：猜進前 3 名。賠率低，比較容易中。
              </p>
              <p>
                <span className="font-black text-[#c22f35]">注額與派彩</span>
                ：每注 {hd.betStakes.join("／")} 金幣，中了拿回「注額 × 賠率」（賠率寫在每匹馬的按鈕上）。賠率依各馬的耐力／速度／場地、後追和本場距離、馬場狀態計算，越被看好的馬賠率越低。賠率對距離／場地合拍加成與後追觸發機率的反映比實際影響保守一點——看準合拍的馬下注，長期投報率可到 +15% 左右（最佳策略也不超過約 +15%）；亂買的話長期約虧 5% 上下。賠率有算進天氣的不確定性，但不含本場實際的天氣增減（見下方「天氣」）。
              </p>
              <p>
                <span className="font-black text-[#c22f35]">勝負</span>
                ：三項素質加權決定——短距離速度重要、長距離耐力重要，馬場稍重／重時場地適應更重要，再加上當日狀態、天氣影響與後追觸發。對手與自己的馬接近同級，勝率接近公平，養成專精仍有優勢。
              </p>
              <p>
                <span className="font-black text-[#c22f35]">距離與場地是否合拍</span>
                ：每匹馬擅長的距離（短／中／長距離）和場地（草地／泥地）都標在馬身上。合拍時加成（強馬最大：距離 +9%、場地 +6%）；不合時扣減——距離差一級扣 10~12%、差兩級扣 16~20%、場地不合扣 10~15%，兩項都扣時總扣減最多 20%（強馬扣得最重）。真的影響勝負與賠率，NPC 馬也一樣。每打完一場就換場地，下一場的距離與場地會提前顯示，配點和下注前先看合不合拍。
              </p>
              <p>
                <span className="font-black text-[#9333ea]">後追</span>
                ：每匹馬都有後追（NPC 馬也有，數值寫在下注名單上）。比賽路程過半時，依機率觸發「後追」——後半程速度翻倍，數值越高越容易觸發，真的影響勝負，動畫裡過半後會明顯加速並標示「後追！」。越強的馬後追越容易觸發；訓練可加點後追，上限是該馬的後追潛力（弱馬成長空間最大）。賠率已計入後追觸發的期望值。
              </p>
              <p>
                <span className="font-black text-[#c22f35]">天氣</span>
                ：每場天氣（晴天／多雲／陰天／小雨／大雨／強風）和每匹馬的天氣影響（隨機 -10%~+10%）下注、進場前都不顯示，開跑後才揭曉，真的影響勝負。賠率有算進天氣的不確定性，但不含本場實際增減——開跑前誰都不知道，所以熱門馬也可能被天氣拖累、冷門馬可能被天氣推一把，獨贏沒那麼好猜了。
              </p>
              <p>
                <span className="font-black text-[#c22f35]">養成</span>
                ：領養弱 100／中 200／強 300 金幣（越強越貴、起始素質越高）。共 {hd.trainRounds} 回合，每回合 {hd.trainPoints} 點分配到耐力／速度／場地／後追（不超過潛力上限），每回合還有隨機事件，好壞各半：好事件 +2~5、壞事件 -2~4（共 97 則，含後追事件）。
              </p>
              <p>
                <span className="font-black text-[#c22f35]">出賽與退休</span>
                ：自己的馬出賽入場 {hd.entryFee} 金幣，獎金第 1 名 {hd.prizes[0]}／第 2 名 {hd.prizes[1]}／第 3 名 {hd.prizes[2]}／第 4 名 {hd.prizes[3]}／第 5 名 {hd.prizes[4]} 金幣。跑滿 {hd.maxRaces} 場強制榮譽退休，生涯紀錄會保留（退休紀錄只保留最新 10 筆），之後可以再領養新馬（也可以提前退休）。
              </p>
            </div>
            <button type="button" aria-label="關閉規則說明"
              onClick={() => setShowRules(false)}
              className={`${PRIMARY_BTN} mt-4 w-full bg-gradient-to-b from-[#f2708f] to-[#e5484d]`}>
              知道了
            </button>
          </div>
        </div>
      )}

      {/* Training event card */}
      {trainResult && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center p-3 pb-safe-offset-4 sm:items-center">
          <button type="button" aria-label="關閉訓練事件"
            onClick={() => setTrainResult(null)}
            className="absolute inset-0 bg-black/45" />
          <div role="dialog" aria-label="訓練事件"
            className="bubble-in relative w-full max-w-md rounded-[30px] bg-white p-5 shadow-2xl">
            <p className="text-[13px] font-black tabular-nums text-[#a07a68]">
              第 {trainResult.round}/{hd.trainRounds} 回合訓練
            </p>
            <p className="mt-1.5 text-[17px] font-bold leading-relaxed text-[#4a2e20]">
              {trainResult.event.text}
            </p>
            {/* One event, one stat change, no source label
                （主人定案）: the allocation the player just made
                is not repeated here. */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {trainResult.event.delta !== 0 && (
                <span className={`rounded-full px-2.5 py-1 text-[13px] font-black tabular-nums text-white ${
                  trainResult.event.delta > 0 ? "bg-[#22a06b]" : "bg-[#c2436b]"
                }`}>
                  {trainResult.event.stat === "chase"
                    ? "後追"
                    : STAT_ROWS.find((r) => r.key === trainResult.event.stat)?.label}
                  {trainResult.event.delta > 0 ? " +" : " "}
                  {trainResult.event.delta}
                </span>
              )}
            </div>
            <button type="button"
              aria-label={trainResult.trainingDone ? "養成完成，去出賽" : "繼續"}
              onClick={() => {
                const done = trainResult.trainingDone;
                setTrainResult(null);
                if (done) {
                  setRaceKind("own");
                  setTab("race");
                }
              }}
              className={`${PRIMARY_BTN} mt-4 w-full bg-gradient-to-b from-[#f2708f] to-[#e5484d]`}>
              {trainResult.trainingDone ? "養成完成，出賽去！" : "繼續"}
            </button>
          </div>
        </div>
      )}

      {/* Race animation + result */}
      {raceResult && racePhase === "running" && (
        <div className="fixed inset-0 z-[60] bg-gradient-to-b from-[#8fd0ee] via-[#cdeffd] to-[#9fd98f]">
          <div className="mx-auto flex h-full w-full max-w-[600px] flex-col px-3 pb-safe pt-3">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#5b3a2e] px-3 py-1.5 text-[14px] font-black tabular-nums text-white shadow">
                {raceResult.distance}m {raceResult.surface}・{raceResult.condition}
              </span>
              {(() => {
                const WeatherIcon =
                  WEATHER_ICON[raceResult.weatherId] ?? Sun;
                return (
                  <span className="flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 text-[14px] font-black shadow-sm"
                    aria-label={`本場天氣${raceResult.weather}`}>
                    <WeatherIcon size={16} className="text-[#2563a8]" aria-hidden />
                    {raceResult.weather}
                  </span>
                );
              })()}
              {racePhase === "running" && (
                <button type="button" aria-label="跳過比賽動畫" onClick={skipRace}
                  className="ml-auto rounded-full bg-white/85 px-4 py-1.5 text-[14px] font-black shadow transition-transform active:scale-95">
                  跳過
                </button>
              )}
            </div>

            {/* Racecourse scene (2026-12-20): grandstand backdrop,
                textured 草地/泥地 track with lane lines, start and
                finish posts and a foreground rail. Static paint
                only — horses still move by left/transform on the
                33ms clock, nothing here animates. */}
            <div className="relative mt-3 overflow-hidden rounded-[26px] shadow-[0_14px_34px_rgba(50,80,40,0.38)] ring-1 ring-black/15">
              <RacecourseStand weatherId={raceResult.weatherId} />
              <div className="relative px-1.5 pb-3 pt-1"
                style={trackSurfaceStyle(raceResult.surface, raceResult.condition)}>
                {/* inner rail under the ad boards */}
                <div className="pointer-events-none absolute inset-x-0 top-[3px] z-[7] h-[5px] bg-gradient-to-b from-white to-[#cfd8dc] shadow-[0_2px_3px_rgba(0,0,0,0.35)]" aria-hidden />
                {/* start line + post (aligned to the horses' start) */}
                <div className="pointer-events-none absolute bottom-2 top-2 z-[4] w-[4px] bg-white/90 shadow-[1px_0_2px_rgba(0,0,0,0.35)]"
                  style={{ left: "calc(2% + 24px)" }} aria-hidden />
                <div className="pointer-events-none absolute top-0 z-[8] flex flex-col items-center"
                  style={{ left: "calc(2% + 19px)" }} aria-hidden>
                  <span className="block h-0 w-0 border-y-[5px] border-l-[11px] border-y-transparent border-l-[#1d9e75]" />
                  <span className="block h-6 w-[5px] bg-[repeating-linear-gradient(180deg,#ffffff_0_6px,#1d9e75_6px_12px)] shadow" />
                </div>
                {/* finish line + post (aligned to the horses' finish) */}
                <div className="pointer-events-none absolute bottom-2 top-2 z-[4] w-[8px] opacity-95 shadow-[1px_0_3px_rgba(0,0,0,0.4)]"
                  style={{
                    left: "calc(78% + 20px)",
                    backgroundImage:
                      "repeating-conic-gradient(#222222 0% 25%, #ffffff 0% 50%)",
                    backgroundSize: "8px 8px",
                  }} aria-hidden />
                <div className="pointer-events-none absolute top-0 z-[8] flex flex-col items-center"
                  style={{ left: "calc(78% + 18px)" }} aria-hidden>
                  <span className="block h-0 w-0 border-y-[5px] border-l-[12px] border-y-transparent border-l-[#e5484d]" />
                  <span className="block h-7 w-[6px] bg-[repeating-linear-gradient(180deg,#ffffff_0_6px,#e5484d_6px_12px)] shadow" />
                </div>
                {/* sunlight + ground shade over the track */}
                <div className="pointer-events-none absolute inset-0 z-[5] bg-[radial-gradient(ellipse_75%_55%_at_16%_0%,rgba(255,255,220,0.20),transparent_62%),linear-gradient(180deg,transparent_72%,rgba(30,50,20,0.22))]" aria-hidden />
                {raceLanes.map((lane, laneIdx) => {
                  const t = raceT;
                  // 後追 triggered: first half at base speed
                  // (reaches halfway at 2/3 of its finish time),
                  // second half at double speed — a visible
                  // surge past halfway, matching the settlement.
                  const frac = Math.min(1, t / lane.finishMs);
                  const progress = lane.chaseTriggered
                    ? frac <= 2 / 3
                      ? 0.75 * frac
                      : 0.5 + 1.5 * (frac - 2 / 3)
                    : Math.pow(frac, lane.exponent);
                  return (
                    <div key={lane.cardIndex}
                      className={`relative h-[46px] border-b-2 border-white/75 shadow-[inset_0_-1px_0_rgba(0,0,0,0.18)] last:border-b-0 ${
                        laneIdx % 2 ? "bg-black/[0.05]" : "bg-white/[0.05]"
                      }`}>
                      <span className="absolute left-1 top-1 z-10 rounded-full bg-black/40 px-2 py-0.5 text-[11px] font-black tabular-nums text-white shadow-sm">
                        {lane.cardIndex + 1} {lane.name}
                        {lane.own ? " ★" : ""}{" "}
                        <span className={
                          lane.weatherPct > 0
                            ? "text-[#8ff0b3]"
                            : lane.weatherPct < 0
                              ? "text-[#ffb3b3]"
                              : undefined
                        }>
                          {weatherPctText(lane.weatherPct)}
                        </span>
                        {lane.chaseTriggered && progress >= 0.5 && (
                          <span className="ml-1 rounded-full bg-[#9333ea] px-1.5 py-px text-[10.5px] font-black text-white">
                            後追！
                          </span>
                        )}
                      </span>
                      <div className="absolute top-[4px] z-[6] w-[48px] will-change-transform"
                        style={{ left: `calc(2% + ${progress * 76}%)` }}>
                        <span className="absolute -bottom-0.5 left-1/2 h-2 w-9 -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.32),transparent_70%)]" aria-hidden />
                        <HorseFigure coat={lane.coat} gate={lane.cardIndex + 1}
                          className="relative h-auto w-full drop-shadow" />
                      </div>
                    </div>
                  );
                })}
                {/* foreground rail */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[15px]" aria-hidden>
                  <div className="absolute inset-x-0 top-0 h-[4px] bg-gradient-to-b from-white to-[#b9c6cc] shadow-[0_2px_3px_rgba(0,0,0,0.35)]" />
                  <div className="absolute inset-x-0 top-[8px] h-[3px] bg-gradient-to-b from-white/95 to-[#aebec5] shadow-[0_1px_2px_rgba(0,0,0,0.3)]" />
                  <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.95)_0_4px,transparent_4px_46px)] [mask-image:linear-gradient(180deg,black,black)]" />
                </div>
              </div>
            </div>

          </div>
        </div>
      )}
      {/* Settlement (2026-12-20, 主人「結算改滿版」): its own
          full-screen overlay instead of a panel squeezed under
          the track (which the shell's bottom bar cut off).
          Header and action buttons stay fixed, the 8-runner
          list scrolls between them, and the footer sits above
          the safe area. Numbers/badges unchanged: 後追 shows
          no % sign, weather keeps its %. */}
      {raceResult && racePhase === "done" && (
        <div role="dialog" aria-label="比賽結算"
          className="fixed inset-0 z-[70] bg-gradient-to-b from-[#8fd0ee] via-[#cdeffd] to-[#9fd98f] text-[#4a2e20]">
          <div className="mx-auto flex h-full w-full max-w-[600px] flex-col px-3 pb-safe-offset-4 pt-3">
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <h3 className="flex items-center gap-2 rounded-full bg-white/85 py-1.5 pl-3 pr-4 text-[17px] font-black shadow">
                <Trophy size={17} className="text-[#f0a81c]" aria-hidden />
                比賽結算
              </h3>
              <span className="rounded-full bg-[#5b3a2e] px-3 py-1.5 text-[13.5px] font-black tabular-nums text-white shadow">
                {raceResult.distance}m {raceResult.surface}・{raceResult.condition}
              </span>
              {(() => {
                const WeatherIcon =
                  WEATHER_ICON[raceResult.weatherId] ?? Sun;
                return (
                  <span className="flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 text-[13.5px] font-black shadow-sm"
                    aria-label={`本場天氣${raceResult.weather}`}>
                    <WeatherIcon size={16} className="text-[#2563a8]" aria-hidden />
                    {raceResult.weather}
                  </span>
                );
              })()}
            </div>

            <div className="mt-3 min-h-0 flex-1 overflow-y-auto pb-1">
              {raceResult.retiredNow && (
                <div className="bubble-in mb-2.5 rounded-[26px] bg-gradient-to-b from-[#fff6d8] to-[#ffe9a8] p-4 text-center shadow-[0_10px_28px_rgba(150,110,20,0.35)]">
                  <Crown size={34} className="mx-auto text-[#f0a81c]" aria-hidden />
                  <p className="mt-1 text-[20px] font-black text-[#6b4a00]">
                    榮譽退休
                  </p>
                  <p className="mt-1 text-[15px] font-bold leading-relaxed text-[#7a5a20]">
                    {raceResult.line}
                  </p>
                </div>
              )}
              <div className={PANEL}>
                <div className="space-y-1.5">
                  {raceResult.order.map((f) => (
                    <div key={f.cardIndex}
                      className={`flex min-h-[52px] items-center gap-2 rounded-2xl px-3 py-2 ${
                        f.own ? "bg-[#ffeef2]" : "bg-black/[0.04]"
                      }`}>
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[16px] font-black tabular-nums ${
                        f.rank === 1
                          ? "bg-gradient-to-b from-[#ffd94d] to-[#f0a81c] text-[#6b4a00]"
                          : f.rank <= 3
                            ? "bg-[#fde8e8] text-[#c22f35]"
                            : "bg-white text-[#7a6a5f]"
                      }`}>
                        {f.rank}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[16px] font-black">
                        {f.name}
                        {f.own && (
                          <span className="ml-1 text-[#e5484d]" aria-label="自己的馬">
                            ★
                          </span>
                        )}
                      </span>
                      {f.chaseTriggered ? (
                        <span className="shrink-0 rounded-full bg-[#9333ea] px-2.5 py-1 text-[12.5px] font-black tabular-nums text-white"
                          aria-label="後追觸發，後半程速度翻倍">
                          後追！
                        </span>
                      ) : (
                        <span className="shrink-0 rounded-full bg-[#f3e8fd] px-2.5 py-1 text-[12.5px] font-black tabular-nums text-[#9333ea]"
                          aria-label="後追未觸發">
                          後追
                        </span>
                      )}
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12.5px] font-black tabular-nums ${
                        f.weatherPct > 0
                          ? "bg-[#e6f4ea] text-[#1d7a4c]"
                          : f.weatherPct < 0
                            ? "bg-[#fde8e8] text-[#c22f35]"
                            : "bg-black/[0.06] text-[#7a6a5f]"
                      }`} aria-label={`天氣影響${weatherPctText(f.weatherPct)}`}>
                        天氣{weatherPctText(f.weatherPct)}
                      </span>
                      {raceResult.kind === "own" && f.own && raceResult.prize > 0 && (
                        <span className="shrink-0 text-[14px] font-black tabular-nums text-[#9a6a12]">
                          獎金 +{raceResult.prize}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
                <div className="mt-3.5 space-y-1.5 text-[15px] font-bold leading-relaxed tabular-nums text-[#5b3a2e]">
                  {raceResult.kind === "own" && (
                    <p>入場 -{raceResult.entryFee} 金幣{raceResult.prize > 0 ? `・獎金 +${raceResult.prize} 金幣` : ""}</p>
                  )}
                  {raceResult.bet && (
                    <p>
                      賭「{raceResult.bet.name}」
                      {raceResult.bet.type === "win" ? "獨贏" : "複勝"}
                      {raceResult.bet.odds.toFixed(1)}倍・下注 {raceResult.bet.stake}
                      {raceResult.bet.hit
                        ? `・中獎 +${raceResult.bet.payout} 金幣🎉`
                        : "・未中"}
                    </p>
                  )}
                  {!raceResult.retiredNow && (
                    <p className="text-[#7a5a48]">{raceResult.line}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 gap-2 pt-3">
              {raceResult.retiredNow ? (
                <button type="button" aria-label="去領養新馬"
                  onClick={() => { closeRaceResult(); setTab("stable"); }}
                  className={`${PRIMARY_BTN} min-h-[56px] flex-1 bg-gradient-to-b from-[#f2708f] to-[#e5484d]`}>
                  領養新馬
                </button>
              ) : (
                <button type="button" aria-label="下一場"
                  onClick={closeRaceResult}
                  className={`${PRIMARY_BTN} min-h-[56px] flex-1 bg-gradient-to-b from-[#3fae6a] to-[#1d7a4c]`}>
                  下一場
                </button>
              )}
              <button type="button" aria-label="回馬廄"
                onClick={() => { closeRaceResult(); setTab("stable"); }}
                className="min-h-[56px] flex-1 rounded-3xl bg-white/85 text-[16px] font-black text-[#5b3a2e] shadow-md transition-transform active:scale-[0.97]">
                回馬廄
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
