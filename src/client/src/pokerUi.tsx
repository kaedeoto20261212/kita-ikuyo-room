// 黑傑克＋撿紅點 (2027-01-02 玩家指示): coin-linked card games
// in the second button row （黑傑克/撿紅點/日麻館/練團室）. The
// server is authoritative (server/src/poker.ts): the deck, the
// dealer's hole card, the opponent's hand and the stock never reach the
// client, and an in-progress hand/game resumes from the room
// payload after leaving. Cards are CSS faces rendered from the
// card id (suit = floor(id/13) 0♠1♥2♦3♣, rank = id%13+1).
// Shared leisure BGM is started/stopped by App like 老虎機.

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Coins, Spade, Heart, X } from "lucide-react";
import { api, type ApiResponse } from "./api";
import memberKitaImg from "./assets/member-kita.webp";
import memberBocchiImg from "./assets/member-bocchi.webp";
import memberNijikaImg from "./assets/member-nijika.webp";
import memberRyoImg from "./assets/member-ryo.webp";

type Room = ApiResponse<typeof api, "getRoom">;
type BjResult = NonNullable<Room["blackjackResult"]>;
type RpResult = NonNullable<Room["redpointResult"]>;
type RpEvent = Room["redpointEvents"][number];

const SUITS = ["♠", "♥", "♦", "♣"] as const;
const SUIT_NAMES = ["黑桃", "紅心", "方塊", "梅花"] as const;
const RANK_LABEL = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"] as const;
const suitOf = (id: number) => Math.floor(id / 13);
const rankOf = (id: number) => (id % 13) + 1;
const isRed = (id: number) => suitOf(id) === 1 || suitOf(id) === 2;
const cardName = (id: number) =>
  `${SUIT_NAMES[suitOf(id)] ?? ""}${RANK_LABEL[rankOf(id) - 1] ?? ""}`;
const redPointsOf = (id: number) => {
  if (!isRed(id)) return 0;
  const r = rankOf(id);
  return r === 1 ? 20 : r >= 10 ? 10 : r;
};
const rpMatch = (a: number, b: number) => {
  const ra = rankOf(a);
  const rb = rankOf(b);
  return ra >= 10 || rb >= 10 ? ra === rb : ra + rb === 10;
};

function PlayingCard({
  id, w = 56, faceDown = false, selected = false, match = false,
  dim = false, dealDelay, onClick, ariaLabel,
}: {
  id?: number;
  w?: number;
  faceDown?: boolean;
  selected?: boolean;
  match?: boolean;
  dim?: boolean;
  dealDelay?: number;
  onClick?: () => void;
  ariaLabel?: string;
}) {
  const h = Math.round(w * 1.42);
  const cls = [
    "poker-card",
    faceDown ? "poker-card-back" : id !== undefined && isRed(id) ? "poker-card-red" : "poker-card-black",
    selected ? "poker-card-selected" : "",
    match ? "poker-card-match" : "",
    dim ? "poker-card-dim" : "",
    onClick ? "poker-card-btn" : "",
    dealDelay !== undefined ? "poker-deal" : "",
  ].join(" ");
  const style = {
    width: w, height: h,
    ...(dealDelay !== undefined ? { animationDelay: `${dealDelay}ms` } : {}),
  };
  const inner = faceDown || id === undefined ? (
    <span className="poker-card-center" style={{ fontSize: w * 0.42 }} aria-hidden>♠</span>
  ) : (
    <>
      <span className="poker-card-corner" aria-hidden>
        <span style={{ fontSize: Math.max(11, w * 0.27) }}>{RANK_LABEL[rankOf(id) - 1]}</span>
        <span style={{ fontSize: Math.max(10, w * 0.24) }}>{SUITS[suitOf(id)]}</span>
      </span>
      <span
        className="poker-card-center"
        style={{ fontSize: rankOf(id) >= 11 ? w * 0.52 : w * 0.46, paddingTop: h * 0.16 }}
        aria-hidden
      >
        {rankOf(id) >= 11 ? RANK_LABEL[rankOf(id) - 1] : SUITS[suitOf(id)]}
      </span>
    </>
  );
  if (onClick) {
    return (
      <button
        type="button"
        className={cls}
        style={style}
        onClick={onClick}
        aria-label={ariaLabel ?? (id !== undefined ? cardName(id) : "牌")}
        aria-pressed={selected || undefined}
      >
        {inner}
      </button>
    );
  }
  return (
    <span
      className={cls}
      style={style}
      role="img"
      aria-label={ariaLabel ?? (faceDown ? "暗牌" : id !== undefined ? cardName(id) : "牌")}
    >
      {inner}
    </span>
  );
}

