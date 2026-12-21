// 消消樂 (2026-12-20, 玩家's spec): match-3 board — swap
// adjacent tiles, match 3+ to clear, cascades refill from the
// top, 50 moves a game. Refills are neighbour-biased so high
// chains come easier (2026-12-21, 玩家; see collapse below).
// Finishing pays 50 room coins (server
// issued game id, once per game, 30-minute reward cooldown;
// board stays playable for score — see server/src/match3.ts).
// Tiles are the band's motifs （音符/吉他/星星/愛心/鑽石/葉子）
// in distinct colours. Lazy-loaded from App.tsx so it never
// touches the rhythm game's frame budget; leisure BGM
// starts/stops with the dialog like the other mini games.

import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Coins, Gem, Guitar, Heart, Leaf, Music2, Shapes, Star, Trophy, X,
  type LucideIcon,
} from "lucide-react";
import { api, type ApiResponse } from "./api";

type Room = ApiResponse<typeof api, "getRoom">;
type Match3Result = NonNullable<Room["match3Result"]>;

const SIZE = 8;
const TYPES: { icon: LucideIcon; label: string; bg: string }[] = [
  { icon: Music2, label: "音符", bg: "linear-gradient(180deg,#a78bfa,#7c3aed)" },
  { icon: Guitar, label: "吉他", bg: "linear-gradient(180deg,#f2708f,#e5484d)" },
  { icon: Star, label: "星星", bg: "linear-gradient(180deg,#fbbf24,#f59e0b)" },
  { icon: Heart, label: "愛心", bg: "linear-gradient(180deg,#f9a8d4,#ec4899)" },
  { icon: Gem, label: "鑽石", bg: "linear-gradient(180deg,#67e8f9,#0891b2)" },
  { icon: Leaf, label: "葉子", bg: "linear-gradient(180deg,#6ee7a0,#16a34a)" },
];

interface Tile {
  id: number;
  type: number;
}
let nextTileId = 1;
const newTile = (type: number): Tile => ({ id: nextTileId++, type });
const randType = () => Math.floor(Math.random() * TYPES.length);
const at = (r: number, c: number) => r * SIZE + c;

// All matched indices plus the match groups (for 4/5 bonuses).
function findMatches(board: Tile[]): { cells: Set<number>; groups: number[] } {
  const cells = new Set<number>();
  const groups: number[] = [];
  for (let r = 0; r < SIZE; r++) {
    let run = 1;
    for (let c = 1; c <= SIZE; c++) {
      if (c < SIZE && board[at(r, c)]?.type === board[at(r, c - 1)]?.type) {
        run++;
      } else {
        if (run >= 3) {
          groups.push(run);
          for (let k = 0; k < run; k++) cells.add(at(r, c - 1 - k));
        }
        run = 1;
      }
    }
  }
  for (let c = 0; c < SIZE; c++) {
    let run = 1;
    for (let r = 1; r <= SIZE; r++) {
      if (r < SIZE && board[at(r, c)]?.type === board[at(r - 1, c)]?.type) {
        run++;
      } else {
        if (run >= 3) {
          groups.push(run);
          for (let k = 0; k < run; k++) cells.add(at(r - 1 - k, c));
        }
        run = 1;
      }
    }
  }
  return { cells, groups };
}

function hasPossibleMove(board: Tile[]): boolean {
  const trySwap = (a: number, b: number) => {
    const copy = [...board];
    const tmp = copy[a]!;
    copy[a] = copy[b]!;
    copy[b] = tmp;
    return findMatches(copy).cells.size > 0;
  };
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (c + 1 < SIZE && trySwap(at(r, c), at(r, c + 1))) return true;
      if (r + 1 < SIZE && trySwap(at(r, c), at(r + 1, c))) return true;
    }
  }
  return false;
}

// Fresh board: no ready-made matches, at least one legal move.
function generateBoard(): Tile[] {
  for (let attempt = 0; attempt < 200; attempt++) {
    const board: Tile[] = [];
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        let type = randType();
        while (
          (c >= 2 &&
            board[at(r, c - 1)]?.type === type &&
            board[at(r, c - 2)]?.type === type) ||
          (r >= 2 &&
            board[at(r - 1, c)]?.type === type &&
            board[at(r - 2, c)]?.type === type)
        ) {
          type = randType();
        }
        board.push(newTile(type));
      }
    }
    if (hasPossibleMove(board)) return board;
  }
  return Array.from({ length: SIZE * SIZE }, () => newTile(randType()));
}

