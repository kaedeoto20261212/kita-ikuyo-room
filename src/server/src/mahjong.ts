// 日麻館 coin economy (2026-12-15, 玩家's rules): starting a
// tonpuu-sen match costs 100 room coins (the selection screen shows
// just 「入場100金幣」); finishing the match pays by the picked
// character's final rank — 1st +300, 2nd +200, 3rd +150, 4th +1.
// The server issues one match id per paid entry and only that id
// can settle, exactly once: finishing consumes the active match,
// and a repeat finish of the same id (settlement screen re-entry,
// refresh, lost response) reports the original rank/reward without
// crediting again. Closing/leaving mid-match never calls finish,
// so the entry fee is kept and no rank reward is paid; starting a
// new match overwrites the abandoned one, whose id can then never
// settle. The game itself (rules, AI, final standings incl. oka /
// uma / tie-break by seat) lives on the client in
// client/src/mahjongGame.ts; the client reports the picked
// character's rank (1-4) from those standings.

export const MAHJONG_ENTRY_FEE = 100;
export const MAHJONG_RANK_REWARDS = [300, 200, 150, 1] as const;
// Character index order matches client PLAYER_NAMES
// (0 喜多郁代 / 1 伊地知虹夏 / 2 山田涼 / 3 後藤一里).
export const MAHJONG_CHARACTERS = [
  "喜多郁代",
  "伊地知虹夏",
  "山田涼",
  "後藤一里",
] as const;

export interface MahjongActiveMatch {
  id: string;
  character: number;
  startedAt: string;
}

export interface MahjongSettlement {
  id: string;
  character: number;
  rank: number;
  reward: number;
}

export interface MahjongState {
  active: MahjongActiveMatch | null;
  lastSettled: MahjongSettlement | null;
  matchesStarted: number;
  matchesFinished: number;
}

export const EMPTY_MAHJONG_STATE: MahjongState = {
  active: null,
  lastSettled: null,
  matchesStarted: 0,
  matchesFinished: 0,
};

function isCharacter(v: unknown): v is number {
  return typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 4;
}

export function parseMahjongState(raw: string | null): MahjongState {
  if (!raw) return { ...EMPTY_MAHJONG_STATE };
  try {
    const v: unknown = JSON.parse(raw);
    if (!v || typeof v !== "object") return { ...EMPTY_MAHJONG_STATE };
    const s = v as Partial<MahjongState>;
    const active =
      s.active &&
      typeof s.active.id === "string" &&
      s.active.id.length > 0 &&
      isCharacter(s.active.character)
        ? {
            id: s.active.id,
            character: s.active.character,
            startedAt:
              typeof s.active.startedAt === "string" ? s.active.startedAt : "",
          }
        : null;
    const lastSettled =
      s.lastSettled &&
      typeof s.lastSettled.id === "string" &&
      s.lastSettled.id.length > 0 &&
      isCharacter(s.lastSettled.character) &&
      typeof s.lastSettled.rank === "number" &&
      s.lastSettled.rank >= 1 &&
      s.lastSettled.rank <= 4 &&
      typeof s.lastSettled.reward === "number"
        ? {
            id: s.lastSettled.id,
            character: s.lastSettled.character,
            rank: Math.floor(s.lastSettled.rank),
            reward: Math.max(0, Math.floor(s.lastSettled.reward)),
          }
        : null;
    return {
      active,
      lastSettled,
      matchesStarted: Math.max(0, Math.floor(s.matchesStarted ?? 0)),
      matchesFinished: Math.max(0, Math.floor(s.matchesFinished ?? 0)),
    };
  } catch {
    return { ...EMPTY_MAHJONG_STATE };
  }
}

export function mahjongRewardForRank(rank: number): number {
  if (!Number.isInteger(rank) || rank < 1 || rank > 4) return 0;
  return MAHJONG_RANK_REWARDS[rank - 1] ?? 0;
}

export type StartMahjongResult =
  | { ok: true; state: MahjongState; coins: number }
  | { ok: false; reason: "insufficient" | "bad-character" };

// Charge the entry fee and open a settleable match. Any previous
// unfinished match is abandoned (fee kept, never settleable).
export function startMahjongMatch(
  state: MahjongState,
  coins: number,
  character: number,
  matchId: string,
  startedAt: string,
): StartMahjongResult {
  if (!isCharacter(character)) return { ok: false, reason: "bad-character" };
  if (coins < MAHJONG_ENTRY_FEE) return { ok: false, reason: "insufficient" };
  return {
    ok: true,
    coins: coins - MAHJONG_ENTRY_FEE,
    state: {
      ...state,
      active: { id: matchId, character, startedAt },
      matchesStarted: state.matchesStarted + 1,
    },
  };
}

export type FinishMahjongResult =
  | {
      kind: "settled";
      state: MahjongState;
      character: number;
      rank: number;
      reward: number;
    }
  | { kind: "already"; character: number; rank: number; reward: number }
  | { kind: "unknown" };

// Settle a finished match by final rank. Only the active match id
// pays, and paying consumes it; the same id again is "already"
// (report the original settlement, credit nothing). An abandoned
// or never-issued id is "unknown" and pays nothing.
export function finishMahjongMatch(
  state: MahjongState,
  matchId: string,
  rank: number,
): FinishMahjongResult {
  if (state.active && state.active.id === matchId) {
    const reward = mahjongRewardForRank(rank);
    const settlement: MahjongSettlement = {
      id: matchId,
      character: state.active.character,
      rank,
      reward,
    };
    return {
      kind: "settled",
      character: settlement.character,
      rank,
      reward,
      state: {
        ...state,
        active: null,
        lastSettled: settlement,
        matchesFinished: state.matchesFinished + 1,
      },
    };
  }
  if (state.lastSettled && state.lastSettled.id === matchId) {
    return {
      kind: "already",
      character: state.lastSettled.character,
      rank: state.lastSettled.rank,
      reward: state.lastSettled.reward,
    };
  }
  return { kind: "unknown" };
}

export function mahjongForRoom() {
  return {
    entryFee: MAHJONG_ENTRY_FEE,
    rankRewards: [...MAHJONG_RANK_REWARDS],
  };
}