function PokerShell({
  title, icon, coins, onClose, children,
}: {
  title: string;
  icon: React.ReactNode;
  coins: number;
  onClose: () => void;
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
        className="bubble-in casino-cabinet relative max-h-[94dvh] w-full max-w-md overflow-y-auto rounded-[30px] p-4 text-white"
      >
        <div className="casino-marquee">
          <h2 className="flex min-w-0 items-center gap-2 text-lg font-black tracking-wide">
            <span className="casino-title-badge" aria-hidden>{icon}</span>
            <span className="casino-title-text truncate">{title}</span>
          </h2>
          <span className="casino-coin-lcd ml-auto" aria-label={`持有 ${coins} 金幣`}>
            <Coins size={15} aria-hidden />
            <span className="casino-coin-lcd-num">{coins}</span>
            <span className="text-[11px]">金幣</span>
          </span>
          <button type="button" aria-label="先關閉" onClick={onClose} className="casino-close-btn">
            <X size={16} aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function MoodChip({ moodDelta, energyDelta }: { moodDelta: number; energyDelta: number }) {
  return (
    <span className={`casino-mood-chip ${moodDelta < 0 ? "casino-mood-chip-down" : "casino-mood-chip-up"}`}>
      心情 {moodDelta >= 0 ? "+" : ""}{moodDelta}
      <span aria-hidden>・</span>
      精神 {energyDelta >= 0 ? "+" : ""}{energyDelta}
    </span>
  );
}

function BetChips({
  bets, bet, setBet, disabled,
}: {
  bets: number[];
  bet: number;
  setBet: (b: number) => void;
  disabled: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="下注金額">
      {bets.map((b) => (
        <button
          key={b}
          type="button"
          disabled={disabled}
          aria-pressed={bet === b}
          aria-label={`下注 ${b} 金幣`}
          onClick={() => setBet(b)}
          className={`casino-chip casino-chip-gold ${bet === b ? "casino-chip-active" : ""}`}
        >
          {b}
        </button>
      ))}
    </div>
  );
}

// ---- 黑傑克 -------------------------------------------------------

const BJ_OUTCOME_TEXT: Record<BjResult["outcome"], string> = {
  blackjack: "黑傑克！",
  win: "贏啦！",
  dealerBust: "莊家爆牌，贏啦！",
  push: "平手",
  lose: "輸了",
  bust: "爆牌了",
};

export function BlackjackDialog({ data, onClose }: { data: Room; onClose: () => void }) {
  const queryClient = useQueryClient();
  const bj = data.poker.blackjack;
  const [bet, setBet] = useState(10);
  const [result, setResult] = useState<BjResult | null>(null);
  const [notice, setNotice] = useState("");

  const applyRoom = (next: Room) => {
    queryClient.setQueryData(["room"], next);
    setNotice("");
    if (next.blackjackResult) setResult(next.blackjackResult);
  };
  const onError = (e: Error) => setNotice(e.message);
  const deal = useMutation({
    mutationFn: () => api.dealBlackjack({ bet }),
    onSuccess: applyRoom,
    onError,
  });
  const act = useMutation({
    mutationFn: (move: "hit" | "stand" | "double") => api.actBlackjack({ move }),
    onSuccess: applyRoom,
    onError,
  });
  const busy = deal.isPending || act.isPending;
  const active = result ? null : bj.active;

  return (
    <PokerShell
      title="黑傑克"
      icon={<Spade size={19} className="text-[#ffe9c9]" aria-hidden />}
      coins={data.coins}
      onClose={onClose}
    >
      <div className="poker-felt-bj relative mt-3 rounded-[26px] px-3 py-4">
        {/* Dealer */}
        <div className="flex flex-col items-center gap-2">
          <span className="poker-total-chip">
            莊家{result ? ` ${result.dealerTotal} 點` : ""}
          </span>
          <div className="flex min-h-[80px] items-center justify-center gap-1.5">
            {result ? (
              result.dealer.map((id, i) => (
                <PlayingCard key={`${id}-${i}`} id={id} dealDelay={i * 90} />
              ))
            ) : active ? (
              <>
                <PlayingCard id={active.dealerUp} dealDelay={90} />
                <PlayingCard faceDown dealDelay={270} ariaLabel="莊家暗牌" />
              </>
            ) : (
              <>
                <PlayingCard faceDown ariaLabel="牌堆" />
                <PlayingCard faceDown ariaLabel="牌堆" />
              </>
            )}
          </div>
        </div>

        <div className="casino-readout my-3" aria-live="polite">
          {result ? (
            <span className={`text-xl font-black tabular-nums ${result.net > 0 ? "text-[#ffd98a]" : "text-white/80"}`}>
              {BJ_OUTCOME_TEXT[result.outcome]}
              {result.net !== 0 && ` ${result.net > 0 ? "+" : ""}${result.net} 金幣`}
            </span>
          ) : active ? (
            <span className="text-sm font-bold text-white/85">
              押注 {active.totalBet} 金幣{active.totalBet > active.bet ? "（雙倍）" : ""}
            </span>
          ) : (
            <span className="text-sm font-bold text-white/85">
              莊家17停・黑傑克賠1.5倍・可雙倍下注
            </span>
          )}
        </div>

        {/* Player */}
        <div className="flex flex-col items-center gap-2">
          <div className="flex min-h-[80px] items-center justify-center gap-1.5">
            {result ? (
              result.player.map((id, i) => (
                <PlayingCard key={`${id}-${i}`} id={id} dealDelay={i * 90} />
              ))
            ) : active ? (
              active.player.map((id, i) => (
                <PlayingCard key={`${id}-${i}`} id={id} dealDelay={i * 180} />
              ))
            ) : (
              <>
                <PlayingCard faceDown ariaLabel="牌堆" />
                <PlayingCard faceDown ariaLabel="牌堆" />
              </>
            )}
          </div>
          <span className="poker-total-chip">
            你{result
              ? ` ${result.playerTotal} 點`
              : active
                ? ` ${active.playerTotal} 點${active.soft ? "（軟）" : ""}`
                : ""}
          </span>
        </div>

        {result && result.net > 0 && (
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

      {result && (
        <p className="mt-2 text-center text-sm font-bold leading-relaxed text-white/90">
          {result.line}{" "}
          <MoodChip moodDelta={result.moodDelta} energyDelta={result.energyDelta} />
        </p>
      )}
      {notice && (
        <p role="alert" className="mt-2 text-center text-sm font-bold text-[#ffb9cc]">{notice}</p>
      )}

      {active ? (
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => act.mutate("hit")}
            aria-label="要牌，再補一張"
            className="casino-spin-btn flex-1 px-4 py-3 text-base"
          >
            要牌
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => act.mutate("stand")}
            aria-label="停牌，跟莊家比大小"
            className="casino-utility-btn flex-1 px-4 py-3 text-base"
          >
            停牌
          </button>
          <button
            type="button"
            disabled={busy || !active.canDouble || data.coins < active.bet}
            onClick={() => act.mutate("double")}
            aria-label={`雙倍下注，再押 ${active.bet} 金幣只補一張`}
            className="casino-utility-btn flex-1 px-4 py-3 text-base disabled:opacity-40"
          >
            雙倍下注
          </button>
        </div>
      ) : (
        <div className="mt-3 flex items-center gap-2">
          <BetChips bets={data.poker.bets} bet={bet} setBet={setBet} disabled={busy} />
          <button
            type="button"
            disabled={busy || data.coins < bet}
            onClick={() => { setResult(null); deal.mutate(); }}
            aria-label={`發牌，下注 ${bet} 金幣`}
            className="casino-spin-btn ml-auto px-6 py-3 text-base disabled:opacity-40"
          >
            {result ? "再來一局" : "發牌"}
          </button>
        </div>
      )}
      {!active && data.coins < bet && (
        <p className="mt-2 text-center text-sm font-bold text-[#ffb9cc]">
          金幣不夠啦（目前 {data.coins} 枚），先和喜多互動賺一點再來玩吧！
        </p>
      )}
      <p className="mt-3 text-center text-xs font-bold text-white/60">
        戰績 {bj.plays} 局・勝 {bj.wins}・平手 {bj.pushes}・黑傑克 {bj.blackjacks}
      </p>
    </PokerShell>
  );
}

// ---- 撿紅點 -------------------------------------------------------

type RpOpponentId = "kita" | "bocchi" | "nijika" | "ryo";
const RP_OPPONENTS: Record<RpOpponentId, { name: string; short: string; img: string; alt: string }> = {
  kita: { name: "喜多郁代", short: "喜多", img: memberKitaImg, alt: "喜多郁代" },
  bocchi: { name: "後藤一里", short: "一里", img: memberBocchiImg, alt: "後藤一里穿粉紅運動外套，害羞地抱著吉他" },
  nijika: { name: "伊地知虹夏", short: "虹夏", img: memberNijikaImg, alt: "伊地知虹夏拿著鼓棒站在鼓組前開朗笑著" },
  ryo: { name: "山田涼", short: "涼", img: memberRyoImg, alt: "山田涼抱著藍色貝斯，表情冷淡帥氣" },
};

function rpEventText(e: RpEvent, oppShort: string): string {
  const who = e.who === "player" ? "你" : oppShort;
  const names = e.cards.map(cardName).join("＋");
  switch (e.kind) {
    case "capture": return `${who}撿走 ${names}${e.points > 0 ? `（+${e.points}分）` : ""}`;
    case "discard": return `${who}放下 ${names}`;
    case "flipCapture": return `${who}翻牌撿走 ${names}${e.points > 0 ? `（+${e.points}分）` : ""}`;
    case "flipDiscard": return `${who}翻牌 ${names} 放到桌面`;
  }
}

export function RedPointDialog({ data, onClose }: { data: Room; onClose: () => void }) {
  const queryClient = useQueryClient();
  const rp = data.poker.redpoint;
  const [selected, setSelected] = useState<number | null>(null);
  const [events, setEvents] = useState<RpEvent[]>([]);
  const [result, setResult] = useState<RpResult | null>(null);
  const [notice, setNotice] = useState("");

  const applyRoom = (next: Room) => {
    queryClient.setQueryData(["room"], next);
    setNotice("");
    setSelected(null);
    if (next.redpointEvents.length > 0) setEvents(next.redpointEvents);
    if (next.redpointResult) setResult(next.redpointResult);
  };
  const onError = (e: Error) => setNotice(e.message);
  const start = useMutation({
    mutationFn: () => api.startRedPoint({}),
    onSuccess: (next) => { setEvents([]); applyRoom(next); },
    onError,
  });
  const play = useMutation({
    mutationFn: (args: { card: number; target: number | null }) => api.playRedPoint(args),
    onSuccess: applyRoom,
    onError,
  });
  const busy = start.isPending || play.isPending;
  const game = result ? null : rp.active;
  const hand = game ? [...game.playerHand].sort((a, b) => rankOf(a) - rankOf(b) || suitOf(a) - suitOf(b)) : [];
  const oppId: RpOpponentId | null = game?.opponent ?? result?.opponent ?? null;
  const opp = oppId ? RP_OPPONENTS[oppId] : null;
  const matchable = new Set(
    game && selected !== null
      ? game.table.filter((t) => rpMatch(selected, t))
      : [],
  );

  return (
    <PokerShell
      title="撿紅點"
      icon={<Heart size={19} className="text-[#ffb9cc]" aria-hidden />}
      coins={data.coins}
      onClose={onClose}
    >
      <div className="poker-felt-rp relative mt-3 rounded-[26px] px-3 py-4">
        {/* Opponent side （結束樂團四人隨機） */}
        <div className="flex flex-col items-center gap-1.5">
          {opp ? (
            <span className="flex items-center gap-2">
              <img
                src={opp.img}
                alt={opp.alt}
                className="h-11 w-11 rounded-full border-2 border-white/70 object-cover object-top"
              />
              <span className="poker-total-chip">
                {opp.name} {game ? `${game.aiPoints} 分` : result ? `${result.aiPoints} 分` : ""}
              </span>
            </span>
          ) : (
            <span className="flex items-center gap-1.5" aria-label="對手隨機是喜多、一里、虹夏、涼其中一位">
              {(Object.keys(RP_OPPONENTS) as RpOpponentId[]).map((id) => (
                <img
                  key={id}
                  src={RP_OPPONENTS[id].img}
                  alt={RP_OPPONENTS[id].alt}
                  className="h-11 w-11 rounded-full border-2 border-white/50 object-cover object-top"
                />
              ))}
            </span>
          )}
          {game && opp && (
            <span className="flex items-center" aria-label={`${opp.short}手牌 ${game.aiHandCount} 張`}>
              {Array.from({ length: Math.min(game.aiHandCount, 6) }).map((_, i) => (
                <span key={i} className={i > 0 ? "-ml-4" : ""}>
                  <PlayingCard faceDown w={26} ariaLabel={`${opp.short}手牌`} />
                </span>
              ))}
              <span className="ml-1.5 text-xs font-black text-white/85">×{game.aiHandCount}</span>
            </span>
          )}
          {game && opp && game.aiCaptured.some((id) => redPointsOf(id) > 0) && (
            <span className="flex flex-wrap justify-center gap-1" aria-label={`${opp.short}撿到的紅牌`}>
              {game.aiCaptured.filter((id) => redPointsOf(id) > 0).map((id, i) => (
                <PlayingCard key={`${id}-${i}`} id={id} w={24} />
              ))}
            </span>
          )}
        </div>

        {/* Table */}
        <div className="mt-3 flex min-h-[92px] flex-wrap items-center justify-center gap-1.5 rounded-2xl bg-black/20 px-2 py-2.5">
          {game ? (
            game.table.length > 0 ? (
              game.table.map((id) => (
                <PlayingCard
                  key={id}
                  id={id}
                  w={46}
                  match={matchable.has(id)}
                  dim={selected !== null && !matchable.has(id)}
                  dealDelay={0}
                  onClick={matchable.has(id) && selected !== null && !busy
                    ? () => play.mutate({ card: selected, target: id })
                    : undefined}
                  ariaLabel={matchable.has(id)
                    ? `撿走桌面的${cardName(id)}`
                    : `桌面上的${cardName(id)}`}
                />
              ))
            ) : (
              <span className="text-sm font-bold text-white/70">桌面空空的</span>
            )
          ) : result ? (
            <span className={`text-xl font-black tabular-nums ${result.outcome === "win" ? "text-[#ffd98a]" : "text-white/85"}`}>
              {result.outcome === "win" ? "贏啦！" : result.outcome === "draw" ? "平手" : "輸了"}
              {" "}紅點 {result.playerPoints} 對 {result.aiPoints}
              {result.coinReward > 0 && `・+${result.coinReward} 金幣`}
            </span>
          ) : (
            <span className="px-2 text-center text-sm font-bold leading-relaxed text-white/85">
              對手隨機登場：湊10或同面牌撿走，紅A 20分
              <br />
              贏了金幣+50、對手好感+15；輸或平手好感+5、金幣不扣
            </span>
          )}
        </div>

        {game && (
          <p className="mt-2 text-center text-xs font-black text-white/75">
            牌堆剩 {game.stockCount} 張
            {play.isPending ? `・${opp?.short ?? "對手"}出牌中…` : selected !== null
              ? matchable.size > 0 ? "・點發亮的牌撿走" : "・這張湊不到，放下吧"
              : "・選一張手牌出牌"}
          </p>
        )}

        {/* Player side */}
        <div className="mt-2 flex items-center justify-center gap-2">
          <span className="poker-total-chip">
            你 {game ? `${game.playerPoints} 分` : result ? `${result.playerPoints} 分` : ""}
          </span>
        </div>
        {game && game.playerCaptured.some((id) => redPointsOf(id) > 0) && (
          <div className="mt-1.5 flex flex-wrap justify-center gap-1" aria-label="你撿到的紅牌">
            {game.playerCaptured.filter((id) => redPointsOf(id) > 0).map((id, i) => (
              <PlayingCard key={`${id}-${i}`} id={id} w={24} />
            ))}
          </div>
        )}
        {game && (
          <div className="mt-3 flex flex-wrap justify-center gap-1.5 pt-2" role="group" aria-label="你的手牌">
            {hand.map((id) => (
              <PlayingCard
                key={id}
                id={id}
                w={46}
                selected={selected === id}
                onClick={busy ? undefined : () => setSelected(selected === id ? null : id)}
                ariaLabel={`手牌${cardName(id)}${redPointsOf(id) > 0 ? `，紅點${redPointsOf(id)}分` : ""}`}
              />
            ))}
          </div>
        )}
      </div>

      {events.length > 0 && (
        <div className="mt-2 space-y-0.5" aria-live="polite" aria-label="上一輪動作">
          {events.map((e, i) => (
            <p
              key={i}
              className={`text-center text-[13px] font-bold ${e.who === "player" ? "text-[#ffe9c9]" : "text-white/65"}`}
            >
              {rpEventText(e, opp?.short ?? "對手")}
            </p>
          ))}
        </div>
      )}
      {result && opp && (
        <p className="mt-2 text-center text-sm font-bold leading-relaxed text-white/90">
          {result.line}{" "}
          <span className="casino-mood-chip casino-mood-chip-up">
            {opp.short}好感 +{result.affectionGain}點
          </span>{" "}
          <MoodChip moodDelta={result.moodDelta} energyDelta={result.energyDelta} />
          {result.legacyRefund > 0 && (
            <span className="block text-xs text-white/70">
              舊局押注退回 {result.legacyRefund} 金幣
            </span>
          )}
        </p>
      )}
      {notice && (
        <p role="alert" className="mt-2 text-center text-sm font-bold text-[#ffb9cc]">{notice}</p>
      )}

      {game ? (
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            disabled={busy || selected === null}
            onClick={() => selected !== null && play.mutate({ card: selected, target: null })}
            aria-label={selected !== null ? `把${cardName(selected)}放到桌面` : "先選一張手牌"}
            className="casino-utility-btn flex-1 px-4 py-3 text-base disabled:opacity-40"
          >
            放到桌面
          </button>
          <button
            type="button"
            disabled={busy || selected === null || matchable.size === 0}
            onClick={() => {
              if (selected === null) return;
              const best = [...matchable].reduce((b, t) =>
                redPointsOf(t) > redPointsOf(b) ? t : b, [...matchable][0]!);
              play.mutate({ card: selected, target: best });
            }}
            aria-label="撿走配對的牌"
            className="casino-spin-btn flex-1 px-4 py-3 text-base disabled:opacity-40"
          >
            撿走！
          </button>
        </div>
      ) : (
        <div className="mt-3 flex items-center justify-center">
          <button
            type="button"
            disabled={busy}
            onClick={() => { setResult(null); start.mutate(); }}
            aria-label="開局，對手隨機是結束樂團四人之一，不押注"
            className="casino-spin-btn px-8 py-3 text-base disabled:opacity-40"
          >
            {result ? "再來一局" : "開局"}
          </button>
        </div>
      )}
      <p className="mt-3 text-center text-xs font-bold text-white/60">
        戰績 {rp.plays} 局・勝 {rp.wins}・平手 {rp.draws}
      </p>
    </PokerShell>
  );
}