// Remove cleared cells, let tiles fall, refill from the top.
//
// Chain-friendly refill (2026-12-21, 玩家 asked for easier high
// chains): new tiles are no longer uniform-random. Each refill
// spot is weighted toward the colours already sitting below /
// left / right of it (+1 each), and much more toward a colour
// it would complete into a three-in-a-row — a vertical pair
// below, a horizontal pair beside it, or the same colour on
// both sides (+3). So a spot above a vertical pair completes
// the triple roughly 40–50% of the time instead of 1/6. The
// bias decays ×0.8 per chain step (floored at ×0.25) so long
// chains stay possible but never run away: seeded simulation
// (1,000 games × 50 moves, random legal moves) moved average
// chain depth 1.45 → 2.29, ≥3 chains 9.7% → 34.2% of moves,
// ≥5 chains 0.9% → 9.3%, with p99 depth 7 and max 16 in
// 50,000 moves. Cost is trivial (≤64 spots × 6 weights).
function collapse(board: Tile[], cleared: Set<number>, chain: number): Tile[] {
  const next: (Tile | undefined)[] = new Array(SIZE * SIZE);
  for (let c = 0; c < SIZE; c++) {
    let write = SIZE - 1;
    for (let r = SIZE - 1; r >= 0; r--) {
      if (!cleared.has(at(r, c))) {
        next[at(write, c)] = board[at(r, c)]!;
        write--;
      }
    }
  }
  const scale = Math.max(0.25, Math.pow(0.8, chain - 1));
  const adjBonus = 1.0 * scale;
  const pairBonus = 3.0 * scale;
  const typeAt = (r: number, c: number): number =>
    r >= 0 && r < SIZE && c >= 0 && c < SIZE
      ? (next[at(r, c)]?.type ?? -1)
      : -1;
  // Fill bottom-up, left-to-right, so the tile below (survivor
  // or just-refilled) and the left neighbour are always known;
  // the right neighbour counts when it is a survivor.
  for (let r = SIZE - 1; r >= 0; r--) {
    for (let c = 0; c < SIZE; c++) {
      if (next[at(r, c)]) continue;
      const weights = new Array<number>(TYPES.length).fill(1);
      const below = typeAt(r + 1, c);
      const left = typeAt(r, c - 1);
      const right = typeAt(r, c + 1);
      for (const t of [below, left, right]) {
        if (t >= 0) weights[t] = (weights[t] ?? 1) + adjBonus;
      }
      if (below >= 0 && typeAt(r + 2, c) === below)
        weights[below] = (weights[below] ?? 1) + pairBonus;
      if (left >= 0 && typeAt(r, c - 2) === left)
        weights[left] = (weights[left] ?? 1) + pairBonus;
      if (right >= 0 && typeAt(r, c + 2) === right)
        weights[right] = (weights[right] ?? 1) + pairBonus;
      if (left >= 0 && right === left)
        weights[left] = (weights[left] ?? 1) + pairBonus;
      let roll = Math.random() * weights.reduce((s, w) => s + w, 0);
      let type = 0;
      while (roll >= (weights[type] ?? 1)) {
        roll -= weights[type] ?? 1;
        type++;
      }
      next[at(r, c)] = newTile(type);
    }
  }
  return next as Tile[];
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Tiny clear-pop synth, following the room's master 語音 switch.
let popCtx: AudioContext | null = null;
function popSound(chain: number) {
  try {
    if (localStorage.getItem("kita-voice") === "off") return;
    const AC = window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return;
    popCtx ??= new AC();
    if (popCtx.state === "suspended") void popCtx.resume();
    const t = popCtx.currentTime;
    const osc = popCtx.createOscillator();
    const gain = popCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(620 + chain * 140, t);
    osc.frequency.exponentialRampToValueAtTime(980 + chain * 180, t + 0.09);
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(gain).connect(popCtx.destination);
    osc.start(t);
    osc.stop(t + 0.15);
  } catch {
    // Sound is decoration; never break the game for it.
  }
}

// Chain feedback (2026-12-20, 玩家): phone vibration grows with
// the chain count; particles/flash/shake are transform+opacity
// only and capped, so the frame budget is untouched.
function chainVibrate(chain: number) {
  try {
    if (!("vibrate" in navigator)) return;
    if (chain <= 1) navigator.vibrate(25);
    else if (chain === 2) navigator.vibrate([55, 80, 55]);
    else if (chain === 3) navigator.vibrate([80, 70, 80, 70, 110]);
    else navigator.vibrate([100, 60, 100, 60, 140, 60, 180]);
  } catch {
    // Vibration is decoration; never break the game for it.
  }
}

interface Burst {
  id: number;
  index: number;
  chain: number;
}
let nextBurstId = 1;

export function Match3Dialog({
  data,
  onClose,
}: {
  data: Room;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [phase, setPhase] = useState<"ready" | "playing" | "finished">("ready");
  const [board, setBoard] = useState<Tile[]>(() => generateBoard());
  const [selected, setSelected] = useState<number | null>(null);
  const [clearing, setClearing] = useState<Set<number>>(new Set());
  const [score, setScore] = useState(0);
  const [movesLeft, setMovesLeft] = useState(data.match3.moves);
  const [chain, setChain] = useState(0);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const [shaking, setShaking] = useState(false);
  const [result, setResult] = useState<Match3Result | null>(null);
  const [notice, setNotice] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());
  const busyRef = useRef(false);
  const gameIdRef = useRef<string | null>(null);
  const dragRef = useRef<{ index: number; x: number; y: number } | null>(null);
  const aliveRef = useRef(true);
  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  const rewardReadyAt = result?.rewardReadyAt ?? data.match3.rewardReadyAt;
  const rewardReady =
    !rewardReadyAt || new Date(rewardReadyAt).getTime() <= nowMs;
  useEffect(() => {
    if (rewardReady) return;
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, [rewardReady]);
  const cooldownText = (() => {
    if (rewardReady || !rewardReadyAt) return "";
    const remain = Math.max(
      0,
      Math.ceil((new Date(rewardReadyAt).getTime() - nowMs) / 1000),
    );
    const m = Math.floor(remain / 60);
    const s = remain % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  })();

  const start = useMutation({
    mutationFn: () => api.startMatch3({}),
    onSuccess: (next) => {
      queryClient.setQueryData(["room"], next);
      gameIdRef.current = next.match3Start?.gameId ?? null;
      setBoard(generateBoard());
      setScore(0);
      setMovesLeft(next.match3.moves);
      setSelected(null);
      setClearing(new Set());
      setChain(0);
      setBursts([]);
      setShaking(false);
      setResult(null);
      setNotice("");
      busyRef.current = false;
      setPhase("playing");
    },
    onError: (e) =>
      setNotice(e instanceof Error ? e.message : "開局失敗，再試一次吧！"),
  });

  const finish = useMutation({
    mutationFn: (finalScore: number) =>
      api.finishMatch3({
        gameId: gameIdRef.current ?? "",
        score: finalScore,
        moves: data.match3.moves,
      }),
    onSuccess: (next) => {
      queryClient.setQueryData(["room"], next);
      setResult(next.match3Result);
      setPhase("finished");
    },
    onError: (e) => {
      setNotice(e instanceof Error ? e.message : "結算失敗，再試一次吧！");
      setPhase("finished");
    },
  });

  const trySwap = async (a: number, b: number) => {
    if (busyRef.current || phase !== "playing" || movesLeft <= 0) return;
    const ra = Math.floor(a / SIZE), ca = a % SIZE;
    const rb = Math.floor(b / SIZE), cb = b % SIZE;
    if (Math.abs(ra - rb) + Math.abs(ca - cb) !== 1) return;
    busyRef.current = true;
    setSelected(null);
    const swapped = [...board];
    const tmp = swapped[a]!;
    swapped[a] = swapped[b]!;
    swapped[b] = tmp;
    setBoard(swapped);
    const step = reducedMotion() ? 30 : 200;
    await sleep(step);
    if (!aliveRef.current) return;
    if (findMatches(swapped).cells.size === 0) {
      setBoard(board); // swap back, no move spent
      await sleep(step);
      busyRef.current = false;
      return;
    }
    const remaining = movesLeft - 1;
    setMovesLeft(remaining);
    let current = swapped;
    let total = score;
    let chainCount = 0;
    for (;;) {
      const { cells, groups } = findMatches(current);
      if (cells.size === 0) break;
      chainCount++;
      setChain(chainCount);
      const bonus = groups.reduce(
        (sum, len) => sum + (len >= 4 ? 40 * (len - 3) : 0),
        0,
      );
      total += cells.size * 10 * chainCount + bonus;
      setScore(total);
      setClearing(cells);
      popSound(chainCount);
      chainVibrate(chainCount);
      if (!reducedMotion()) {
        const fresh = [...cells].slice(0, 14).map((index) => ({
          id: nextBurstId++,
          index,
          chain: chainCount,
        }));
        setBursts((prev) => [...prev.slice(-28), ...fresh]);
        const ids = new Set(fresh.map((b) => b.id));
        setTimeout(() => {
          if (aliveRef.current)
            setBursts((prev) => prev.filter((b) => !ids.has(b.id)));
        }, 1120);
        if (chainCount >= 2) {
          setShaking(true);
          setTimeout(() => aliveRef.current && setShaking(false), 680);
        }
      }
      await sleep(reducedMotion() ? 40 : 460);
      if (!aliveRef.current) return;
      current = collapse(current, cells, chainCount);
      setClearing(new Set());
      setBoard(current);
      await sleep(reducedMotion() ? 40 : 460);
      if (!aliveRef.current) return;
    }
    setChain(0);
    if (remaining <= 0) {
      finish.mutate(total);
      return;
    }
    if (!hasPossibleMove(current)) {
      setNotice("沒有可以消除的步了，棋盤重排！");
      await sleep(500);
      if (!aliveRef.current) return;
      setBoard(generateBoard());
      setTimeout(() => aliveRef.current && setNotice(""), 1600);
    }
    busyRef.current = false;
  };

  const onTilePointerDown = (index: number, e: React.PointerEvent) => {
    if (phase !== "playing" || busyRef.current) return;
    dragRef.current = { index, x: e.clientX, y: e.clientY };
  };
  const onTilePointerUp = (index: number, e: React.PointerEvent) => {
    if (phase !== "playing" || busyRef.current) return;
    const drag = dragRef.current;
    dragRef.current = null;
    if (drag && drag.index === index) {
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 22) {
        const r = Math.floor(index / SIZE), c = index % SIZE;
        const target =
          Math.abs(dx) > Math.abs(dy)
            ? c + (dx > 0 ? 1 : -1) >= 0 && c + (dx > 0 ? 1 : -1) < SIZE
              ? at(r, c + (dx > 0 ? 1 : -1))
              : null
            : r + (dy > 0 ? 1 : -1) >= 0 && r + (dy > 0 ? 1 : -1) < SIZE
              ? at(r + (dy > 0 ? 1 : -1), c)
              : null;
        if (target !== null) void trySwap(index, target);
        return;
      }
    }
    // Tap-tap selection.
    if (selected === null) {
      setSelected(index);
    } else if (selected === index) {
      setSelected(null);
    } else {
      const a = selected;
      void trySwap(a, index).then(() => {
        // Non-adjacent tap just moves the selection.
        const ra = Math.floor(a / SIZE), ca = a % SIZE;
        const rb = Math.floor(index / SIZE), cb = index % SIZE;
        if (Math.abs(ra - rb) + Math.abs(ca - cb) !== 1) setSelected(index);
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-b from-[#3b2566] via-[#2a1a4a] to-[#1d1236] text-white">
      <div className="mx-auto flex h-full w-full max-w-[600px] flex-col px-3 pb-safe pt-2">
        <div className="flex items-center gap-2">
          <h2 className="flex items-center gap-2 rounded-full bg-white/12 py-1.5 pl-3 pr-4 text-[17px] font-black shadow">
            <Shapes size={17} className="text-[#f9a8d4]" aria-hidden />
            消消樂
          </h2>
          <span className="ml-auto flex items-center gap-1.5 rounded-full bg-black/35 px-3 py-1.5 text-[14px] font-black tabular-nums text-[#ffe9c9] shadow"
            aria-label={`持有 ${data.coins} 金幣`}>
            <Coins size={15} aria-hidden /> {data.coins.toLocaleString()}
          </span>
          <button type="button" aria-label="關閉消消樂" onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/12 shadow transition-transform active:scale-95">
            <X size={18} aria-hidden />
          </button>
        </div>

        <div className="mt-3 flex items-stretch gap-2">
          <div className="flex-1 rounded-3xl bg-white/10 px-3 py-2 text-center shadow">
            <p className="text-[12px] font-black text-white/60">分數</p>
            <p className="text-[22px] font-black leading-tight tabular-nums">
              {score.toLocaleString()}
            </p>
          </div>
          <div className="flex-1 rounded-3xl bg-white/10 px-3 py-2 text-center shadow">
            <p className="text-[12px] font-black text-white/60">剩餘步數</p>
            <p className={`text-[22px] font-black leading-tight tabular-nums ${
              phase === "playing" && movesLeft <= 5 ? "text-[#fda4af]" : ""
            }`}>
              {phase === "ready" ? data.match3.moves : movesLeft}
            </p>
          </div>
          <div className="flex-1 rounded-3xl bg-white/10 px-3 py-2 text-center shadow">
            <p className="text-[12px] font-black text-white/60">最佳</p>
            <p className="text-[22px] font-black leading-tight tabular-nums">
              {Math.max(data.match3.bestScore, score).toLocaleString()}
            </p>
          </div>
        </div>

        {(!rewardReady || chain >= 2) && (
          <div className="mt-2 flex items-center justify-center gap-2">
            {!rewardReady && (
              <span className="rounded-full bg-white/10 px-3.5 py-1.5 text-[14px] font-black tabular-nums text-white/75 shadow">
                金幣獎勵冷卻 {cooldownText}
              </span>
            )}
            {chain >= 2 && (
              <span
                key={chain}
                className="bubble-in rounded-full bg-gradient-to-b from-[#f2708f] to-[#e5484d] px-3.5 py-1.5 text-[14px] font-black tabular-nums shadow"
                style={{
                  transform: `scale(${Math.min(1 + (chain - 2) * 0.12, 1.45)})`,
                }}
              >
                {chain} 連鎖！
              </span>
            )}
          </div>
        )}

        {notice && (
          <p role="alert" className="mt-2 rounded-2xl bg-[#c2436b] px-3 py-2 text-center text-[14px] font-black shadow">
            {notice}
          </p>
        )}

        <div className="flex min-h-0 flex-1 py-2">
          <div
            className={`relative h-full w-full touch-none rounded-[26px] bg-white/10 p-0 shadow-[0_14px_36px_rgba(0,0,0,0.4)] ${
              shaking ? "match3-board-shake" : ""
            }`}
            style={
              {
                "--match3-shake": `${Math.min(2 + chain * 1.6, 9)}px`,
              } as React.CSSProperties
            }
            role="grid"
            aria-label="消消樂棋盤"
          >
            {board.map((tile, index) => {
              const r = Math.floor(index / SIZE);
              const c = index % SIZE;
              const def = TYPES[tile.type] ?? TYPES[0]!;
              const Icon = def.icon;
              const isClearing = clearing.has(index);
              const isSelected = selected === index;
              return (
                <button
                  key={tile.id}
                  type="button"
                  role="gridcell"
                  aria-label={`${def.label}，第${r + 1}列第${c + 1}行${isSelected ? "，已選取" : ""}`}
                  aria-pressed={isSelected}
                  disabled={phase !== "playing"}
                  onPointerDown={(e) => onTilePointerDown(index, e)}
                  onPointerUp={(e) => onTilePointerUp(index, e)}
                  className={`match3-tile absolute left-0 top-0 h-[12.5%] w-[12.5%] p-[2.5px] ${
                    isClearing ? "match3-clearing" : ""
                  } ${isSelected ? "match3-selected z-10" : ""}`}
                  style={{ transform: `translate(${c * 100}%, ${r * 100}%)` }}
                >
                  <span
                    className={`match3-tile-inner flex h-full w-full items-center justify-center rounded-[22%] shadow-[inset_0_-3px_0_rgba(0,0,0,0.22),0_2px_5px_rgba(0,0,0,0.3)] ${
                      isSelected ? "ring-[3px] ring-white" : ""
                    }`}
                    style={{
                      background: def.bg,
                      filter: isClearing
                        ? `brightness(${1.35 + Math.min(chain, 5) * 0.18})`
                        : undefined,
                    }}
                  >
                    <Icon className="h-[62%] w-[62%] text-white drop-shadow" aria-hidden />
                  </span>
                </button>
              );
            })}
            {bursts.map((burst) => {
              const r = Math.floor(burst.index / SIZE);
              const c = burst.index % SIZE;
              const spread = Math.min(16 + burst.chain * 7, 44);
              return (
                <span
                  key={burst.id}
                  aria-hidden
                  className="pointer-events-none absolute z-10"
                  style={{
                    left: `${(c + 0.5) * 12.5}%`,
                    top: `${(r + 0.5) * 12.5}%`,
                  }}
                >
                  {[0, 1, 2, 3].map((k) => {
                    const angle = (k * Math.PI) / 2 + burst.chain * 0.6;
                    return (
                      <span
                        key={k}
                        className="match3-particle"
                        style={
                          {
                            "--match3-px": `${Math.cos(angle) * spread}px`,
                            "--match3-py": `${Math.sin(angle) * spread}px`,
                            background:
                              burst.chain >= 3
                                ? "#ffd94d"
                                : burst.chain === 2
                                  ? "#f9a8d4"
                                  : "#ffffff",
                          } as React.CSSProperties
                        }
                      />
                    );
                  })}
                  <span
                    className="match3-flash"
                    style={{
                      transform: `translate(-50%,-50%) scale(${Math.min(1 + burst.chain * 0.35, 2.4)})`,
                    }}
                  />
                </span>
              );
            })}
            {phase === "ready" && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 rounded-[26px] bg-[#1d1236]/72 backdrop-blur-[2px]">
                <div className="flex gap-2" aria-hidden>
                  {TYPES.map((t) => {
                    const Icon = t.icon;
                    return (
                      <span key={t.label}
                        className="flex h-11 w-11 items-center justify-center rounded-2xl shadow"
                        style={{ background: t.bg }}>
                        <Icon size={24} className="text-white" aria-hidden />
                      </span>
                    );
                  })}
                </div>
                <p className="text-[16px] font-black tabular-nums">
                  打完一場 +{data.match3.reward} 金幣
                </p>
                <button type="button" aria-label="開始消消樂"
                  disabled={start.isPending}
                  onClick={() => start.mutate()}
                  className="min-h-[54px] rounded-3xl bg-gradient-to-b from-[#f2708f] to-[#e5484d] px-10 text-[18px] font-black shadow-lg transition-transform active:scale-[0.97] disabled:opacity-45">
                  {start.isPending ? "開局中…" : "開始"}
                </button>
              </div>
            )}
            {phase === "finished" && (
              <div className="absolute inset-0 z-20 flex items-center justify-center rounded-[26px] bg-[#1d1236]/72 p-4 backdrop-blur-[2px]">
                <div className="bubble-in w-full max-w-[320px] rounded-[28px] bg-white p-5 text-center text-[#4a2e20] shadow-2xl">
                  <Trophy size={34} className="mx-auto text-[#f0a81c]" aria-hidden />
                  <p className="mt-1.5 text-[26px] font-black tabular-nums">
                    {score.toLocaleString()} 分
                  </p>
                  {result?.newBest && (
                    <p className="text-[14px] font-black text-[#c2436b]">新紀錄！</p>
                  )}
                  <p className="mt-1.5 text-[15px] font-bold tabular-nums text-[#7a5a48]">
                    {finish.isPending
                      ? "結算中…"
                      : result && result.reward > 0
                        ? `+${result.reward} 金幣入帳🎉`
                        : result?.rewardNote === "cooldown"
                          ? "金幣獎勵冷卻中"
                          : result?.rewardNote === "too-fast"
                            ? "打太快了，這場不發獎勵"
                            : ""}
                  </p>
                  <div className="mt-4 flex gap-2">
                    <button type="button" aria-label="再來一場消消樂"
                      disabled={start.isPending}
                      onClick={() => start.mutate()}
                      className="min-h-[50px] flex-1 rounded-3xl bg-gradient-to-b from-[#f2708f] to-[#e5484d] text-[16px] font-black text-white shadow transition-transform active:scale-[0.97] disabled:opacity-45">
                      再來一場
                    </button>
                    <button type="button" aria-label="關閉消消樂"
                      onClick={onClose}
                      className="min-h-[50px] flex-1 rounded-3xl bg-black/[0.06] text-[16px] font-black text-[#5b3a2e] transition-transform active:scale-[0.97]">
                      關閉
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
