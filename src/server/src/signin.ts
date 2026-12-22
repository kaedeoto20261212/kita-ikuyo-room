// 每日簽到 (2026-12-22 玩家定案，數字改版取代同日 +50/+1 版):
// 首次進房簽到 +100 金幣 +100 鑽石，連續天數每多 1 天兩者
// 各 +3（第 1 天各 100、第 2 天各 103、第 3 天各 106…），
// 連續加成上限 +90、連續 30 天起各 190 封頂；斷簽（上次簽到不是昨天）
// 重置為第 1 天。同日重進不重複領取。舊存檔沒有簽到欄位
// （signinDay null / signinStreak 缺失）視為未簽到、連續 0 天，
// 第一次進房照第 1 天領，不壞存檔。
export const SIGNIN_BASE = 100;
export const SIGNIN_STEP = 3;
export const SIGNIN_CAP = 190;
export const SIGNIN_CAP_STREAK = 30;

export function signinRewardAmount(streak: number): number {
  if (!Number.isFinite(streak) || streak < 1) return 0;
  if (streak >= SIGNIN_CAP_STREAK) return SIGNIN_CAP;
  return SIGNIN_BASE + SIGNIN_STEP * (Math.floor(streak) - 1);
}

function previousDay(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export interface SigninSettlement {
  claimed: boolean;
  streak: number;
  coins: number;
  diamonds: number;
}

export function settleSignin(
  prevDay: string | null | undefined,
  prevStreak: number | null | undefined,
  today: string,
): SigninSettlement {
  const cleanStreak =
    typeof prevStreak === "number" && Number.isFinite(prevStreak) && prevStreak > 0
      ? Math.floor(prevStreak)
      : 0;
  if (prevDay === today) {
    // Already signed in today: never pay twice.
    return { claimed: false, streak: Math.max(1, cleanStreak), coins: 0, diamonds: 0 };
  }
  const streak = prevDay === previousDay(today) ? cleanStreak + 1 : 1;
  const amount = signinRewardAmount(streak);
  return { claimed: true, streak, coins: amount, diamonds: amount };
}
