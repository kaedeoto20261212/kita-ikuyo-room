// 日麻館 (2026-12-15): four band members play tonpuu-sen riichi
// mahjong. 玩家 picks which member to play on entry; the other
// three are AI. AI always moves at the fast pace (the 普通/快速
// toggle was removed 2026-12-15 at 玩家's request); call prompts
// wait for the player with no timer. Coin economy (2026-12-15):
// the selection screen shows just 「入場100金幣」; starting a
// match charges 100 room coins server-side (startMahjong, short
// 「金幣不足」 prompt when short), and finishing the match pays
// by the picked character's final rank — 300/200/150/1 — exactly
// once per paid match id (finishMahjong). Closing mid-match
// keeps the fee and pays nothing. Rules live in
// mahjongEngine.ts / mahjongGame.ts and are covered by
// mahjongEngine.test.ts; the economy in server/src/mahjong.ts.

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { api, type ApiResponse } from "./api";

type Room = ApiResponse<typeof api, "getRoom">;
import {
  doraFromIndicator,
  tileName,
  WIND_NAMES,
  type Meld,
} from "./mahjongEngine";
import {
  advanceAi,
  characterOf,
  humanCall,
  humanDiscard,
  humanKan,
  humanKyuushu,
  humanTsumo,
  nextHand,
  playerOptions,
  seatWindOf,
  shortNameOf,
  startMatch,
  PLAYER_NAMES,
  PLAYER_SHORT,
  type GameState,
} from "./mahjongGame";
// All four avatars share the same 2D anime style (member-kita was
// generated 2026-12-15 to match the other three; the clay-doll
// kita.webp stays the room's main character only).
import kitaImg from "./assets/member-kita.webp";
import bocchiImg from "./assets/member-bocchi.webp";
import nijikaImg from "./assets/member-nijika.webp";
import ryoImg from "./assets/member-ryo.webp";

// Indexed by character (0 喜多 / 1 虹夏 / 2 涼 / 3 一里), not seat.
const AVATARS = [kitaImg, nijikaImg, ryoImg, bocchiImg];
const NUM_KANJI = ["一", "二", "三", "四", "五", "六", "七", "八", "九"];
const HONOR_CHARS = ["東", "南", "西", "北", "白", "發", "中"];

// ---------------------------------------------------------------------
// Tile face (SVG, scales to any size)
// ---------------------------------------------------------------------

const PIN_LAYOUTS: Record<number, [number, number][]> = {
  1: [[15, 21]],
  2: [[15, 12], [15, 30]],
  3: [[9, 10], [15, 21], [21, 32]],
  4: [[9, 12], [21, 12], [9, 30], [21, 30]],
  5: [[9, 11], [21, 11], [15, 21], [9, 31], [21, 31]],
  6: [[9, 10], [21, 10], [9, 21], [21, 21], [9, 32], [21, 32]],
  7: [[8, 9], [15, 12], [22, 15], [9, 25], [21, 25], [9, 34], [21, 34]],
  8: [[9, 8], [21, 8], [9, 16], [21, 16], [9, 26], [21, 26], [9, 34], [21, 34]],
  9: [[8, 10], [15, 10], [22, 10], [8, 21], [15, 21], [22, 21], [8, 32], [15, 32], [22, 32]],
};
const PIN_COLORS = ["#2563eb", "#dc2626", "#16a34a"];

const SOU_LAYOUTS: Record<number, [number, number][]> = {
  2: [[15, 12], [15, 30]],
  3: [[15, 9], [9, 27], [21, 27]],
  4: [[9, 12], [21, 12], [9, 30], [21, 30]],
  5: [[9, 11], [21, 11], [15, 21], [9, 31], [21, 31]],
  6: [[9, 10], [21, 10], [9, 21], [21, 21], [9, 32], [21, 32]],
  7: [[15, 8], [9, 19], [21, 19], [9, 27], [21, 27], [9, 35], [21, 35]],
  8: [[9, 9], [21, 9], [9, 17], [21, 17], [9, 26], [21, 26], [9, 34], [21, 34]],
  9: [[8, 10], [15, 10], [22, 10], [8, 21], [15, 21], [22, 21], [8, 32], [15, 32], [22, 32]],
};

