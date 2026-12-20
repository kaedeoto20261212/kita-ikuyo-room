// 消消樂 (2026-12-20, 玩家's spec): a match-3 board （交換相鄰
// 圖案、三消連鎖）, 50 moves per game (was 100, 玩家 2026-12-20 改 50 步). Finishing a game pays 50
// room coins. Anti-farm: the server issues one game id per start
// (starting a new game abandons the old id, which can then never
// settle), the reward pays once per id, a game finished
// implausibly fast (<30s for 50 moves; the swap/clear animations alone take longer) earns nothing, and the
// 50-coin reward itself has a 30-minute cooldown — the board
// stays playable for score any time, only the coins wait. That
// caps coin income at 100/hour, in line with the room's other
// repeatable earners （對戰次數每20分鐘、互動冷卻每1小時）.
// The board itself lives on the client (client/src/match3Ui.tsx,
// lazy-loaded); the client reports the final score, same trust
// level as 日麻館 reporting its final rank.

export const MATCH3_MOVES = 50;
export const MATCH3_REWARD = 50;
export const MATCH3_REWARD_COOLDOWN_MS = 30 * 60_000;
export const MATCH3_MIN_DURATION_MS = 30_000;
export const MATCH3_MAX_SCORE = 200_000;

export interface Match3State {
  activeId: string | null;
  startedAt: string | null;
  lastRewardAt: string | null;
  plays: number;
  bestScore: number;
}

export const EMPTY_MATCH3_STATE: Match3State = {
  activeId: null,
  startedAt: null,
  lastRewardAt: null,
  plays: 0,
  bestScore: 0,
};

export function parseMatch3State(raw: string | null): Match3State {
  if (!raw) return { ...EMPTY_MATCH3_STATE };
  try {
    const v: unknown = JSON.parse(raw);
    if (!v || typeof v !== "object") return { ...EMPTY_MATCH3_STATE };
    const s = v as Partial<Match3State>;
    const num = (x: unknown) =>
      typeof x === "number" && Number.isFinite(x) ? Math.max(0, Math.floor(x)) : 0;
    const str = (x: unknown) => (typeof x === "string" && x ? x : null);
    return {
      activeId: str(s.activeId),
      startedAt: str(s.startedAt),
      lastRewardAt: str(s.lastRewardAt),
      plays: num(s.plays),
      bestScore: num(s.bestScore),
    };
  } catch {
    return { ...EMPTY_MATCH3_STATE };
  }
}

// When the next 50-coin reward becomes available (ISO), or null
// when it is ready now.
export function match3RewardReadyAt(state: Match3State, now: Date): string | null {
  if (!state.lastRewardAt) return null;
  const ready = new Date(state.lastRewardAt).getTime() + MATCH3_REWARD_COOLDOWN_MS;
  return ready > now.getTime() ? new Date(ready).toISOString() : null;
}

export interface FinishMatch3Result {
  state: Match3State;
  reward: number;
  // "cooldown" = finished fine but the 30-minute reward window
  // has not reopened; "too-fast" = settled too quickly to earn.
  rewardNote: "paid" | "cooldown" | "too-fast";
  bestScore: number;
  newBest: boolean;
}

export function finishMatch3Game(
  state: Match3State,
  gameId: string,
  score: number,
  now: Date,
): FinishMatch3Result | null {
  if (!state.activeId || state.activeId !== gameId) return null;
  const startedMs = state.startedAt ? new Date(state.startedAt).getTime() : 0;
  const durationMs = startedMs > 0 ? now.getTime() - startedMs : 0;
  const cleanScore = Math.max(0, Math.min(MATCH3_MAX_SCORE, Math.floor(score)));
  const newBest = cleanScore > state.bestScore;
  const readyAt = match3RewardReadyAt(state, now);
  let reward = 0;
  let rewardNote: FinishMatch3Result["rewardNote"];
  if (durationMs < MATCH3_MIN_DURATION_MS) {
    rewardNote = "too-fast";
  } else if (readyAt) {
    rewardNote = "cooldown";
  } else {
    reward = MATCH3_REWARD;
    rewardNote = "paid";
  }
  return {
    reward,
    rewardNote,
    bestScore: Math.max(state.bestScore, cleanScore),
    newBest,
    state: {
      activeId: null,
      startedAt: null,
      lastRewardAt: reward > 0 ? now.toISOString() : state.lastRewardAt,
      plays: state.plays + 1,
      bestScore: Math.max(state.bestScore, cleanScore),
    },
  };
}

export function match3ForRoom(state: Match3State, now: Date) {
  return {
    moves: MATCH3_MOVES,
    reward: MATCH3_REWARD,
    rewardReadyAt: match3RewardReadyAt(state, now),
    plays: state.plays,
    bestScore: state.bestScore,
  };
}
