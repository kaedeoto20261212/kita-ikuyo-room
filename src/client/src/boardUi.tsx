// 留言板 (2026-12-17): public message board below the 主線劇情
// row. Players post under their chosen nickname (getPlayerName,
// 「主人」 when unset); only the author can reply or delete, from
// his own room (next batch) via the worker's BOARD_SECRET-gated
// endpoints — this player-side dialog has no admin entry at all.
// Author posts display as 喜多郁代 with an 作者 badge (2027-01-02;
// the worker also forces that name, this covers older payloads).
// Messages live in the Cloudflare worker + D1 behind
// /__board/messages; on the public site that is same-origin,
// elsewhere (room preview) it calls the public origin, which the
// worker allows via CORS.

import { useCallback, useEffect, useRef, useState } from "react";
import { MessagesSquare, RotateCw, Send, X } from "lucide-react";
import { getPlayerName } from "./localSave";
import { WOOD_STYLE } from "./woodStyle";

type BoardReply = { id: number; body: string; createdAt: number };
type BoardMessage = {
  id: number;
  name: string;
  body: string;
  createdAt: number;
  isAuthor?: boolean;
  replies: BoardReply[];
};

const BOARD_ORIGIN =
  window.location.hostname === "kita-ikuyo-room.ikuyo777.workers.dev"
    ? ""
    : "https://kita-ikuyo-room.ikuyo777.workers.dev";
const PAGE_SIZE = 20;
const MAX_LEN = 300;
// Refresh cooldown (2026-12-18 anti-spam): one press, then the
// button stays disabled for ~3s so it cannot be hammered.
const REFRESH_COOLDOWN_S = 3;

