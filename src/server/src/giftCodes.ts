// 禮物箱序號 (2026-12-14, user request): the 禮物箱 button to the
// right of the 語音 switch opens a dialog where a code can be
// entered to claim a specific currency / item reward. The codes
// themselves are added here, in GIFT_CODES below, whenever 玩家
// designates a new one. Redemption is settled server-side in
// actions.ts (redeemGiftCode), each code is claimable once unless
// `repeatable` is set, and every claim is recorded in
// pet_state.gift_redemptions so it can never be farmed by
// re-entering the same code.
//
// To add a code, append one entry, e.g.:
//   {
//     code: "KITA-2026-OPEN",
//     title: "開幕禮包",
//     message: "玩家準備的開幕禮物，閃閃發亮！",
//     reward: { coins: 200, diamonds: 20 },
//   },
// Matching ignores letter case, spaces and hyphens, so
// "kita2026open" redeems the example above. Optional
// validFrom / validUntil are Taipei dates (YYYY-MM-DD, inclusive).

export interface GiftReward {
  // Currencies.
  coins?: number;
  diamonds?: number;
  cardFragments?: number; // 抽卡保底碎片
  battleCharges?: number; // 對戰次數
  // Ability stats: flat points, capped at 9,999 like every other
  // gain (the amount actually credited is what the result shows).
  band?: number;
  vocal?: number;
  guitar?: number;
  // Band progression.
  exp?: number; // 對戰經驗
  reputation?: number; // 聲望
  fans?: number; // 粉絲數
  // Condition, clamped to 0~100.
  energy?: number;
  mood?: number;
  hunger?: number;
  // Affection points (not levels), credited in full — the halving
  // in addAffection applies to everyday interactions, not gifts.
  affection?: {
    kita?: number;
    bocchi?: number;
    nijika?: number;
    ryo?: number;
  };
  // Items, by id from the existing catalogs:
  outfitId?: string; // features.ts OUTFITS — permanently unlocked
  shopItemId?: string; // features.ts SHOP_ITEMS — granted free, used at once
  cardId?: string; // cards.ts CARDS — one copy into the collection
}

export interface GiftCodeDef {
  code: string;
  // Display name shown in the dialog and the claim history.
  title: string;
  // Optional Kita line / note shown when the gift is claimed.
  message?: string;
  reward: GiftReward;
  // Taipei dates (YYYY-MM-DD, inclusive); omit for no window.
  validFrom?: string;
  validUntil?: string;
  // Default false: one claim per code, ever.
  repeatable?: boolean;
}

// 玩家未來新增的指定序號加在這裡。
export const GIFT_CODES: GiftCodeDef[] = [
  {
    // First code, designated by 玩家 on 2026-12-14: 100 coins +
    // 100 diamonds, claimable once (repeatable omitted = once).
    // Renamed from 第一組序號禮包 to 演唱會收入DAY1 the same day.
    code: "20261212",
    title: "演唱會收入DAY1",
    message: "哇，是禮物箱的第一組序號！玩家準備的禮物，閃閃發亮，謝謝你！",
    reward: { coins: 100, diamonds: 100 },
  },
  {
    // Second code, designated by 玩家 on 2026-12-18: 1,000 diamonds
    // only (no coins), claimable once (repeatable omitted = once).
    code: "20261218",
    title: "直播收入DAY1",
    message: "哇，直播收入入帳了！好多鑽石閃閃發亮，謝謝玩家、謝謝大家的支持！",
    reward: { diamonds: 1000 },
  },
  {
    // Third code, designated by 玩家 on 2026-12-19: 2,000 coins +
    // 1,000 diamonds, claimable once (repeatable omitted = once).
    code: "Xmas26",
    title: "26年聖誕禮物包",
    message: "聖誕快樂，玩家！禮物包拆開啦，金幣和鑽石都閃閃發亮，今年也謝謝你陪著我！",
    reward: { coins: 2000, diamonds: 1000 },
  },
  {
    // Fourth code, designated by 玩家 on 2026-12-21 for the 異界
    // 武鬥大會 launch: 1,000 diamonds only, claimable once
    // (repeatable omitted = once).
    code: "20261221",
    title: "異界夢境大禮包",
    message: "{name}{name}，異界的夢境大門打開啦！護道者們都在等你，這包鑽石拿去契約最強的那位吧！",
    reward: { diamonds: 1000 },
  },
  {
    // Fifth code, designated by 玩家 on 2026-12-22 for 冬至:
    // 2,000 coins + 500 diamonds, claimable once
    // (repeatable omitted = once).
    code: "26Dongzhi",
    title: "2026年冬至禮品",
    message: "冬至快樂，{name}！湯圓要吃甜甜的，禮品也送到啦，金幣和鑽石都閃閃發亮，謝謝你陪我過冬至！",
    reward: { coins: 2000, diamonds: 500 },
  },
  {
    // Sixth code, designated by 玩家 on 2026-12-24: 3,000 coins +
    // 3,000 diamonds, claimable once (repeatable omitted = once).
    code: "HappyX'mas26",
    title: "26年聖誕加碼大禮包",
    message: "聖誕快樂！加碼大禮包拆開啦，金幣和鑽石都閃閃發亮，今年也謝謝你陪著我！",
    reward: { coins: 3000, diamonds: 3000 },
  },
  {
    // Seventh code, designated by 玩家 on 2026-12-29 for 跨年:
    // 2,027 coins + 2,027 diamonds, claimable once
    // (repeatable omitted = once).
    code: "NewYear27",
    title: "27年跨年大禮包",
    message: "新年快樂！跨年大禮包拆開啦，金幣和鑽石都閃閃發亮，新的一年也一起加油喔！",
    reward: { coins: 2027, diamonds: 2027 },
  },
];

// Codes are matched forgivingly: full-width characters fold to
// half-width, letter case is ignored, and spaces / hyphens /
// underscores are dropped, so a code read off a screenshot or
// typed with the IME left on still redeems.
export function normalizeGiftCode(raw: string): string {
  return raw
    .replace(/[！-～]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[\s\-_'’]+/g, "")
    .toUpperCase();
}

export function findGiftCode(raw: string): GiftCodeDef | undefined {
  const wanted = normalizeGiftCode(raw);
  if (!wanted) return undefined;
  return GIFT_CODES.find((def) => normalizeGiftCode(def.code) === wanted);
}