function TileFace({ tile }: { tile: number }) {
  if (tile < 9) {
    return (
      <svg viewBox="0 0 30 42" className="h-full w-full" aria-hidden>
        <text x="15" y="17" textAnchor="middle" fontSize="15" fontWeight="700" fill="#1e3a8a" fontFamily="serif">
          {NUM_KANJI[tile]}
        </text>
        <text x="15" y="36" textAnchor="middle" fontSize="16" fontWeight="700" fill="#b91c1c" fontFamily="serif">
          萬
        </text>
      </svg>
    );
  }
  if (tile < 18) {
    const n = tile - 8;
    const dots = PIN_LAYOUTS[n] ?? [];
    return (
      <svg viewBox="0 0 30 42" className="h-full w-full" aria-hidden>
        {dots.map(([cx, cy], i) => (
          <g key={i}>
            <circle cx={cx} cy={cy} r={n === 1 ? 10 : 4.6} fill="none" stroke={PIN_COLORS[i % 3]} strokeWidth={n === 1 ? 3 : 2.2} />
            <circle cx={cx} cy={cy} r={n === 1 ? 4.5 : 1.7} fill={PIN_COLORS[(i + 1) % 3]} />
          </g>
        ))}
      </svg>
    );
  }
  if (tile < 27) {
    const n = tile - 17;
    if (n === 1) {
      return (
        <svg viewBox="0 0 30 42" className="h-full w-full" aria-hidden>
          <circle cx="15" cy="14" r="6.5" fill="none" stroke="#16a34a" strokeWidth="2.6" />
          <circle cx="15" cy="14" r="2.6" fill="#dc2626" />
          <path d="M7 34 Q15 22 23 34" fill="none" stroke="#2563eb" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M10 37 Q15 28 20 37" fill="none" stroke="#16a34a" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    }
    const sticks = SOU_LAYOUTS[n] ?? [];
    return (
      <svg viewBox="0 0 30 42" className="h-full w-full" aria-hidden>
        {sticks.map(([cx, cy], i) => (
          <g key={i}>
            <rect x={cx - 2.4} y={cy - 5} width="4.8" height="10" rx="2.4" fill={i % 3 === 1 ? "#2563eb" : "#16a34a"} />
            <rect x={cx - 2.4} y={cy - 0.8} width="4.8" height="1.6" fill="#fef9ec" />
          </g>
        ))}
      </svg>
    );
  }
  const honor = tile - 27;
  const fill = honor === 6 ? "#b91c1c" : honor === 5 ? "#15803d" : honor === 4 ? "#2563eb" : "#1f2937";
  return (
    <svg viewBox="0 0 30 42" className="h-full w-full" aria-hidden>
      <text x="15" y="30" textAnchor="middle" fontSize="21" fontWeight="700" fill={fill} fontFamily="serif">
        {HONOR_CHARS[honor]}
      </text>
    </svg>
  );
}

type TileSize = "xs" | "sm" | "md";
const TILE_DIMS: Record<TileSize, string> = {
  xs: "h-[22px] w-[16px]",
  sm: "h-[30px] w-[22px]",
  md: "h-[38px] w-[27px]",
};

function Tile({
  tile,
  size = "sm",
  faceDown = false,
  dimmed = false,
  dora = false,
  rotated = false,
}: {
  tile: number;
  size?: TileSize;
  faceDown?: boolean;
  dimmed?: boolean;
  dora?: boolean;
  rotated?: boolean;
}) {
  return (
    <span
      className={`inline-block shrink-0 overflow-hidden rounded-[3px] shadow-[0_1px_2px_rgba(0,0,0,0.45)] ${TILE_DIMS[size]} ${
        faceDown
          ? "bg-gradient-to-b from-[#2e9e63] to-[#177245]"
          : "bg-gradient-to-b from-[#fffdf4] to-[#f3ead2]"
      } ${dimmed ? "opacity-40" : ""} ${dora ? "ring-2 ring-amber-400" : ""} ${
        rotated ? "rotate-90" : ""
      }`}
      role="img"
      aria-label={faceDown ? "牌背" : tileName(tile)}
    >
      {!faceDown && <TileFace tile={tile} />}
    </span>
  );
}

function MeldView({ meld, doraKinds }: { meld: Meld; doraKinds: Set<number> }) {
  return (
    <span className="inline-flex items-end gap-[1px] rounded bg-black/25 p-[2px]">
      {meld.tiles.map((t, i) => (
        <Tile
          key={i}
          tile={t}
          size="xs"
          faceDown={meld.type === "ankan" && (i === 0 || i === 3)}
          dora={doraKinds.has(t)}
          rotated={meld.from !== undefined && t === meld.calledTile && i === meld.tiles.length - 1}
        />
      ))}
    </span>
  );
}

// ---------------------------------------------------------------------
// Dialog
// ---------------------------------------------------------------------

type Selection = { source: "hand"; index: number } | { source: "drawn" } | null;

export function MahjongDialog({
  data,
  onClose,
}: {
  data: Room;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [game, setGame] = useState<GameState | null>(null);
  // Character 玩家 picked on the selection screen (null = not yet).
  const [picked, setPicked] = useState<number | null>(null);
  const [selected, setSelected] = useState<Selection>(null);
  const [riichiMode, setRiichiMode] = useState(false);
  // Paid match id from startMahjong; the only id finishMahjong
  // will settle. settlement is the credited rank/reward shown on
  // the 終局 screen.
  const [matchId, setMatchId] = useState<string | null>(null);
  const [settlement, setSettlement] = useState<{
    rank: number;
    reward: number;
  } | null>(null);
  const [startError, setStartError] = useState("");
  const [settleError, setSettleError] = useState("");
  const settleAttemptedRef = useRef<string | null>(null);

  const start = useMutation({
    mutationFn: (character: number) => api.startMahjong({ character }),
    onSuccess: (next, character) => {
      queryClient.setQueryData(["room"], next);
      setMatchId(next.mahjongStart?.matchId ?? null);
      setSettlement(null);
      setStartError("");
      setSettleError("");
      settleAttemptedRef.current = null;
      setGame(startMatch(undefined, character));
    },
    onError: (error) => {
      setStartError(
        error instanceof Error && error.message.includes("金幣不足")
          ? "金幣不足"
          : "開局失敗，再試一次",
      );
    },
  });

  const finish = useMutation({
    mutationFn: (args: { matchId: string; rank: number }) =>
      api.finishMahjong(args),
    onSuccess: (next) => {
      queryClient.setQueryData(["room"], next);
      if (next.mahjongResult) {
        setSettlement({
          rank: next.mahjongResult.rank,
          reward: next.mahjongResult.reward,
        });
      }
      setSettleError("");
    },
    onError: () => setSettleError("結算失敗"),
  });

  // Charge the entry fee first; the match only starts once the
  // server has taken the 100 coins and issued the match id.
  const startFlow = (character: number) => {
    if (start.isPending) return;
    if (data.coins < data.mahjong.entryFee) {
      setStartError("金幣不足");
      return;
    }
    setStartError("");
    start.mutate(character);
  };

  const options = useMemo(
    () => (game ? playerOptions(game) : null),
    [game],
  );
  const doraKinds = useMemo(
    () => new Set((game?.doraIndicators ?? []).map(doraFromIndicator)),
    [game],
  );

  // AI turns, always at the fast pace.
  useEffect(() => {
    if (!game || game.phase !== "discard" || game.turn === 0) return;
    const timer = setTimeout(() => setGame((g) => (g ? advanceAi(g) : g)), 300);
    return () => clearTimeout(timer);
  }, [game]);

  // Riichi auto-tsumogiri when there is nothing to decide.
  useEffect(() => {
    if (!game || !options) return;
    const human = game.players[0];
    if (
      game.phase === "discard" &&
      game.turn === 0 &&
      human?.riichi &&
      game.drawnTile !== null &&
      !options.canTsumo &&
      options.ankanTiles.length === 0
    ) {
      const timer = setTimeout(
        () =>
          setGame((g) =>
            g && g.drawnTile !== null
              ? humanDiscard(g, g.drawnTile, { fromDrawn: true })
              : g,
          ),
        350,
      );
      return () => clearTimeout(timer);
    }
  }, [game, options]);

  useEffect(() => {
    setSelected(null);
    setRiichiMode(false);
  }, [game]);

  // Match finished (飛人提前結束 or 東4結束 both land here):
  // settle once with the paid match id and the picked character's
  // final rank from the standings (seat 0). The ref keeps this to
  // one attempt per match; the server also pays each id only once.
  const gamePhase = game?.phase;
  const finalStandings = game?.final;
  useEffect(() => {
    if (gamePhase !== "matchEnd" || !finalStandings || !matchId) return;
    if (settleAttemptedRef.current === matchId) return;
    settleAttemptedRef.current = matchId;
    const rank = finalStandings.findIndex((f) => f.player === 0) + 1;
    if (rank >= 1 && rank <= 4) finish.mutate({ matchId, rank });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gamePhase, finalStandings, matchId]);

  const human = game?.players[0];
  const isHumanTurn = game?.phase === "discard" && game.turn === 0;

  // Seat -> character display helpers (seat 0 = 玩家's pick).
  const avatarOf = (seat: number) =>
    AVATARS[game ? characterOf(game, seat) : seat];
  const nameOf = (seat: number) =>
    PLAYER_NAMES[game ? characterOf(game, seat) : seat];
  const shortOf = (seat: number) => (game ? shortNameOf(game, seat) : "");

  const selectedTile =
    game && selected
      ? selected.source === "drawn"
        ? game.drawnTile
        : (human?.hand[selected.index] ?? null)
      : null;

  const canDiscardSelected =
    !!game &&
    isHumanTurn &&
    selectedTile !== null &&
    !game.kuikaeProhibited.includes(selectedTile) &&
    (!human?.riichi || selected?.source === "drawn") &&
    (!riichiMode || (options?.riichiDiscards.includes(selectedTile) ?? false));

  const doDiscard = () => {
    if (!game || selectedTile === null || !canDiscardSelected) return;
    setGame(
      humanDiscard(game, selectedTile, {
        riichiDecl: riichiMode,
        fromDrawn: selected?.source === "drawn",
      }),
    );
  };

  const tapTile = (sel: NonNullable<Selection>, tile: number) => {
    if (!game || !isHumanTurn || human?.riichi) return;
    if (game.kuikaeProhibited.includes(tile)) return;
    if (riichiMode && !(options?.riichiDiscards.includes(tile) ?? false)) return;
    const same =
      selected?.source === sel.source &&
      (sel.source === "drawn" ||
        (selected?.source === "hand" && selected.index === sel.index));
    if (same) {
      setGame(
        humanDiscard(game, tile, {
          riichiDecl: riichiMode,
          fromDrawn: sel.source === "drawn",
        }),
      );
    } else {
      setSelected(sel);
    }
  };

  const playerChip = (idx: number, compact = false) => {
    if (!game) return null;
    const p = game.players[idx];
    if (!p) return null;
    const wind = WIND_NAMES[seatWindOf(game, idx) - 27];
    const active = game.phase === "discard" && game.turn === idx;
    if (compact) {
      return (
        <div
          className={`flex w-full flex-col items-center gap-0.5 rounded-2xl bg-black/35 px-1 py-1 ${
            active ? "ring-2 ring-amber-300" : ""
          }`}
        >
          <div className="flex items-center gap-1">
            <img
              src={avatarOf(idx)}
              alt={nameOf(idx)}
              className="h-6 w-6 rounded-full object-cover object-top"
            />
            <span className="whitespace-nowrap text-[13px] font-black leading-none">{shortOf(idx)}</span>
            <span className="rounded bg-white/20 px-1 text-[11px] font-bold leading-4">{wind}</span>
          </div>
          <div className="flex items-center gap-1">
            {game.dealer === idx && (
              <span className="rounded bg-red-600 px-1 text-[11px] font-black leading-4">親</span>
            )}
            {p.riichi && (
              <span className="rounded bg-amber-400 px-1 text-[11px] font-black leading-4 text-amber-950">
                立直
              </span>
            )}
            <span className="text-[13px] font-black tabular-nums leading-none">
              {p.score.toLocaleString()}
            </span>
          </div>
        </div>
      );
    }
    return (
      <div
        className={`flex items-center gap-1.5 rounded-full bg-black/35 py-0.5 pl-0.5 pr-2 ${
          active ? "ring-2 ring-amber-300" : ""
        }`}
      >
        <img
          src={avatarOf(idx)}
          alt={nameOf(idx)}
          className="h-7 w-7 rounded-full object-cover object-top"
        />
        <span className="text-[13px] font-black leading-none">{shortOf(idx)}</span>
        <span className="rounded bg-white/20 px-1 text-[11px] font-bold leading-4">{wind}</span>
        {game.dealer === idx && (
          <span className="rounded bg-red-600 px-1 text-[11px] font-black leading-4">親</span>
        )}
        {p.riichi && (
          <span className="rounded bg-amber-400 px-1 text-[11px] font-black leading-4 text-amber-950">
            立直
          </span>
        )}
        <span className="text-[13px] font-black tabular-nums leading-none">
          {p.score.toLocaleString()}
        </span>
      </div>
    );
  };

  const riverView = (idx: number, cols: string) => {
    const p = game?.players[idx];
    if (!p) return null;
    return (
      <div className={`grid ${cols} gap-[2px]`} aria-label={`${shortOf(idx)}的牌河`}>
        {p.river.map((r, i) => (
          <span key={i} className="flex h-[22px] w-[16px] items-center justify-center">
            <Tile
              tile={r.tile}
              size="xs"
              dimmed={r.called}
              dora={doraKinds.has(r.tile)}
              rotated={r.riichi}
            />
          </span>
        ))}
      </div>
    );
  };

  const meldsView = (idx: number) => {
    const p = game?.players[idx];
    if (!p || p.melds.length === 0) return null;
    return (
      <div className="flex flex-wrap gap-1">
        {p.melds.map((m, i) => (
          <MeldView key={i} meld={m} doraKinds={doraKinds} />
        ))}
      </div>
    );
  };

  const actionBtn =
    "flex min-h-[42px] items-center justify-center gap-1 rounded-2xl px-3 text-[15px] font-black text-white shadow-md transition-transform active:scale-[0.97]";

  const renderActions = () => {
    if (!game || !options) return null;
    if (game.phase === "call" && game.pending) {
      const opts = game.pending.options;
      return (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {opts.map((o, i) => {
            if (o.type === "ron") {
              return (
                <button key={i} type="button" aria-label="榮和"
                  className={`${actionBtn} bg-gradient-to-b from-red-500 to-red-700 px-5`}
                  onClick={() => setGame(humanCall(game, o))}>
                  榮和
                </button>
              );
            }
            if (o.type === "pon" || o.type === "minkan") {
              return (
                <button key={i} type="button" aria-label={o.type === "pon" ? "碰" : "槓"}
                  className={`${actionBtn} bg-gradient-to-b from-sky-500 to-sky-700 px-5`}
                  onClick={() => setGame(humanCall(game, o))}>
                  {o.type === "pon" ? "碰" : "槓"}
                </button>
              );
            }
            return (
              <button key={i} type="button"
                aria-label={`吃 ${o.tiles.map(tileName).join(" ")}`}
                className={`${actionBtn} bg-gradient-to-b from-emerald-500 to-emerald-700`}
                onClick={() => setGame(humanCall(game, o))}>
                吃
                {o.tiles.map((t, j) => (
                  <Tile key={j} tile={t} size="xs" />
                ))}
                <Tile tile={game.pending?.tile ?? 0} size="xs" />
              </button>
            );
          })}
          <button type="button" aria-label="跳過"
            className={`${actionBtn} bg-white/20 px-5`}
            onClick={() => setGame(humanCall(game, null))}>
            跳過
          </button>
        </div>
      );
    }
    if (isHumanTurn) {
      return (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {options.canTsumo && (
            <button type="button" aria-label="自摸"
              className={`${actionBtn} bg-gradient-to-b from-red-500 to-red-700 px-5`}
              onClick={() => setGame(humanTsumo(game))}>
              自摸
            </button>
          )}
          {!riichiMode && options.riichiDiscards.length > 0 && (
            <button type="button" aria-label="立直"
              className={`${actionBtn} bg-gradient-to-b from-amber-400 to-amber-600 px-5 text-amber-950`}
              onClick={() => {
                setRiichiMode(true);
                setSelected(null);
              }}>
              立直
            </button>
          )}
          {riichiMode && (
            <button type="button" aria-label="取消立直"
              className={`${actionBtn} bg-white/20 px-4`}
              onClick={() => {
                setRiichiMode(false);
                setSelected(null);
              }}>
              取消
            </button>
          )}
          {options.ankanTiles.map((t) => (
            <button key={`an${t}`} type="button" aria-label={`暗槓 ${tileName(t)}`}
              className={`${actionBtn} bg-gradient-to-b from-violet-500 to-violet-700`}
              onClick={() => setGame(humanKan(game, "ankan", t))}>
              暗槓 <Tile tile={t} size="xs" />
            </button>
          ))}
          {options.kakanTiles.map((t) => (
            <button key={`ka${t}`} type="button" aria-label={`加槓 ${tileName(t)}`}
              className={`${actionBtn} bg-gradient-to-b from-violet-500 to-violet-700`}
              onClick={() => setGame(humanKan(game, "kakan", t))}>
              加槓 <Tile tile={t} size="xs" />
            </button>
          ))}
          {options.canKyuushu && (
            <button type="button" aria-label="九種九牌"
              className={`${actionBtn} bg-white/20 px-4`}
              onClick={() => setGame(humanKyuushu(game))}>
              九種九牌
            </button>
          )}
          {human?.riichi && game.drawnTile !== null && (
            <button type="button" aria-label="摸切"
              className={`${actionBtn} bg-gradient-to-b from-sky-500 to-sky-700 px-5`}
              onClick={() =>
                game.drawnTile !== null &&
                setGame(humanDiscard(game, game.drawnTile, { fromDrawn: true }))
              }>
              摸切
            </button>
          )}
          {selectedTile !== null && !human?.riichi && (
            <button type="button"
              aria-label={`${riichiMode ? "立直打出" : "打出"} ${tileName(selectedTile)}`}
              disabled={!canDiscardSelected}
              className={`${actionBtn} bg-gradient-to-b from-[#f2708f] to-[#e5484d] px-5 disabled:opacity-50`}
              onClick={doDiscard}>
              {riichiMode ? "立直！" : "打出"} <Tile tile={selectedTile} size="xs" />
            </button>
          )}
        </div>
      );
    }
    return null;
  };

  const renderResult = () => {
    if (!game?.result) return null;
    const r = game.result;
    const title =
      r.type === "ron"
        ? `${shortOf(r.winner ?? 0)} 榮和！`
        : r.type === "tsumo"
          ? `${shortOf(r.winner ?? 0)} 自摸！`
          : r.reason;
    const pointsText = r.win
      ? r.type === "ron"
        ? `${r.win.ronPoints.toLocaleString()} 點`
        : r.winner === game.dealer
          ? `${r.win.tsumoOtherPays.toLocaleString()} all`
          : `${r.win.tsumoOtherPays.toLocaleString()} / ${r.win.tsumoDealerPays.toLocaleString()}`
      : null;
    return (
      <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/60 p-3">
        <div className="max-h-full w-full max-w-[420px] overflow-y-auto rounded-3xl bg-[#123524] p-4 shadow-2xl ring-1 ring-white/20">
          <div className="text-center text-[22px] font-black">{title}</div>
          {r.winningHand && (
            <div className="mt-3 flex flex-wrap items-end justify-center gap-1">
              {r.winningHand.concealed.map((t, i) => (
                <Tile key={i} tile={t} size="sm" dora={doraKinds.has(t)} />
              ))}
              {r.winningHand.melds.map((m, i) => (
                <MeldView key={i} meld={m} doraKinds={doraKinds} />
              ))}
            </div>
          )}
          {r.win && (
            <>
              <div className="mt-3 space-y-1">
                {r.win.yaku.map((y, i) => (
                  <div key={i} className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-1 text-[15px] font-bold">
                    <span>{y.name}</span>
                    <span>{y.yakuman ? "役滿" : `${y.han} 番`}</span>
                  </div>
                ))}
              </div>
              <div className="mt-2 text-center text-[17px] font-black text-amber-300">
                {r.win.yakuman > 0
                  ? r.win.limitName
                  : `${r.win.fu} 符 ${r.win.han} 番${r.win.limitName ? ` ${r.win.limitName}` : ""}`}
                {pointsText ? `　${pointsText}` : ""}
              </div>
            </>
          )}
          {r.tenpai && (
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {r.tenpai.map((t, i) => (
                <span key={i} className={`rounded-full px-2.5 py-1 text-[13px] font-black ${t ? "bg-amber-400 text-amber-950" : "bg-white/15"}`}>
                  {shortOf(i)} {t ? "聽牌" : "不聽"}
                </span>
              ))}
            </div>
          )}
          <div className="mt-3 space-y-1">
            {game.players.map((p, i) => (
              <div key={i} className="flex items-center gap-2 rounded-xl bg-black/30 px-3 py-1.5">
                <img src={avatarOf(i)} alt={nameOf(i)} className="h-6 w-6 rounded-full object-cover object-top" />
                <span className="w-14 text-[14px] font-black">{shortOf(i)}</span>
                <span className={`flex-1 text-right text-[15px] font-black tabular-nums ${(r.deltas[i] ?? 0) > 0 ? "text-emerald-300" : (r.deltas[i] ?? 0) < 0 ? "text-red-300" : "text-white/60"}`}>
                  {(r.deltas[i] ?? 0) > 0 ? "+" : ""}
                  {(r.deltas[i] ?? 0).toLocaleString()}
                </span>
                <span className="w-16 text-right text-[15px] font-black tabular-nums">
                  {p.score.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
          <button type="button"
            aria-label={r.matchOver ? "看結果" : "下一局"}
            className="mt-4 flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-gradient-to-b from-[#f2708f] to-[#e5484d] text-[17px] font-black text-white shadow-md transition-transform active:scale-[0.98]"
            onClick={() => setGame(nextHand(game))}>
            {r.matchOver ? "看結果" : "下一局"}
          </button>
        </div>
      </div>
    );
  };

  const renderMatchEnd = () => {
    if (!game?.final) return null;
    return (
      <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/60 p-3">
        <div className="w-full max-w-[420px] rounded-3xl bg-[#123524] p-4 shadow-2xl ring-1 ring-white/20">
          <div className="text-center text-[22px] font-black">終局</div>
          <div className="mt-3 space-y-1.5">
            {game.final.map((f, rank) => (
              <div key={f.player} className={`flex items-center gap-2 rounded-2xl px-3 py-2 ${rank === 0 ? "bg-amber-400/25 ring-1 ring-amber-300" : "bg-black/30"}`}>
                <span className="w-8 text-[16px] font-black">{rank + 1} 位</span>
                <img src={avatarOf(f.player)} alt={nameOf(f.player)} className="h-8 w-8 rounded-full object-cover object-top" />
                <span className="flex-1 text-[15px] font-black">{nameOf(f.player)}</span>
                <span className="text-[15px] font-black tabular-nums">{f.score.toLocaleString()}</span>
                <span className={`w-16 text-right text-[15px] font-black tabular-nums ${f.points >= 0 ? "text-emerald-300" : "text-red-300"}`}>
                  {f.points >= 0 ? "+" : ""}
                  {f.points.toFixed(1)}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex min-h-[28px] items-center justify-center gap-2 text-center">
            {settlement ? (
              <span className="whitespace-nowrap text-[17px] font-black text-amber-300">
                第{settlement.rank}名　+{settlement.reward}金幣
              </span>
            ) : settleError ? (
              <>
                <span role="alert" className="whitespace-nowrap text-[15px] font-black text-red-300">
                  {settleError}
                </span>
                <button type="button" aria-label="重新結算"
                  disabled={finish.isPending || !matchId}
                  className="rounded-full bg-white/15 px-3 py-1 text-[14px] font-black disabled:opacity-50"
                  onClick={() => {
                    const rank =
                      game.final?.findIndex((f) => f.player === 0) ?? -1;
                    if (matchId && rank >= 0)
                      finish.mutate({ matchId, rank: rank + 1 });
                  }}>
                  重新結算
                </button>
              </>
            ) : (
              <span className="whitespace-nowrap text-[15px] font-black text-white/70">
                結算中…
              </span>
            )}
          </div>
          {startError && (
            <div role="alert" className="mt-1 text-center text-[15px] font-black text-red-300">
              {startError}
            </div>
          )}
          <div className="mt-4 flex gap-2">
            <button type="button" aria-label="再來一場"
              disabled={start.isPending}
              className="flex min-h-[48px] flex-1 items-center justify-center rounded-2xl bg-gradient-to-b from-[#f2708f] to-[#e5484d] text-[16px] font-black text-white shadow-md transition-transform active:scale-[0.98] disabled:opacity-50"
              onClick={() => startFlow(characterOf(game, 0))}>
              再來一場
            </button>
            <button type="button" aria-label="離開日麻館"
              className="flex min-h-[48px] flex-1 items-center justify-center rounded-2xl bg-white/15 text-[16px] font-black text-white transition-transform active:scale-[0.98]"
              onClick={onClose}>
              離開
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0b3d26] text-white">
      <div className="mx-auto flex h-full w-full max-w-[600px] flex-col px-2 pb-safe pt-2">
        {/* Header */}
        <div className="flex items-center gap-2">
          <span className="rounded-2xl bg-black/35 px-3 py-1.5 text-[15px] font-black">
            {game ? `東${game.round}局` : "日麻館"}
            {game && game.honba > 0 ? ` ${game.honba}本場` : ""}
            {game && game.kyotaku > 0 ? ` 供託${game.kyotaku}` : ""}
          </span>
          <span className="flex-1" />
          <button type="button" aria-label="關閉日麻館"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-black/35"
            onClick={onClose}>
            <X size={18} aria-hidden />
          </button>
        </div>

        {!game ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-6 px-2">
            <div className="text-[17px] font-black">選一位團員操作</div>
            <div className="grid w-full max-w-[420px] grid-cols-4 gap-2" role="group" aria-label="選擇操作角色">
              {[0, 1, 2, 3].map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`操作${PLAYER_NAMES[c]}`}
                  aria-pressed={picked === c}
                  className={`flex flex-col items-center gap-1.5 rounded-3xl px-1 py-3 transition-transform active:scale-[0.97] ${
                    picked === c ? "bg-white/15 ring-[3px] ring-amber-300" : "bg-black/25"
                  }`}
                  onClick={() => setPicked(c)}
                >
                  <img src={AVATARS[c]} alt={PLAYER_NAMES[c]}
                    className="h-16 w-16 rounded-full object-cover object-top sm:h-20 sm:w-20" />
                  <span className="text-[14px] font-black leading-none">{PLAYER_SHORT[c]}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <div className="whitespace-nowrap text-[16px] font-black text-amber-200">
                入場{data.mahjong.entryFee}金幣
              </div>
              {startError && (
                <div role="alert" className="whitespace-nowrap text-[15px] font-black text-red-300">
                  {startError}
                </div>
              )}
            </div>
            <button type="button"
              aria-label={picked === null ? "先選一位團員" : `用${PLAYER_NAMES[picked]}開始東風戰`}
              disabled={picked === null || start.isPending}
              className="flex min-h-[54px] items-center justify-center rounded-3xl bg-gradient-to-b from-[#f2708f] to-[#e5484d] px-10 text-[19px] font-black text-white shadow-lg transition-transform active:scale-[0.98] disabled:opacity-45"
              onClick={() => picked !== null && startFlow(picked)}>
              開始東風戰
            </button>
          </div>
        ) : (
          <div className="relative flex min-h-0 flex-1 flex-col">
            {/* Toimen (seat 2) */}
            <div className="mt-1 flex flex-col items-center gap-1">
              <div className="flex items-center gap-2">
                {playerChip(2)}
                {meldsView(2)}
              </div>
              <div className="flex min-h-[70px] items-start justify-center">
                {riverView(2, "grid-cols-6")}
              </div>
            </div>

            {/* Middle: kamicha / center / shimocha */}
            <div className="flex min-h-0 flex-1 items-stretch gap-1">
              <div className="flex w-[86px] flex-col items-center gap-1">
                {playerChip(3, true)}
                {riverView(3, "grid-cols-3")}
                {meldsView(3)}
              </div>
              <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-2 rounded-3xl bg-black/20 px-2 py-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[12px] font-black text-white/80">寶牌</span>
                  {game.doraIndicators.map((ind, i) => (
                    <Tile key={i} tile={ind} size="sm" />
                  ))}
                </div>
                <div className="text-[13px] font-black tabular-nums text-white/85">
                  殘り {game.wall.length} 張
                </div>
                <div className="min-h-[24px] text-center text-[16px] font-black text-amber-200">
                  {game.message}
                </div>
                {options && options.tenpaiWaits.length > 0 &&
                  (game.phase !== "discard" || game.turn !== 0 || human?.riichi) && (
                    <div className="flex flex-wrap items-center justify-center gap-1">
                      <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[12px] font-black text-amber-950">
                        聽牌
                      </span>
                      {options.tenpaiWaits.map((t) => (
                        <Tile key={t} tile={t} size="sm" dora={doraKinds.has(t)} />
                      ))}
                      {options.furiten && (
                        <span className="rounded bg-red-600 px-1.5 py-0.5 text-[12px] font-black">
                          振聽
                        </span>
                      )}
                    </div>
                  )}
              </div>
              <div className="flex w-[86px] flex-col items-center gap-1">
                {playerChip(1, true)}
                {riverView(1, "grid-cols-3")}
                {meldsView(1)}
              </div>
            </div>

            {/* Human river + melds */}
            <div className="mt-1 flex items-start justify-center gap-2">
              <div className="flex min-h-[70px] items-start justify-center">
                {riverView(0, "grid-cols-6")}
              </div>
              {meldsView(0)}
            </div>
            <div className="flex items-center justify-center gap-2">
              {playerChip(0)}
            </div>

            {/* Actions */}
            <div className="flex min-h-[48px] items-center justify-center py-1">
              {renderActions()}
            </div>

            {/* Human hand */}
            <div className="flex items-end justify-center gap-[2px] px-0.5 pb-2.5" role="group" aria-label={`${shortOf(0)}的手牌`}>
              {(human?.hand ?? []).map((t, i) => {
                const isSel = selected?.source === "hand" && selected.index === i;
                const prohibited = game.kuikaeProhibited.includes(t);
                const riichiDim =
                  riichiMode && !(options?.riichiDiscards.includes(t) ?? false);
                return (
                  <button
                    key={i}
                    type="button"
                    aria-label={`手牌 ${tileName(t)}`}
                    aria-pressed={isSel}
                    disabled={!isHumanTurn || human?.riichi}
                    className={`min-w-0 flex-1 transition-transform ${isSel ? "-translate-y-2.5" : ""} disabled:opacity-100`}
                    onClick={() => tapTile({ source: "hand", index: i }, t)}
                  >
                    <span className={`block overflow-hidden rounded-[4px] shadow-[0_2px_3px_rgba(0,0,0,0.5)] ${isSel ? "ring-[3px] ring-amber-300" : ""} ${doraKinds.has(t) && !isSel ? "ring-2 ring-amber-400/80" : ""}`}>
                      <span className={`block aspect-[30/42] bg-gradient-to-b from-[#fffdf4] to-[#f3ead2] ${prohibited || riichiDim ? "opacity-40" : ""}`}>
                        <TileFace tile={t} />
                      </span>
                    </span>
                  </button>
                );
              })}
              {game.turn === 0 && game.drawnTile !== null && (
                <button
                  type="button"
                  aria-label={`摸到的牌 ${tileName(game.drawnTile)}`}
                  aria-pressed={selected?.source === "drawn"}
                  disabled={!isHumanTurn || human?.riichi}
                  className={`ml-1.5 min-w-0 flex-1 transition-transform ${selected?.source === "drawn" ? "-translate-y-2.5" : ""} disabled:opacity-100`}
                  onClick={() =>
                    game.drawnTile !== null && tapTile({ source: "drawn" }, game.drawnTile)
                  }
                >
                  <span className={`block overflow-hidden rounded-[4px] shadow-[0_2px_3px_rgba(0,0,0,0.5)] ${selected?.source === "drawn" ? "ring-[3px] ring-amber-300" : ""} ${doraKinds.has(game.drawnTile) && selected?.source !== "drawn" ? "ring-2 ring-amber-400/80" : ""}`}>
                    <span className={`block aspect-[30/42] bg-gradient-to-b from-[#fffdf4] to-[#f3ead2] ${riichiMode && !(options?.riichiDiscards.includes(game.drawnTile) ?? false) ? "opacity-40" : ""}`}>
                      <TileFace tile={game.drawnTile} />
                    </span>
                  </span>
                </button>
              )}
            </div>

            {game.phase === "handEnd" && renderResult()}
            {game.phase === "matchEnd" && renderMatchEnd()}
          </div>
        )}
      </div>
    </div>
  );
}