const timeFmt = new Intl.DateTimeFormat("zh-TW", {
  timeZone: "Asia/Taipei",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

async function boardFetch(path: string, init?: RequestInit) {
  let res: Response;
  try {
    res = await fetch(`${BOARD_ORIGIN}${path}`, init);
  } catch {
    throw new Error("連不上留言板，檢查網路後再試一次");
  }
  const data = (await res.json().catch(() => null)) as
    | Record<string, unknown>
    | null;
  if (!res.ok) {
    throw new Error(
      typeof data?.error === "string" ? data.error : "連不上留言板，稍後再試",
    );
  }
  return data;
}

export function BoardDialog({ onClose }: { onClose: () => void }) {
  const [messages, setMessages] = useState<BoardMessage[] | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [loadingMore, setLoadingMore] = useState(false);
  const [draft, setDraft] = useState("");
  const [refreshCooldown, setRefreshCooldown] = useState(0);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const playerName = getPlayerName();

  const loadFirst = useCallback(async () => {
    setLoadError("");
    try {
      const data = await boardFetch(
        `/__board/messages?limit=${PAGE_SIZE}`,
      );
      setMessages((data?.messages as BoardMessage[]) ?? []);
      setHasMore(Boolean(data?.hasMore));
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "連不上留言板，稍後再試");
    }
  }, []);

  useEffect(() => {
    void loadFirst();
  }, [loadFirst]);

  useEffect(() => {
    if (refreshCooldown <= 0) return;
    const t = window.setTimeout(
      () => setRefreshCooldown((s) => Math.max(0, s - 1)),
      1000,
    );
    return () => window.clearTimeout(t);
  }, [refreshCooldown]);

  const refresh = () => {
    if (refreshCooldown > 0) return;
    setRefreshCooldown(REFRESH_COOLDOWN_S);
    void loadFirst();
  };

  const loadMore = async () => {
    const last = messages?.[messages.length - 1];
    if (!last || loadingMore) return;
    setLoadingMore(true);
    try {
      const data = await boardFetch(
        `/__board/messages?limit=${PAGE_SIZE}&before=${last.id}`,
      );
      const older = (data?.messages as BoardMessage[]) ?? [];
      setMessages((prev) => [...(prev ?? []), ...older]);
      setHasMore(Boolean(data?.hasMore));
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "連不上留言板，稍後再試");
    } finally {
      setLoadingMore(false);
    }
  };

  const send = async () => {
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setSendError("");
    try {
      const data = await boardFetch("/__board/messages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: playerName, body }),
      });
      const created = data?.message as BoardMessage | undefined;
      if (created) {
        setMessages((prev) => [created, ...(prev ?? [])]);
        setDraft("");
        listRef.current?.scrollTo({ top: 0 });
      }
    } catch (e) {
      setSendError(e instanceof Error ? e.message : "送出失敗，稍後再試");
    } finally {
      setSending(false);
    }
  };

  const draftLen = [...draft.trim()].length;

  return (
    <div
      className="fixed inset-0 z-50 flex bg-black/70 p-3 pb-safe"
      role="dialog"
      aria-label="留言板"
    >
      <div className="mx-auto flex w-full max-w-xl flex-col rounded-[28px] bg-[var(--surface)] p-4 shadow-2xl ring-1 ring-black/5 dark:ring-white/10">
        <div className="flex items-center gap-2">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white shadow-[0_6px_18px_rgba(124,79,38,0.45),inset_0_1px_0_rgba(255,255,255,0.4)]"
            style={WOOD_STYLE}
          >
            <MessagesSquare size={20} aria-hidden />
          </span>
          <h2 className="min-w-0 flex-1 truncate text-xl font-black">留言板</h2>
          <button
            type="button"
            onClick={refresh}
            disabled={refreshCooldown > 0}
            aria-label={
              refreshCooldown > 0
                ? `重新整理留言，冷卻 ${refreshCooldown} 秒`
                : "重新整理留言"
            }
            className="flex h-10 shrink-0 items-center gap-1 rounded-full bg-black/[0.05] px-3 text-sm font-black tabular-nums transition-transform active:scale-95 disabled:opacity-45 dark:bg-white/10"
          >
            <RotateCw
              size={15}
              aria-hidden
              className={refreshCooldown > 0 ? "animate-spin" : undefined}
              style={
                refreshCooldown > 0
                  ? { animationDuration: "1.2s" }
                  : undefined
              }
            />
            {refreshCooldown > 0 ? `${refreshCooldown}s` : "重新整理"}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉留言板"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/[0.05] transition-transform active:scale-95 dark:bg-white/10"
          >
            <X size={19} aria-hidden />
          </button>
        </div>

        <div ref={listRef} className="mt-3 min-h-0 flex-1 overflow-y-auto pr-0.5">
          {messages === null && !loadError && (
            <p role="status" className="py-10 text-center text-sm font-black text-[var(--dim)]">
              載入中…
            </p>
          )}
          {loadError && messages === null && (
            <div className="py-10 text-center">
              <p className="text-sm font-black text-[var(--dim)]">{loadError}</p>
              <button
                type="button"
                onClick={refresh}
                disabled={refreshCooldown > 0}
                className="mt-3 rounded-full bg-black/[0.06] px-4 py-2 text-sm font-black tabular-nums transition-transform active:scale-95 disabled:opacity-45 dark:bg-white/10"
              >
                {refreshCooldown > 0
                  ? `重新載入（${refreshCooldown}s）`
                  : "重新載入"}
              </button>
            </div>
          )}
          {messages !== null && messages.length === 0 && (
            <p className="py-10 text-center text-sm font-black text-[var(--dim)]">
              還沒有留言，來留第一則吧🎸
            </p>
          )}
          <div className="space-y-2.5">
            {(messages ?? []).map((m) => (
              <article
                key={m.id}
                className="rounded-3xl bg-black/[0.04] px-3.5 py-3 dark:bg-white/[0.07]"
              >
                <p className="flex flex-wrap items-center gap-x-2">
                  <span className="text-sm font-black">
                    {m.isAuthor ? "喜多郁代" : m.name}
                  </span>
                  {m.isAuthor && (
                    <span
                      className="rounded-md px-1.5 py-0.5 text-[11px] font-black text-white"
                      style={WOOD_STYLE}
                    >
                      作者
                    </span>
                  )}
                  <time className="text-[11px] font-bold tabular-nums text-[var(--dim)]">
                    {timeFmt.format(m.createdAt)}
                  </time>
                </p>
                <p className="mt-1 whitespace-pre-wrap break-words text-[15px] font-medium leading-relaxed">
                  {m.body}
                </p>
                {m.replies.map((r) => (
                  <div
                    key={r.id}
                    className="mt-2.5 rounded-2xl bg-[#f3e2c7] px-3 py-2.5 dark:bg-[#4a3520]"
                  >
                    <p className="flex flex-wrap items-baseline gap-x-2">
                      <span
                        className="rounded-md px-1.5 py-0.5 text-[11px] font-black text-white"
                        style={WOOD_STYLE}
                      >
                        作者回覆
                      </span>
                      <time className="text-[11px] font-bold tabular-nums text-[#8a6a45] dark:text-[#d8b98a]">
                        {timeFmt.format(r.createdAt)}
                      </time>
                    </p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-[15px] font-medium leading-relaxed">
                      {r.body}
                    </p>
                  </div>
                ))}
              </article>
            ))}
          </div>
          {hasMore && (
            <button
              type="button"
              disabled={loadingMore}
              onClick={() => void loadMore()}
              className="mt-3 w-full rounded-2xl bg-black/[0.06] py-2.5 text-sm font-black transition-transform active:scale-[0.98] disabled:opacity-50 dark:bg-white/10"
            >
              {loadingMore ? "載入中…" : "載入更多留言"}
            </button>
          )}
          {loadError && messages !== null && (
            <p role="alert" className="mt-2 text-center text-sm font-black text-[#c0392b] dark:text-[#ff9d8a]">
              {loadError}
            </p>
          )}
        </div>

        <div className="mt-3 shrink-0 border-t border-black/[0.06] pt-3 dark:border-white/10">
          {sendError && (
            <p role="alert" className="mb-2 text-sm font-black text-[#c0392b] dark:text-[#ff9d8a]">
              {sendError}
            </p>
          )}
          <div className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <label htmlFor="board-draft" className="sr-only">
                留言內容（以「{playerName}」的身分留言）
              </label>
              <textarea
                id="board-draft"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={2}
                maxLength={MAX_LEN + 50}
                placeholder={`以「${playerName}」留言：感想或遊戲問題…`}
                className="w-full resize-none rounded-2xl bg-black/[0.05] px-3.5 py-2.5 text-[15px] font-medium leading-relaxed outline-none placeholder:text-[var(--dim)] focus:ring-2 focus:ring-[#96622f]/50 dark:bg-white/10"
              />
            </div>
            <button
              type="button"
              disabled={sending || draftLen === 0 || draftLen > MAX_LEN}
              onClick={() => void send()}
              aria-label="送出留言"
              className="flex h-11 shrink-0 items-center gap-1.5 rounded-2xl px-4 text-sm font-black text-white shadow-md transition-transform active:scale-95 disabled:opacity-45"
              style={WOOD_STYLE}
            >
              <Send size={15} aria-hidden />
              {sending ? "送出中…" : "送出"}
            </button>
          </div>
          <p className="mt-1.5 text-right text-[11px] font-bold tabular-nums text-[var(--dim)]">
            {draftLen}/{MAX_LEN}
          </p>
        </div>
      </div>
    </div>
  );
}
