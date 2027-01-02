// 喜多郁代的電子寵物房間 — server actions.
//
// One pet_state row holds her 精神/心情/肚子, the current dialogue line
// (Traditional Chinese), today's
// visiting bandmate, the player display name （右上角名字徽章，
// 2027-01-02 取代地區天氣徽章；天氣顯示功能已刪除）, interaction
// cooldown timestamps, and any pending random event. Stats drift down
// gently with elapsed time (精神 very slowly, 心情/肚子 faster;
// kind floors — she never gets miserable). Random events (1879 in the
// gacha pool: story 252, Taiwan travel 264 incl. the ten old walk
// spots, Japan travel 253, onsen 71, concert 81 incl. the rare
// four-person concert special, battle win/lose 100, world travel 155,
// world tour concerts 152, world festivals 56, special activities 54,
// adventure 200 since 2026-12-14: 登山健行 48, 海邊游泳 40,
// 百貨購物 32, 夜店駐唱 32, 聯合演出 48; 台灣百岳 108 since
// 2026-12-14: 27 Taiwan peaks x 4 variants; weekly batch 2026-12-23:
// 手作工坊/寵物照顧/傳統工藝/科學實驗各20; weekly batch 2026-12-30:
// +28 into existing categories and 園藝與花草 11, 桌遊與益智 10,
// 天文與宇宙 10, 農場與田園 10; album total 1990 with the 111
// coastal walk events)
// trigger on
// entering the room,
// after interactions, on the client's periodic refresh, or manually;
// recent event ids are remembered so they don't repeat back to back.
// refreshRoom rotates the visitor and settles drift.

import { defineAction, z, desc, eq, lt, type ActionsModule, type Ctx } from "./sdkShim";
import { getMeta } from "../../client/src/localSave";
import * as schema from "./schema";
import {
ALL_EVENTS,
CHAT_LINES,
COAST_EVENT_DEFS,
CONCERT_EVENT,
EVENTS,
FOODS,
GREETING_LINES,
GUITAR_LINES,
GUITAR_TIRED,
REST_LINES,
VISIT_LINES,
type EventDef,
type Line,
} from "./lines";
import {
ACHIEVEMENTS, AFFECTION_CHAT_LINES, AFFECTION_MAX_LEVEL, BATTLE_LOSE_LINES, BATTLE_WIN_LINES,
CATEGORY_LABEL, CONCERT_EVENT_IDS,
DREAMS, FESTIVALS, GACHA_COST,
BATTLE_WIN_EXP_BASE, BATTLE_WIN_EXP_GROWTH, BATTLE_WIN_RANDOM_MEAN, BATTLE_WIN_REP_BASE, BATTLE_WIN_REP_GROWTH,
DEFAULT_ROOM_DECO, OUTFITS, OUTFIT_CATEGORY_LABEL, RANKS, RECIPES, RIVAL_BANDS, ROOM_DECOS, ROOM_DECO_PRICE, SHOP_ITEMS, TASK_POOL, affectionLevel, affectionPointsForLevel, affectionProgress, categoryOf, festivalOn,
rankIndexOf, type Category,
} from "./features";
import { drawTarotReading, type TarotReading } from "./tarot";
import { settleSignin } from "./signin";
import { GROUP_CHATS } from "./groupChats";
import {
CARDS, CARD_CHARACTERS, CARD_DRAW_COST, CARD_DRAW_TEN_COST, CARD_PITY_FRAGMENTS,
CARD_RARITIES, drawCardDef, parseOwnedCards, settleCardDraw,
} from "./cards";
import { MUSIC_ACTIVITY_SLUGS } from "./events-festival";
import {
findGiftCode, normalizeGiftCode, type GiftCodeDef,
} from "./giftCodes";
import {
RHYTHM_FIRST_CLEAR_COINS, RHYTHM_FIRST_CLEAR_DIAMONDS, RHYTHM_SONGS,
parseRhythmRecords, rhythmForRoom, rhythmGuitarGain, rhythmNoteCount,
rhythmRecordKey,
} from "./rhythm";
import {
MAHJONG_CHARACTERS, MAHJONG_ENTRY_FEE,
finishMahjongMatch, mahjongForRoom, parseMahjongState, startMahjongMatch,
} from "./mahjong";
import {
SCRATCH_JACKPOT, SCRATCH_LINES_BIG, SCRATCH_LINES_JACKPOT,
SCRATCH_LINES_LOSE, SCRATCH_LINES_WIN, SCRATCH_PRICE, SCRATCH_THEMES,
SCRATCH_TIER_PRIZES, SLOT_BETS, SLOT_LINES_BIG, SLOT_LINES_FREE,
SLOT_LINES_LOSE, SLOT_LINES_WIN, SLOT_PAYTABLE, drawScratchTicket,
parseCasino, scratchFace, spinSlot,
type CasinoState,
} from "./casino";

import {
BET_STAKES, CHASE_TRAIN_PCT, CONDITION_LABEL, MAX_RACES, RACE_ENTRY_FEE, RACE_PRIZES,
RETIRED_CAP, STAT_KEYS, STAT_LABEL, TRAIN_POINTS, TRAIN_ROUNDS,
ensureHorseCards, horseForRoom, parseHorseState, retireRecord,
rollTrainEvent, settleRace,
type Horse, type HorseState,
} from "./horse";
import {
MATCH3_MOVES, MATCH3_REWARD, finishMatch3Game, match3ForRoom,
parseMatch3State,
} from "./match3";
import {
BJ_LINES_BLACKJACK, BJ_LINES_LOSE, BJ_LINES_PUSH, BJ_LINES_WIN,
POKER_BETS, RP_LINES, RP_OPPONENT_NAMES, RP_OPPONENT_SHORT,
actBlackjack, dealBlackjack, dealRedPoint, parsePokerState,
playRedPoint, pokerForRoom,
type BjSettle, type PokerState, type RpSettle,
} from "./poker";
import {
BUDOKAI_REWARDS, MAX_SKILLS, REFRESH_COST, ROUND_LABELS, SHOP_REFRESH_COST,
TRAIN_POINTS as BUDOKAI_TRAIN_POINTS, TRAIN_ROUNDS as BUDOKAI_TRAIN_ROUNDS,
battleTurn, budokaiForRoom, bumpGradeUsage, ensureCandidates, ensureShops, equipmentById,
parseBudokaiState, rarityLabel, rollCandidates, rollEquipStock,
rollSkillStock, skillById, startBattle, trainRound,
type BudokaiState, type Guardian, type RetiredRecord,
} from "./budokai";


const FRIENDS = ["後藤一里", "伊地知虹夏", "山田涼"] as const;
type Friend = (typeof FRIENDS)[number];

const HOUR = 3_600_000;
const RENAME_COST = 100; // 改名費用 100 鑽石（2027-01-02）
// 2026-12-12: 餵食/陪練/休息/聊天/散步統一冷卻 1 小時
// （聊天原本無冷卻，依使用者要求也改 1 小時）。樂團對戰原本也
// 是 1 小時冷卻，2026-12-13 改為累積次數（先每 30 分鐘 1 次、
// 同日再改每 20 分鐘 1 次）、可累積（見下方 battleChargeInfo），
// 不再走冷卻，介面也不顯示冷卻倒數。
const COOLDOWNS = {
  feed: 1 * HOUR,
  guitar: 1 * HOUR,
  rest: 1 * HOUR,
  chat: 1 * HOUR,
  walk: 1 * HOUR,
  visit: 1 * HOUR,
} as const;
type CooldownKind = keyof typeof COOLDOWNS;
const COOLDOWN_LABEL: Record<CooldownKind, string> = {
  feed: "餵食",
  guitar: "陪練",
  rest: "休息",
  chat: "聊天",
  walk: "散步",
  visit: "團員來訪",
};
const BATTLE_CHARGE_MS = 20 * 60_000; // 對戰次數每 20 分鐘 +1（2026-12-13 由 30 分鐘改）
const EVENT_COOLDOWN = 8 * 60_000;
const CONCERT_CHANCE = 0.04;

const eventResponse = z.object({
  id: z.string(),
  title: z.string(),
  image: z.string(),
  special: z.boolean(),
  speaker: z.string(),
  dialogue: z.string(),
  // Voice (2026-12-13, irodori-cpu cute Japanese voice restored):
  // category picks the representative category clip for the event
  // card; voiceKey is the dialogue line key (exact clip when one
  // was recorded, e.g. the four-person concert special).
  category: z.string(),
  voiceKey: z.string(),
  choices: z.array(z.object({ label: z.string() })),
});

const roomResponse = z.object({
  energy: z.number(),
  mood: z.number(),
  hunger: z.number(),
  dialogue: z.string(),
  speaker: z.string(),
  // Key of the current dialogue line, for the restored Japanese
  // voice clips (client/src/voice.ts resolves exact clips and
  // representative fallbacks). Null on very old rows.
  voiceKey: z.string().nullable(),
  visitor: z.string().nullable(),
  // 使用者名字 (2027-01-02): shown in the header badge where the
  // weather used to be (weather display removed); tapping it opens
  // the rename dialog, which costs renameCost diamonds. Public
  // version defaults to the player's nickname （主人 if unset).
  userName: z.string(),
  renameCost: z.number(),
  counts: z.object({
    feed: z.number(),
    guitar: z.number(),
    rest: z.number(),
    chat: z.number(),
    walk: z.number(),
    visit: z.number(),
    event: z.number(),
    battle: z.number(),
    battleWins: z.number(),
    tarot: z.number(),
    cardDraws: z.number(),
  }),
  // Cooldown end times (ISO) per interaction; null when ready to use.
  cooldowns: z.object({
    feed: z.string().nullable(),
    guitar: z.string().nullable(),
    rest: z.string().nullable(),
    chat: z.string().nullable(),
    walk: z.string().nullable(),
    visit: z.string().nullable(),
    // Legacy shape: null while a battle charge is available, else
    // the instant the next charge lands. Prefer battleCharges below.
    battle: z.string().nullable(),
  }),
  // Battle charges (2026-12-13): +1 every 20 minutes, uncapped,
  // accruing offline. available counts charges usable right now;
  // nextAt is when the next one lands. Since 2026-12-14 one battle
  // press consumes ALL available charges at once (not 1) and the
  // settlement is multiplied by that count. opponentMin/opponentMax are
  // the rival rank labels reachable now (our rank -30% ~ +150%, min 1 rank each way).
  battleCharges: z.object({
    available: z.number(),
    nextAt: z.string(),
    intervalMinutes: z.number(),
    opponentMin: z.string(),
    opponentMax: z.string(),
    // Win-rate matchmaking (2026-12-13): total + recent (last 10)
    // win rates bias the rival draw inside the -30% ~ +150% range, measured
    // against the 55% baseline (above = stronger rivals, below =
    // weaker). winRate is the actual total % (0 before any battle).
    baselineWinRate: z.number(),
    winRate: z.number(),
    recentWinRate: z.number().nullable(),
    recentBattles: z.number(),
    matchLabel: z.string(),
    matchNote: z.string(),
    // Win streak + next win's single-battle coin payout
    // (2026-12-13): a win pays 10 coins, +10% for each consecutive
    // win beyond the first (1連勝 10, 2連勝 11, 3連勝 12 …),
    // multiplied by all charges consumed at once since
    // 2026-12-14; a loss resets the streak.
    winStreak: z.number(),
    nextWinCoins: z.number(),
    nextWinBonusPct: z.number(),
  }),
  // Ability stats （樂團/唱功/吉他， cap 9,999) and band rank. Since
  // 2026-12-13 the subtitle under the rank bar shows the next rank's
  // experience/reputation requirements with current progress, so the
  // battle experience total and next thresholds are exposed (null at
  // the top rank); hint remains the top-rank line.
  stats: z.object({ band: z.number(), vocal: z.number(), guitar: z.number(), cap: z.number() }),
  rank: z.object({
    label: z.string(),
    index: z.number(),
    nextLabel: z.string().nullable(),
    reputation: z.number(),
    exp: z.number(),
    nextExp: z.number().nullable(),
    nextRep: z.number().nullable(),
    hint: z.string(),
  }),
  // Ability gains from the action that produced this response.
  growth: z.object({ band: z.number(), vocal: z.number(), guitar: z.number() }),
  // Daily ability decay settled by this response (first entry of the
  // Taipei day); null when nothing was settled.
  statDecay: z.object({
    band: z.number(), vocal: z.number(), guitar: z.number(),
    bandPct: z.number(), vocalPct: z.number(), guitarPct: z.number(),
  }).nullable(),
  // Daily affection decay settled by this response (first entry of
  // the Taipei day, 2026-12-13): each member's level dropped a
  // random 1~3 levels (floored at LV1, so drop can be smaller);
  // null when nothing was settled.
  affectionDecay: z.object({
    kita: z.object({ from: z.number(), to: z.number(), drop: z.number() }),
    bocchi: z.object({ from: z.number(), to: z.number(), drop: z.number() }),
    nijika: z.object({ from: z.number(), to: z.number(), drop: z.number() }),
    ryo: z.object({ from: z.number(), to: z.number(), drop: z.number() }),
  }).nullable(),
  // Current shop shelf (8 of 50 one-use items); stock refreshes every
  // 300 minutes while prices fluctuate once per
  // Taipei day: basePrice is the item's 原價， price today's 現價 and
  // pricePct today's signed % change vs base (no amount clamp).
  // priceDay is the Taipei date the prices belong to; nextRefreshAt
  // is the ISO instant the shelf next changes, for the countdown.
  shop: z.object({
    items: z.array(z.object({
      id: z.string(), name: z.string(), desc: z.string(),
      price: z.number(), basePrice: z.number(), pricePct: z.number(),
      effectLabel: z.string(),
    })),
    priceDay: z.string(),
    nextRefreshAt: z.string(),
    // 佈置 shelf (2026-12-18): every deco (default first, price 0)
    // with owned/equipped flags; onShelf marks the random subset
    // buyable this 300-minute slot (fixed 1,000 coins).
    decos: z.array(z.object({
      id: z.string(), name: z.string(), desc: z.string(),
      price: z.number(), owned: z.boolean(), equipped: z.boolean(),
      onShelf: z.boolean(),
    })),
  }),
  shopResult: z.object({ name: z.string(), text: z.string() }).nullable(),
  // Daily tarot (2026-12-12): today's three-card reading （過去/現在/未來，
  // full 78-card deck with reversals) once drawn, plus past readings
  // newest-first. tarotFresh marks the response that just drew, so
  // the client plays the shuffle/flip animation only then.
  tarot: z.object({
    today: z.object({
      date: z.string(),
      cards: z.array(z.object({
        id: z.string(), name: z.string(), en: z.string(),
        arcana: z.enum(["major", "minor"]),
        suit: z.enum(["wands", "cups", "swords", "pentacles"]).nullable(),
        rank: z.number(), numeral: z.string(), element: z.string(),
        reversed: z.boolean(), position: z.string(), positionDesc: z.string(),
        keywords: z.array(z.string()), meaning: z.string(), positionText: z.string(),
      })),
      stars: z.number(),
      overall: z.string(), work: z.string(), love: z.string(),
      social: z.string(), health: z.string(),
      luckyColor: z.string(), luckyItem: z.string(), luckyNumber: z.number(),
      kitaLine: z.string(),
    }).nullable(),
    history: z.array(z.object({
      date: z.string(), stars: z.number(), overall: z.string(),
      cards: z.array(z.object({
        id: z.string(), name: z.string(), en: z.string(),
        arcana: z.enum(["major", "minor"]),
        suit: z.enum(["wands", "cups", "swords", "pentacles"]).nullable(),
        rank: z.number(), numeral: z.string(), element: z.string(),
        reversed: z.boolean(), position: z.string(),
        keywords: z.array(z.string()), meaning: z.string(),
      })),
      luckyColor: z.string(), luckyItem: z.string(), luckyNumber: z.number(),
    })),
  }),
  tarotFresh: z.boolean(),
  battleResult: z.object({
    opponent: z.object({
      name: z.string(), genre: z.string(), rank: z.string(),
      // Band identity (2026-12-13): emblem shape id + colours +
      // motto; the client draws the emblem and the five black
      // silhouette member poses wearing it.
      emblem: z.string(), color: z.string(), color2: z.string(), motto: z.string(),
      band: z.number(), vocal: z.number(), guitar: z.number(),
      rankPower: z.number(), abilityPower: z.number(), totalPower: z.number(),
      reputation: z.number(), fans: z.number(),
      energy: z.number(), mood: z.number(), hunger: z.number(),
    }),
    // Position duels (2026-12-13): 主唱/吉他手/貝斯手/鼓手/支持者
    // head-to-heads staged before the three-song heat decider.
    // Deterministic sub-scores of the same assessment (relevant
    // stats, member affection, condition, fans, plus each rival
    // band's seeded per-position strengths); they are presentation
    // of the matchup and never override the total-power verdict —
    // a band can lose the bass duel and still win the concert.
    duels: z.array(z.object({
      role: z.enum(["vocal", "guitar", "bass", "drums", "supporters"]),
      label: z.string(), ourName: z.string(), theirName: z.string(),
      ours: z.number(), theirs: z.number(),
      win: z.boolean().nullable(), // null = draw
      note: z.string(),
    })),
    ours: z.object({
      rank: z.string(), band: z.number(), vocal: z.number(), guitar: z.number(),
      rankPower: z.number(), abilityPower: z.number(),
      memberPower: z.number(), conditionPower: z.number(), totalPower: z.number(),
    }),
    // Deterministic multi-factor assessment (2026-12-13): every row
    // is a weighted factor for both sides; totals are the row sums
    // and the higher total wins (ties break down the factor list).
    factors: z.array(z.object({
      label: z.string(), ours: z.number(), theirs: z.number(), note: z.string(),
    })),
    summary: z.string(),
    opponentRange: z.string(),
    matchNote: z.string(),
    // Charges consumed by this one battle press (2026-12-14): all
    // accumulated charges at once, and every settlement amount
    // below (exp/rep/fans/coins/diamonds on a win, exp/rep loss
    // on a loss) is the single-battle amount × chargesUsed. chargesLeft
    // is therefore 0 until the next charge accrues.
    chargesUsed: z.number(),
    chargesLeft: z.number(),
    // Total battle experience gained (single-battle exp ×
    // chargesUsed); 0 on a loss.
    expGain: z.number(),
    // Single-battle settlement amounts before the ×chargesUsed
    // multiplication, for the result breakdown （單場 X × N 次）.
    // repLoss here is the single-battle deduction; the total
    // repLoss below is capped so reputation never goes negative.
    settlementBase: z.object({
      exp: z.number(), rep: z.number(), fans: z.number(),
      coins: z.number(), diamonds: z.number(), repLoss: z.number(),
      expLoss: z.number(),
    }),
    rounds: z.array(z.object({ label: z.string(), ours: z.number(), theirs: z.number() })),
    win: z.boolean(),
    verdict: z.string(),
    repGain: z.number(),
    // Fans gained on a win (2026-12-13): scales with the rival's
    // rank (stronger rival = more fans), 0 on a loss; fans never
    // decrease and are display/growth only, not a rank gate.
    fansGain: z.number(),
    // Loss penalty (2026-12-13): no coins are deducted; instead a
    // random proportion of the current rank's reputation threshold
    // (repLossBase) is deducted — repLossPct is the drawn %, repLoss
    // the actual amount (floored so reputation never goes negative).
    repLoss: z.number(),
    repLossPct: z.number(),
    repLossBase: z.number(),
    // Experience deducted on a loss (2026-12-14: losses now deduct
    // both experience and reputation, each doubled from the old
    // reputation-only amount's formula; expLossBase is the current
    // rank's experience threshold the same drawn % applies to).
    expLoss: z.number(),
    expLossBase: z.number(),
    levelUp: z.object({ from: z.string(), to: z.string() }).nullable(),
    levelDown: z.object({ from: z.string(), to: z.string() }).nullable(),
    // Win coins + streak (2026-12-13): coinGain is 0 on a loss;
    // winStreak is the streak after this battle (0 after a loss;
    // a win adds all chargesUsed at once since 2026-12-14),
    // prevWinStreak the streak carried in, streakBonusPct the
    // +10%-per-extra-win bonus applied to the single-battle
    // 10-coin base before the ×chargesUsed multiplication.
    coinGain: z.number(),
    // Win diamonds (2026-12-13): a win also pays a random 1~5
    // 鑽石 for the 抽卡 collection; 0 on a loss.
    diamondGain: z.number(),
    winStreak: z.number(),
    prevWinStreak: z.number(),
    streakBonusPct: z.number(),
    line: z.string(),
  }).nullable(),
  event: eventResponse.nullable(),
  walkResult: z
    .object({
      placeId: z.string(),
      title: z.string(),
      dialogue: z.string(),
      group: z.boolean(),
    })
    .nullable(),
  visitResult: z
    .object({
      friend: z.string(),
      line: z.string(),
      reply: z.string(),
      // Kita's reply line key: her reply is voiced in her own
      // (irodori) voice; the visiting member's line stays text.
      replyVoiceKey: z.string(),
    })
    .nullable(),
  coins: z.number(),
  coinsToday: z.number(),
  gachaCost: z.number(),
  // 鑽石＋抽卡收藏 (2026-12-13): diamonds from battle wins (1~5),
  // 10 per draw; 440 cards (22 characters × R2/SR3/SSR4/UR5/LR6,
  // 孤獨搖滾 7 + MyGO!!!!! 5 + Ave Mujica 5 since 2026-12-17),
  // duplicates convert to 保底碎片 and 1,000 fragments guarantee
  // UR/LR on the next draw. Pure collection, no effects. The
  // catalog ships with the room so the collection tab can render
  // silhouettes for unowned cards; art is keyed by card id on the
  // client. cardResult carries the just-drawn card for the flip
  // reveal animation.
  diamonds: z.number(),
  cards: z.object({
    drawCost: z.number(),
    drawTenCost: z.number(),
    fragments: z.number(),
    pityThreshold: z.number(),
    pityReady: z.boolean(),
    drawCount: z.number(),
    collectedCount: z.number(),
    total: z.number(),
    owned: z.record(z.string(), z.number()),
    characters: z.array(z.object({
      id: z.string(), name: z.string(), short: z.string(), color: z.string(),
      work: z.string(), works: z.array(z.string()),
    })),
    rarities: z.array(z.object({
      id: z.enum(["R", "SR", "SSR", "UR", "LR"]),
      rate: z.number(), fragments: z.number(),
    })),
    catalog: z.array(z.object({
      id: z.string(), characterId: z.string(), character: z.string(),
      work: z.string(), works: z.array(z.string()),
      rarity: z.enum(["R", "SR", "SSR", "UR", "LR"]),
      name: z.string(), flavor: z.string(),
    })),
  }),
  cardResult: z.object({
    cardId: z.string(), character: z.string(),
    rarity: z.enum(["R", "SR", "SSR", "UR", "LR"]),
    name: z.string(), flavor: z.string(),
    isNew: z.boolean(), ownedCount: z.number(),
    fragmentsGain: z.number(), fragmentsBase: z.number(),
    fragmentsMultiplier: z.number(), fragmentsAfter: z.number(),
    pityTriggered: z.boolean(), diamondsAfter: z.number(),
  }).nullable(),
  // Every draw of the last 抽卡 (1 entry for a single draw, 10
  // for 十連抽 2026-12-17); cardResult above stays the single /
  // best-rarity entry for the flip reveal. Empty when the last
  // action was not a draw.
  cardResults: z.array(z.object({
    cardId: z.string(), character: z.string(),
    rarity: z.enum(["R", "SR", "SSR", "UR", "LR"]),
    name: z.string(), flavor: z.string(),
    isNew: z.boolean(), ownedCount: z.number(),
    fragmentsGain: z.number(), fragmentsBase: z.number(),
    fragmentsMultiplier: z.number(), fragmentsAfter: z.number(),
    pityTriggered: z.boolean(), diamondsAfter: z.number(),
  })),
  affection: z.object({
    kita: z.object({ level: z.number(), points: z.number(), into: z.number(), need: z.number() }),
    bocchi: z.object({ level: z.number(), points: z.number(), into: z.number(), need: z.number() }),
    nijika: z.object({ level: z.number(), points: z.number(), into: z.number(), need: z.number() }),
    ryo: z.object({ level: z.number(), points: z.number(), into: z.number(), need: z.number() }),
  }),
  outfit: z.string(),
  // Equipped room deco id ("default" = original room); the client
  // maps it to the background art. See shop.decos for the catalog.
  roomDeco: z.string(),
  outfits: z.array(z.object({ id: z.string(), name: z.string(), desc: z.string(), unlock: z.string(), category: z.string(), unlocked: z.boolean(), price: z.number().nullable(), claimable: z.boolean() })),
  collection: z.object({
    total: z.number(), collectedCount: z.number(),
    categories: z.array(z.object({ id: z.string(), label: z.string(), total: z.number(), collected: z.number() })),
    items: z.array(z.object({ id: z.string(), title: z.string(), image: z.string(), category: z.string() })),
  }),
  achievements: z.array(z.object({ id: z.string(), name: z.string(), desc: z.string(), unlocked: z.boolean() })),
  tasks: z.array(z.object({ id: z.string(), label: z.string(), target: z.number(), progress: z.number(), reward: z.number(), claimed: z.boolean() })),
  // 每日任務 (2027-01-02): 10 random tasks queued per day, only
  // the first 3 unclaimed are sent/shown; claiming one lets the
  // next in the queue appear. tasksTotal/tasksDone drive the
  // "今日任務 x/10" line. tasks is empty once all 10 are claimed.
  tasksTotal: z.number(),
  tasksDone: z.number(),
  signinStreak: z.number(),
  postcards: z.array(z.object({ id: z.string(), title: z.string(), image: z.string(), date: z.string(), text: z.string() })),
  fans: z.number(),
  festival: z.object({ id: z.string(), name: z.string(), deco: z.string() }).nullable(),
  recipes: z.array(z.object({ id: z.string(), name: z.string(), ingredients: z.string() })),
  newAchievements: z.array(z.string()),
  coinGain: z.number(),
  signinReward: z.number(),
  signinDiamonds: z.number(),
  dream: z.object({ title: z.string(), text: z.string(), image: z.string() }).nullable(),
  groupChat: z.object({
    topic: z.string(),
    messages: z.array(z.object({ who: z.string(), text: z.string() })),
    replies: z.array(z.object({ label: z.string() })),
    chosen: z.object({ label: z.string(), who: z.string(), response: z.string(), affection: z.number() }).nullable(),
  }).nullable(),
  // 結束樂團老虎機＋刮刮樂： coin-linked entertainment below the
  // 轉蛋 row. casino holds lifetime stats + live
  // state (slot free spins, the pending unscratched ticket face);
  // slotResult/scratchResult carry the structured result for the
  // machine / reveal animation.
  casino: z.object({
    slot: z.object({
      plays: z.number(), wins: z.number(), wagered: z.number(), paid: z.number(),
      freeSpins: z.number(), freeBet: z.number(),
      bets: z.array(z.number()),
      paytable: z.array(z.object({ symbol: z.string(), pay3: z.number(), pay2: z.number() })),
    }),
    scratch: z.object({
      price: z.number(), jackpot: z.number(),
      plays: z.number(), wins: z.number(), jackpots: z.number(),
      wagered: z.number(), paid: z.number(),
      tiers: z.array(z.number()),
      themes: z.array(z.object({
        id: z.string(), name: z.string(), tagline: z.string(),
        play: z.string(),
      })),
      pending: z.object({
        id: z.string(), theme: z.string(), play: z.string(),
        cells: z.array(z.object({
          symbol: z.string(),
          n: z.number().nullable(), prize: z.number().nullable(),
        })),
        prize: z.number(),
        lucky: z.array(z.number()),
        legacy: z.object({
          yours: z.array(z.object({ n: z.number(), prize: z.number() })),
          grid: z.array(z.string()),
          linePrize: z.number(), targetPrize: z.number(),
          bonus: z.object({ symbol: z.string(), prize: z.number() }),
        }).nullable(),
        multiplier: z.number(),
      }).nullable(),
    }),
  }),
  slotResult: z.object({
    bet: z.number(), free: z.boolean(),
    grid: z.array(z.array(z.string())),
    winLines: z.array(z.object({
      line: z.number(), symbol: z.string(), count: z.number(), pay: z.number(),
    })),
    win: z.number(), net: z.number(), guitars: z.number(),
    jackpot777: z.boolean(), reach: z.boolean(),
    freeSpinsWon: z.number(), freeSpinsLeft: z.number(),
    moodDelta: z.number(), energyDelta: z.number(), line: z.string(),
  }).nullable(),
  scratchResult: z.object({
    theme: z.string(), payout: z.number(), basePrize: z.number(),
    multiplier: z.number(), net: z.number(),
    wins: z.array(z.object({
      kind: z.enum(["collect", "line", "match3", "chest", "number", "target", "bonus"]),
      label: z.string(), amount: z.number(),
    })),
    moodDelta: z.number(), energyDelta: z.number(), line: z.string(),
    big: z.boolean(), jackpot: z.boolean(),
  }).nullable(),
  // 黑傑克＋撿紅點 (2027-01-02): coin-linked card games in the
  // second button row. poker holds lifetime stats + the active
  // hand/game (dealer hole card, deck, AI hand and stock never
  // leave the server); blackjackResult/redpointResult carry the
  // settled hand/game, redpointEvents the moves of the last
  // round (player + opponent AI) for the table log. See poker.ts.
  poker: z.object({
    bets: z.array(z.number()),
    blackjack: z.object({
      plays: z.number(), wins: z.number(),
      wagered: z.number(), paid: z.number(),
      pushes: z.number(), blackjacks: z.number(),
      active: z.object({
        bet: z.number(), totalBet: z.number(),
        player: z.array(z.number()), dealerUp: z.number(),
        playerTotal: z.number(), soft: z.boolean(),
        canDouble: z.boolean(),
      }).nullable(),
    }),
    redpoint: z.object({
      plays: z.number(), wins: z.number(),
      wagered: z.number(), paid: z.number(),
      draws: z.number(),
      active: z.object({
        opponent: z.enum(["kita", "bocchi", "nijika", "ryo"]),
        playerHand: z.array(z.number()), aiHandCount: z.number(),
        table: z.array(z.number()), stockCount: z.number(),
        playerCaptured: z.array(z.number()),
        aiCaptured: z.array(z.number()),
        playerPoints: z.number(), aiPoints: z.number(),
      }).nullable(),
    }),
  }),
  blackjackResult: z.object({
    outcome: z.enum(["blackjack", "win", "dealerBust", "push", "lose", "bust"]),
    bet: z.number(), totalBet: z.number(), doubled: z.boolean(),
    player: z.array(z.number()), dealer: z.array(z.number()),
    playerTotal: z.number(), dealerTotal: z.number(),
    payout: z.number(), net: z.number(),
    moodDelta: z.number(), energyDelta: z.number(), line: z.string(),
  }).nullable(),
  redpointEvents: z.array(z.object({
    who: z.enum(["player", "ai"]),
    kind: z.enum(["capture", "discard", "flipCapture", "flipDiscard"]),
    cards: z.array(z.number()), points: z.number(),
  })),
  redpointResult: z.object({
    opponent: z.enum(["kita", "bocchi", "nijika", "ryo"]),
    opponentName: z.string(),
    outcome: z.enum(["win", "draw", "lose"]),
    playerPoints: z.number(), aiPoints: z.number(), diff: z.number(),
    coinReward: z.number(), legacyRefund: z.number(),
    affectionGain: z.number(),
    moodDelta: z.number(), energyDelta: z.number(), line: z.string(),
  }).nullable(),
  // 禮物箱序號 (2026-12-14): the button right of the 語音 switch
  // opens a dialog to enter a code 玩家 designates (definitions in
  // server/src/giftCodes.ts, starting empty) and claim its currency
  // / item reward. giftBox.history is the claim record (newest
  // first) that also enforces once-per-code; giftResult carries
  // the just-claimed gift for the dialog's success panel. The code
  // list itself is never sent to the client.
  giftBox: z.object({
    redeemedCount: z.number(),
    history: z.array(z.object({
      code: z.string(), title: z.string(),
      rewardText: z.string(), at: z.string(),
    })),
  }),
  giftResult: z.object({
    code: z.string(), title: z.string(),
    rewardText: z.string(), message: z.string(),
  }).nullable(),
  // 練團室 rhythm game (2026-12-15; two difficulties since
  // 2026-12-18 — 普通 ~100 notes/minute, 困難 ~250/minute,
  // quarter+eighth+16th grid since 2026-12-21): song list
  // (title + band, no cover) with the
  // player's per-difficulty badges — FC green, AP red — plus the
  // one-time first-clear reward, claimable once per difficulty.
  // rhythmResult carries the just finished run for the result
  // screen, including guitarGain, the actual 吉他 added by an
  // FC/AP settlement (0 otherwise; see rhythmGuitarGain in
  // server/src/rhythm.ts).
  rhythm: z.object({
    firstClearCoins: z.number(),
    firstClearDiamonds: z.number(),
    songs: z.array(z.object({
      id: z.string(), title: z.string(), band: z.string(),
      bpm: z.number(), durationSec: z.number(),
      normal: z.object({
        noteCount: z.number(),
        cleared: z.boolean(), fc: z.boolean(), ap: z.boolean(),
        bestCombo: z.number(), plays: z.number(),
        rewardClaimed: z.boolean(),
      }),
      hard: z.object({
        noteCount: z.number(),
        cleared: z.boolean(), fc: z.boolean(), ap: z.boolean(),
        bestCombo: z.number(), plays: z.number(),
        rewardClaimed: z.boolean(),
      }),
    })),
  }),
  rhythmResult: z.object({
    songId: z.string(), title: z.string(),
    difficulty: z.enum(["normal", "hard"]),
    perfect: z.number(), good: z.number(), miss: z.number(),
    maxCombo: z.number(), fc: z.boolean(), ap: z.boolean(),
    firstClear: z.boolean(),
    rewardCoins: z.number(), rewardDiamonds: z.number(),
    guitarGain: z.number(),
  }).nullable(),
  // 日麻館 coin economy (2026-12-15): entry 100 coins per tonpuu-sen
  // match, rank rewards 250/150/50/1 paid once per paid match id
  // (see server/src/mahjong.ts). mahjongStart carries the match id
  // the client settles with; mahjongResult the settled rank and
  // the coins actually credited (alreadySettled = repeat finish,
  // credited nothing this time).
  mahjong: z.object({
    entryFee: z.number(),
    rankRewards: z.array(z.number()),
  }),
  mahjongStart: z.object({
    matchId: z.string(), character: z.number(), entryFee: z.number(),
  }).nullable(),
  mahjongResult: z.object({
    matchId: z.string(), character: z.number(),
    rank: z.number(), reward: z.number(), alreadySettled: z.boolean(),
  }).nullable(),
  // 賽馬場 (2026-12-20): adopt one of three foals （弱100/中200/
  // 強300金幣）, 10 training rounds （每回合2點分配耐力/速度/
  // 場地＋隨機好/壞事件）, then 10 career races against 7 NPC
  // horses (8 runners, entry 15, prizes 67/27/15/7/4, pool 120 self-funded)
  // 榮譽退休 with the record kept. Betting （獨贏/複勝， stakes
  // 10/25/50/100) is open on any runner in the own-horse race
  // and in a separate NPC-only race; odds are Monte-Carlo
  // calibrated to the stat-weighted race model for a
  // -5%~+15% long-run betting RTP (random ~95.5%, fit-reading
  // ~102% win, best-後追 ~102% place, oracle ~112-115%; see horse.ts). Retired records keep newest 10.
  // Pending race cards and foal candidates persist server-side
  // until used, so fields cannot be rerolled. See horse.ts.
  horse: z.object({
    trainRounds: z.number(), trainPoints: z.number(),
    maxRaces: z.number(), entryFee: z.number(),
    prizes: z.array(z.number()), betStakes: z.array(z.number()),
    foals: z.array(z.object({
      id: z.string(), name: z.string(), coat: z.number(),
      tier: z.enum(["weak", "mid", "strong"]), tierLabel: z.string(),
      price: z.number(),
      stats: z.object({ stamina: z.number(), speed: z.number(), track: z.number() }),
      potential: z.object({ stamina: z.number(), speed: z.number(), track: z.number() }),
      grade: z.string(),
      distApt: z.enum(["short", "mid", "long"]), distAptLabel: z.string(),
      surfaceApt: z.enum(["grass", "dirt"]), surfaceAptLabel: z.string(),
      aptDistPct: z.number(), aptSurfacePct: z.number(),
      chase: z.number(), chasePotential: z.number(),
    })),
    horse: z.object({
      id: z.string(), name: z.string(), coat: z.number(),
      tier: z.enum(["weak", "mid", "strong"]), tierLabel: z.string(),
      price: z.number(),
      stats: z.object({ stamina: z.number(), speed: z.number(), track: z.number() }),
      potential: z.object({ stamina: z.number(), speed: z.number(), track: z.number() }),
      grade: z.string(),
      distApt: z.enum(["short", "mid", "long"]), distAptLabel: z.string(),
      surfaceApt: z.enum(["grass", "dirt"]), surfaceAptLabel: z.string(),
      aptDistPct: z.number(), aptSurfacePct: z.number(),
      chase: z.number(), chasePotential: z.number(),
      trainRound: z.number(), races: z.number(), wins: z.number(),
      top3: z.number(), prizeTotal: z.number(),
      rankHistory: z.array(z.number()),
    }).nullable(),
    ownCard: z.object({
      id: z.string(), kind: z.enum(["own", "bet"]),
      distance: z.number(), surface: z.string(), condition: z.string(),
      runners: z.array(z.object({
        name: z.string(), coat: z.number(),
        stats: z.object({ stamina: z.number(), speed: z.number(), track: z.number() }),
        own: z.boolean(),
        distAptLabel: z.string(), surfaceAptLabel: z.string(),
        aptFactor: z.number(), chase: z.number(),
        oddsWin: z.number(), oddsPlace: z.number(),
      })),
    }).nullable(),
    betCard: z.object({
      id: z.string(), kind: z.enum(["own", "bet"]),
      distance: z.number(), surface: z.string(), condition: z.string(),
      runners: z.array(z.object({
        name: z.string(), coat: z.number(),
        stats: z.object({ stamina: z.number(), speed: z.number(), track: z.number() }),
        own: z.boolean(),
        distAptLabel: z.string(), surfaceAptLabel: z.string(),
        aptFactor: z.number(), chase: z.number(),
        oddsWin: z.number(), oddsPlace: z.number(),
      })),
    }).nullable(),
    retired: z.array(z.object({
      name: z.string(), coat: z.number(), tierLabel: z.string(),
      stats: z.object({ stamina: z.number(), speed: z.number(), track: z.number() }),
      races: z.number(), wins: z.number(), top3: z.number(),
      prizeTotal: z.number(), rankHistory: z.array(z.number()),
      distAptLabel: z.string().nullable(),
      surfaceAptLabel: z.string().nullable(),
      chase: z.number().nullable(),
      early: z.boolean(), retiredAt: z.string(),
    })),
    totalRaces: z.number(), totalWins: z.number(),
    betPlays: z.number(), betHits: z.number(),
  }),
  horseTrainResult: z.object({
    round: z.number(),
    alloc: z.object({ stamina: z.number(), speed: z.number(), track: z.number(), chase: z.number() }),
    event: z.object({
      kind: z.enum(["good", "bad"]),
      stat: z.enum(["stamina", "speed", "track", "chase"]),
      delta: z.number(), text: z.string(),
    }),
    trainingDone: z.boolean(),
  }).nullable(),
  horseResult: z.object({
    kind: z.enum(["own", "bet"]),
    distance: z.number(), surface: z.string(), condition: z.string(),
    // Weather rolled at race start, revealed only in the result
    // (never on the pre-race card); each finisher carries its
    // own -10~+10 (%) weather factor.
    weather: z.string(), weatherId: z.string(),
    order: z.array(z.object({
      cardIndex: z.number(), name: z.string(), coat: z.number(),
      own: z.boolean(),
      stats: z.object({ stamina: z.number(), speed: z.number(), track: z.number() }),
      score: z.number(), weatherPct: z.number(),
      chase: z.number(), chaseTriggered: z.boolean(),
      perf: z.number(), rank: z.number(),
    })),
    ownRank: z.number().nullable(),
    prize: z.number(), entryFee: z.number(),
    bet: z.object({
      cardIndex: z.number(), name: z.string(),
      type: z.enum(["win", "place"]), stake: z.number(),
      odds: z.number(), payout: z.number(), hit: z.boolean(),
    }).nullable(),
    retiredNow: z.boolean(),
    moodDelta: z.number(), line: z.string(),
  }).nullable(),
  // 消消樂 (2026-12-20): match-3 board, 50 moves a game,
  // finishing pays 50 coins once per server-issued game id with
  // a 30-minute reward cooldown (board stays playable for score).
  // See match3.ts.
  match3: z.object({
    moves: z.number(), reward: z.number(),
    rewardReadyAt: z.string().nullable(),
    plays: z.number(), bestScore: z.number(),
  }),
  match3Start: z.object({ gameId: z.string(), moves: z.number() }).nullable(),
  match3Result: z.object({
    score: z.number(), reward: z.number(),
    rewardNote: z.enum(["paid", "cooldown", "too-fast"]),
    bestScore: z.number(), newBest: z.boolean(),
    rewardReadyAt: z.string().nullable(),
  }).nullable(),
  // 異界・武鬥大會 (2026-12-21): 契約護道者（300人像池隨機10人、
  // 資質F~SSS、鑽石契約）→10回合培養（每回合10點自己分配＋400
  // 劍與魔法事件）→入圍賽起單淘汰手動戰鬥（攻擊/技能/防禦），贏得
  // 鑽石（入圍賽無獎勵/512強1/256強5/128強10/64強20/32強40/16強70/8強150/4強250/奪冠500）、輸落敗引退、奪冠榮譽引退。裝備/技能物理魔法各
  // 100、同系限定、鑽石購買；稀有度普通/高級/稀有/史詩/傳奇/神話，貨架一次 20 件、5 鑽刷新。
  // 見 server/src/budokai.ts。
  budokai: z.object({
    introSeen: z.boolean(), refreshCost: z.number(),
    shopRefreshCost: z.number(),
    equipStock: z.array(z.string()), skillStock: z.array(z.string()),
    trainRounds: z.number(), trainPoints: z.number(), maxSkills: z.number(),
    roundLabels: z.array(z.string()),
    rewards: z.array(z.number()),
    candidates: z.array(z.object({
      charId: z.number(), name: z.string(), gender: z.string(),
      cls: z.enum(["physical", "magic"]), grade: z.string(), price: z.number(),
      personality: z.string(),
      stats: z.object({ hp: z.number(), atk: z.number(), def: z.number(), hit: z.number(), eva: z.number(), crit: z.number() }),
    })),
    guardian: z.object({
      charId: z.number(), name: z.string(), gender: z.string(),
      cls: z.enum(["physical", "magic"]), grade: z.string(),
      personality: z.string(),
      stats: z.object({ hp: z.number(), atk: z.number(), def: z.number(), hit: z.number(), eva: z.number(), crit: z.number() }),
      effective: z.object({ hp: z.number(), atk: z.number(), def: z.number(), hit: z.number(), eva: z.number(), crit: z.number() }),
      trainRound: z.number(), weaponId: z.string().nullable(),
      armorId: z.string().nullable(), skillIds: z.array(z.string()),
      wins: z.number(), ready: z.boolean(),
    }).nullable(),
    battle: z.object({
      round: z.number(), roundLabel: z.string(), turn: z.number(),
      opponent: z.object({
        charId: z.number(), name: z.string(), gender: z.string(),
        cls: z.enum(["physical", "magic"]), grade: z.string(),
        personality: z.string(),
        stats: z.object({ hp: z.number(), atk: z.number(), def: z.number(), hit: z.number(), eva: z.number(), crit: z.number() }),
        skillIds: z.array(z.string()),
        weaponName: z.string().nullable(), armorName: z.string().nullable(),
      }),
      playerHp: z.number(), playerMaxHp: z.number(), playerShield: z.number(),
      oppHp: z.number(), oppMaxHp: z.number(), oppShield: z.number(),
      frenzyMult: z.number(),
      cooldowns: z.record(z.string(), z.number()),
      playerEffects: z.array(z.object({ label: z.string(), turns: z.number() })),
      oppEffects: z.array(z.object({ label: z.string(), turns: z.number() })),
      playerReviveUsed: z.boolean(), oppReviveUsed: z.boolean(),
    }).nullable(),
    retired: z.array(z.object({
      charId: z.number(), name: z.string(),
      cls: z.enum(["physical", "magic"]), grade: z.string(),
      result: z.string(), wins: z.number(), retiredAt: z.string(),
    })),
    // 各資質使用紀錄累計（2026-12-22）：F→SSS，uses=契約次數、
    // wins=勝場、battles=出戰場次；使用率/勝率 client 計算。
    gradeUsage: z.array(z.object({
      grade: z.string(), uses: z.number(),
      wins: z.number(), battles: z.number(),
    })),
    totalContracts: z.number(), totalWins: z.number(), championships: z.number(),
  }),
  budokaiTrainResult: z.object({
    round: z.number(), done: z.boolean(),
    event: z.object({
      title: z.string(), text: z.string(), stat: z.string(), delta: z.number(),
    }),
  }).nullable(),
  budokaiBattleResult: z.object({
    entries: z.array(z.object({
      side: z.enum(["player", "opp", "sys"]), text: z.string(),
      dmg: z.number().nullable(), crit: z.boolean(), miss: z.boolean(),
      heal: z.number().nullable(),
    })),
    // 每行動一句的戰鬥紀錄總結 (2026-12-21 {name}指示)，entries
    // 逐擊保留給特效演出、logLines 給紀錄區顯示。
    logLines: z.array(z.object({
      side: z.enum(["player", "opp", "sys"]), text: z.string(),
      dmg: z.number().nullable(), crit: z.boolean(), miss: z.boolean(),
      heal: z.number().nullable(),
    })),
    finished: z.boolean(), won: z.boolean(),
    rewardDiamonds: z.number(),
    retired: z.enum(["lose", "champion"]).nullable(),
    roundLabel: z.string(),
  }).nullable(),
  log: z.array(
    z.object({ kind: z.string(), line: z.string(), created_at: z.string() }),
  ),
});
type Room = z.infer<typeof roomResponse>;
type State = typeof schema.petState.$inferSelect;

const clamp = (v: number, lo: number, hi = 100) =>
  Math.round(Math.min(hi, Math.max(lo, v)));
const pick = <T,>(arr: readonly T[]): T =>
  arr[Math.floor(Math.random() * arr.length)] ?? arr[0]!;

// 聲望／粉絲數 display (2026-12-17): 10,000 and up shows whole 萬
// truncated (123,456 → 「12萬」); under 10,000 the plain number
// stays. Display only.
const formatWan = (value: number): string =>
  Math.abs(value) < 10_000
    ? value.toLocaleString("zh-TW")
    : `${Math.trunc(value / 10_000).toLocaleString("zh-TW")}萬`;

// Ability growth （樂團/唱功/吉他， cap 9,999 since 2026-12-13; existing
// values carry over untouched): a random raw gain in [lo, hi] counts
// two ways and the larger applies — the old flat gain that shrinks as
// the stat climbs (early growth feels fast), and a proportional gain
// of raw/700 of the current stat (~0.5% for an average 陪練 roll).
// The proportional part only takes over once a stat is in the
// hundreds, and it is what keeps growth meaningful against the daily
// 1%~5% weakening at four-digit stats: at 9,999 an average 陪練 adds
// ~50 instead of 1, while the weakening there deducts 100~500.
const STAT_CAP = 9999;
function growthGain(current: number, lo: number, hi: number): number {
  if (current >= STAT_CAP) return 0;
  const raw = lo + Math.random() * (hi - lo + 1);
  const flat = Math.floor(raw * (1 - current / 1400));
  const proportional = Math.floor((current * raw) / 700);
  return Math.min(STAT_CAP - current, Math.max(1, flat, proportional));
}
// Shop ability effects scale the same way (2026-12-13): the listed
// base (+1~8) is the floor, and the actual gain is base/700 of the
// current stat once that is larger, so a +6 lesson still matters at
// 9,999 (~+86) without inflating early stats. Capped at STAT_CAP;
// the shelf label shows this actual amount (see shopShelf).
function shopStatGain(current: number, base: number): number {
  if (base <= 0 || current >= STAT_CAP) return 0;
  return Math.min(
    STAT_CAP - current,
    Math.max(base, Math.round((current * base) / 700)),
  );
}
// 好感道具 (2026-12-24)：實際增加點數，封頂 LV99 對應點數；
// 貨架標籤與購買結算共用，顯示量=實際入帳量。
type ShopEffects = (typeof SHOP_ITEMS)[number]["effects"];
interface AffectionGains { kita: number; bocchi: number; nijika: number; ryo: number }
export function shopAffectionGains(
  aff: { affKita: number; affBocchi: number; affNijika: number; affRyo: number },
  e: ShopEffects,
): AffectionGains {
  const cap = affectionPointsForLevel(AFFECTION_MAX_LEVEL);
  const gain = (points: number, base: number) =>
    Math.max(0, Math.min(base, cap - points));
  const all = e.affAll ?? 0;
  return {
    kita: gain(aff.affKita, (e.affKita ?? 0) + all),
    bocchi: gain(aff.affBocchi, (e.affBocchi ?? 0) + all),
    nijika: gain(aff.affNijika, (e.affNijika ?? 0) + all),
    ryo: gain(aff.affRyo, (e.affRyo ?? 0) + all),
  };
}
export function affectionGainParts(e: ShopEffects, g: AffectionGains): string[] {
  const parts: string[] = [];
  const one = (label: string, base: number, gain: number) => {
    if (base > 0) parts.push(gain > 0 ? `${label}好感 +${gain}點` : `${label}好感已達上限 LV99`);
  };
  if ((e.affAll ?? 0) > 0 && !(e.affKita || e.affBocchi || e.affNijika || e.affRyo)) {
    const gains = [g.kita, g.bocchi, g.nijika, g.ryo];
    if (gains.every((v) => v === gains[0])) {
      parts.push(g.kita > 0 ? `四人好感 +${g.kita}點` : "四人好感已達上限 LV99");
      return parts;
    }
  }
  one("喜多", (e.affKita ?? 0) + (e.affAll ?? 0), g.kita);
  one("小孤獨", (e.affBocchi ?? 0) + (e.affAll ?? 0), g.bocchi);
  one("虹夏", (e.affNijika ?? 0) + (e.affAll ?? 0), g.nijika);
  one("涼", (e.affRyo ?? 0) + (e.affAll ?? 0), g.ryo);
  return parts;
}
// Battle power conversion (2026-12-13): stats up to the old 999 cap
// count at face value, so existing matchups are unchanged; above 999
// the excess is log-compressed (9,999 counts as ~1,449), so a maxed
// stat is a real edge without the ability factor dwarfing the other
// thirteen assessment factors or inflating totals into five digits.
function effectiveStat(stat: number): number {
  return stat <= 999 ? stat : 999 + 450 * Math.log10(stat / 999);
}
interface Growth { band: number; vocal: number; guitar: number }
const NO_GROWTH: Growth = { band: 0, vocal: 0, guitar: 0 };
function growthNote(g: Growth): string {
  const parts: string[] = [];
  if (g.band > 0) parts.push(`樂團 +${g.band}`);
  if (g.vocal > 0) parts.push(`唱功 +${g.vocal}`);
  if (g.guitar > 0) parts.push(`吉他 +${g.guitar}`);
  return parts.length ? `\n♪ ${parts.join("、")}` : "";
}

function parseList(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

// Taipei calendar day (YYYY-MM-DD), for visitor rotation.
function taipeiDay(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function visitorForDay(day: string): Friend {
  let h = 0;
  for (const ch of day) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return FRIENDS[h % FRIENDS.length] ?? FRIENDS[0];
}

function say(state: State, line: Line): State {
  return { ...state, dialogue: line.zh, speaker: line.speaker, voiceKey: line.key };
}

async function ensureState(ctx: Ctx): Promise<State> {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.petState).limit(1);
  const existing = rows[0];
  if (existing) return existing;
  const day = taipeiDay();
  const visitor = visitorForDay(day);
  const greeting = GREETING_LINES[visitor]!;
  const [inserted] = await db
    .insert(schema.petState)
    .values({
      id: 1,
      energy: 84,
      mood: 90,
      hunger: 66,
      dialogue: greeting.zh,
      speaker: greeting.speaker,
      voiceKey: greeting.key,
      visitor,
      visitorDay: day,
      battleCharges: 1,
      battleChargeAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();
  if (!inserted) throw new Error("pet_state insert returned no rows");
  return inserted;
}

// Gentle time drift. 精神 decay at a tenth of the original rate, halved
// again 2026-12-12 at the user's request (0.16→0.08/hr, unchanged since).
// 心情/肚子 decay doubled 2026-12-12, then doubled again the same
// day at the user's request （心情 0.9→1.8→3.6/hr, 肚子
// 0.26→0.52→1.04/hr); 精神 unchanged at 0.08/hr.
// Stat-danger system (2026-12-13, user request): time decay no
// longer floors 心情/肚子 above zero — neglect really can bottom
// them out. 精神 time-decay stops at 10: once 精神 is at or below
// 10, its ongoing decay is diverted half to 心情 and half to 肚子
// instead （精神 itself is only drained further by interactions).
// When any two of 精神/心情/肚子 are below 10, or any one hits 0,
// the forced event 「喜多的大爆發：怒吃大喝之夜」 fires (see
// maybeForcedEvent): she storms off binge-eating, -100 coins
// (floored at 0), and stats recover to safe values so it cannot
// chain-trigger.
function decayed(state: State, now: Date): State {
  const hours = (now.getTime() - state.updatedAt.getTime()) / HOUR;
  if (hours < 0.08) return state;
  const energyDecay = hours * 0.08;
  const energyAfter = state.energy > 10
    ? Math.max(10, state.energy - energyDecay)
    : state.energy;
  const diverted = energyDecay - (state.energy - energyAfter);
  return {
    ...state,
    energy: clamp(energyAfter, 0),
    mood: clamp(state.mood - hours * 3.6 - diverted / 2, 0),
    hunger: clamp(state.hunger - hours * 1.04 - diverted / 2, 0),
  };
}

export const FORCED_EVENT_ID = "forced:binge";
const FORCED_COIN_COST = 100;
// Safe recovery values after the binge (never lowers a stat).
const FORCED_RECOVERY = { energy: 50, mood: 70, hunger: 90 };

function statsCritical(state: State): boolean {
  const values = [state.energy, state.mood, state.hunger];
  return values.some((v) => v <= 0) || values.filter((v) => v < 10).length >= 2;
}

// Fire the forced binge event when stats are critical. Settlement
// is immediate (coins deducted, stats recovered) and the event
// card narrates what happened; the deducted amount rides in the
// pendingEvent id so the card text stays truthful. Deferred while
// another event card is open, so the forced card is never
// swallowed by an in-flight choice — it fires on the next save
// after that event resolves.
function maybeForcedEvent(state: State): { state: State; coinCost: number; triggered: boolean } {
  if (state.pendingEvent || !statsCritical(state)) return { state, coinCost: 0, triggered: false };
  const coinCost = Math.min(FORCED_COIN_COST, Math.max(0, state.coins));
  const next = say(
    {
      ...state,
      coins: state.coins - coinCost,
      energy: Math.max(state.energy, FORCED_RECOVERY.energy),
      mood: Math.max(state.mood, FORCED_RECOVERY.mood),
      hunger: Math.max(state.hunger, FORCED_RECOVERY.hunger),
      pendingEvent: `${FORCED_EVENT_ID}:${coinCost}`,
      lastEventAt: new Date(),
    },
    {
      key: "forced_binge",
      speaker: "喜多郁代",
      zh: `夠了夠了！我又累又餓又不開心，{name}都不管我！我要去大吃大喝，誰都別攔我！！（怒吃大喝花了 ${coinCost} 金幣…吃飽之後，喜多冷靜下來了）`,
      ja: "",
    },
  );
  return { state: next, coinCost, triggered: true };
}

// Synthetic forced-event definition (same pattern as festivalDef):
// not in the gacha pool, not collected into the album.
function forcedDef(id: string): EventDef | undefined {
  if (!id.startsWith(`${FORCED_EVENT_ID}:`)) return undefined;
  const coinCost = Number(id.slice(FORCED_EVENT_ID.length + 1)) || 0;
  const mk = (suffix: string, zh: string) => ({
    key: `forced_binge_${suffix}`, speaker: "喜多郁代" as const, zh, ja: "",
  });
  return {
    id,
    title: "喜多的大爆發：怒吃大喝之夜",
    image: "snack",
    dialogue: mk("d",
      `精神、心情、肚子都快見底了，喜多終於大爆發！她氣呼呼地衝去夜市和甜點店大吃大喝：拉麵、炸雞、草莓聖代、布丁塔……全部掃光！這頓怒吃大喝花了 ${coinCost} 金幣${coinCost < FORCED_COIN_COST ? "（金幣不夠，錢包直接見底）" : ""}。吃飽喝足之後，她摸著肚子冷靜下來，精神、心情和肚子都回復了。{name}，下次要記得照顧她喔！`),
    choices: [
      {
        label: "對不起啦喜多，以後會注意的",
        reply: mk("a", "哼……看在{name}道歉的份上原諒你。下次我累了餓了不開心，要早點發現喔！不過剛才的草莓聖代真的好好吃……"),
        effects: [0, 0, 0],
      },
      {
        label: "吃飽就好，下次我請客",
        reply: mk("b", "真的嗎？那下次{name}要陪我一起吃！……不過這次真的太難受了，不要再讓我變成那樣了啦。"),
        effects: [0, 0, 0],
      },
    ],
  };
}

// Rotate today's visitor when the Taipei day rolls over.
function withTodaysVisitor(state: State): State {
  const day = taipeiDay();
  if (state.visitorDay === day && state.visitor) return state;
  const visitor = visitorForDay(day);
  return say(
    { ...state, visitor, visitorDay: day },
    GREETING_LINES[visitor]!,
  );
}

function pickEvent(state: State): EventDef {
  const recent = parseList(state.recentEvents);
  if (!recent.includes(CONCERT_EVENT.id) && Math.random() < CONCERT_CHANCE) {
    return CONCERT_EVENT;
  }
  const pool = EVENTS.filter((e) => !recent.includes(e.id));
  return pick(pool.length > 0 ? pool : EVENTS);
}

function startEvent(state: State): State {
  const def = pickEvent(state);
  const recent = [...parseList(state.recentEvents), def.id].slice(-60);
  return {
    ...state,
    pendingEvent: def.id,
    lastEventAt: new Date(),
    recentEvents: JSON.stringify(recent),
  };
}

// Chance-based trigger used on room entry / periodic refresh / after
// interactions. Manual triggerEvent bypasses chance and cooldown.
function maybeStartEvent(state: State, chance: number): State {
  if (state.pendingEvent) return state;
  if (
    state.lastEventAt &&
    Date.now() - state.lastEventAt.getTime() < EVENT_COOLDOWN
  ) {
    return state;
  }
  if (Math.random() >= chance) return state;
  return startEvent(state);
}

async function save(ctx: Ctx, state: State): Promise<State> {
  const db = ctx.db<typeof schema>();
  // Stat-danger forced event (2026-12-13): checked on every save
  // so interaction-driven stat drops trigger it too, not just
  // time decay. Deferred while another event card is open.
  const forced = maybeForcedEvent(state);
  const next = { ...forced.state, updatedAt: new Date() };
  await db.update(schema.petState).set(next).where(eq(schema.petState.id, 1));
  if (forced.triggered) {
    await addLog(ctx, "forced_event",
      `強制事件「喜多的大爆發：怒吃大喝之夜」：狀態見底大爆發，怒吃大喝 -${forced.coinCost} 金幣，精神/心情/肚子回復至安全值`);
  }
  return next;
}

async function addLog(ctx: Ctx, kind: string, line: string): Promise<void> {
  const db = ctx.db<typeof schema>();
  await db.insert(schema.interactionLog).values({ kind, line });
  const old = await db
    .select({ id: schema.interactionLog.id })
    .from(schema.interactionLog)
    .orderBy(desc(schema.interactionLog.id))
    .limit(1)
    .offset(40);
  const cutoff = old[0]?.id;
  if (cutoff != null) {
    await db
      .delete(schema.interactionLog)
      .where(lt(schema.interactionLog.id, cutoff));
  }
}

function cooldownUntil(state: State, kind: CooldownKind): string | null {
  const last = {
    feed: state.feedAt,
    guitar: state.guitarAt,
    rest: state.restAt,
    chat: state.chatAt,
    walk: state.walkAt,
    visit: state.visitAt,
  }[kind];
  if (!last) return null;
  const until = last.getTime() + COOLDOWNS[kind];
  return until > Date.now() ? new Date(until).toISOString() : null;
}

function assertCooldownReady(state: State, kind: CooldownKind): void {
  const until = cooldownUntil(state, kind);
  if (!until) return;
  const remainMs = new Date(until).getTime() - Date.now();
  const totalMins = Math.max(1, Math.ceil(remainMs / 60_000));
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  const remain =
    hours > 0
      ? mins > 0
        ? `${hours}小時${mins}分`
        : `${hours}小時`
      : `${mins}分`;
  throw new Error(`${COOLDOWN_LABEL[kind]}還在冷卻中，${remain}後再來喔！`);
}

// ---- battle charges + opponent range (2026-12-13) -----------------------
// Charges accrue +1 every 20 minutes with no cap, including offline:
// battleCharges is the settled balance, battleChargeAt the anchor the
// current window started at. Settling folds whole elapsed windows
// into the balance and advances the anchor by exactly those windows,
// so partial progress toward the next charge is never lost.
function settleBattleCharges(state: State, now = new Date()): State {
  const anchor = state.battleChargeAt?.getTime();
  if (anchor == null) return { ...state, battleChargeAt: now };
  const gained = Math.floor((now.getTime() - anchor) / BATTLE_CHARGE_MS);
  if (gained <= 0) return state;
  return {
    ...state,
    battleCharges: state.battleCharges + gained,
    battleChargeAt: new Date(anchor + gained * BATTLE_CHARGE_MS),
  };
}
function battleChargeInfo(state: State, now = new Date()): {
  available: number; nextAt: Date;
} {
  const settled = settleBattleCharges(state, now);
  const anchor = settled.battleChargeAt?.getTime() ?? now.getTime();
  return {
    available: Math.max(0, settled.battleCharges),
    nextAt: new Date(anchor + BATTLE_CHARGE_MS),
  };
}
// Rival rank range: our rank level (E-=1 … SSS+=24) -30% ~ +150%,
// at least 1 rank each way so early ranks still meet neighbours
// (clamped at E-/SSS+); every rank inside the range can be drawn.
function opponentRankRange(rankIdx: number): { min: number; max: number } {
  const level = rankIdx + 1;
  const downSpan = Math.max(1, Math.round(level * 0.3));
  const upSpan = Math.max(1, Math.round(level * 1.5));
  return {
    min: Math.max(0, rankIdx - downSpan),
    max: Math.min(RANKS.length - 1, rankIdx + upSpan),
  };
}
// Win-rate matchmaking (2026-12-13): inside the -30% ~ +150% rival
// range, the draw is biased by form measured against a 55% win-rate
// baseline — at exactly 55% the draw is centred on our own rank,
// above it rivals skew stronger (toward the +150% end), below it
// weaker (toward the -30% end), in proportion to the deviation.
// Total win rate (55% weight) plus the last-10-battles win rate
// (45%), each scaled by sample confidence, map to a position p
// across the range (0 = weakest reachable rank, 1 = strongest),
// anchored at our own rank's position inside the asymmetric range
// so the baseline stays a fair match instead of the range midpoint.
// Deviation is normalised by the headroom on each side of the
// baseline (45 points above, 55 below) so a perfect record reaches
// the strong end and a winless one the weak end. Ranks are drawn
// with Gaussian weights around p, so every rank in range stays
// reachable.
const MATCH_BASELINE_WR = 0.55;
interface MatchInfo {
  baselineWinRate: number; // 55
  winRate: number; // total, % (0 before any battle)
  recentWinRate: number | null; // last 10, %
  recentBattles: number;
  position: number; // 0..1 bias across the rival range
  label: string;
  note: string;
}
function matchInfo(state: State, recentResults: boolean[]): MatchInfo {
  const totalWr = state.battleCount > 0
    ? state.battleWins / state.battleCount : MATCH_BASELINE_WR;
  const confTotal = Math.min(state.battleCount, 20) / 20;
  const recentBattles = recentResults.length;
  const recentWr = recentBattles > 0
    ? recentResults.filter(Boolean).length / recentBattles : null;
  const confRecent = Math.min(recentBattles, 10) / 10;
  const deviation = (wr: number) => wr >= MATCH_BASELINE_WR
    ? (wr - MATCH_BASELINE_WR) / (1 - MATCH_BASELINE_WR)
    : (wr - MATCH_BASELINE_WR) / MATCH_BASELINE_WR;
  const bias = 0.45 * (
    deviation(totalWr) * 0.55 * confTotal
    + (recentWr == null ? 0 : deviation(recentWr) * 0.45 * confRecent)
  );
  // Anchor at our own rank inside the -30% ~ +150% range: the 55%
  // baseline draws around our rank, deviation slides the centre
  // toward the strong (+150%) or weak (-30%) end.
  const rankIdx = rankIndexOf(state.battleExp, state.reputation, state.rankFloor);
  const range = opponentRankRange(rankIdx);
  const anchor = range.max > range.min
    ? (rankIdx - range.min) / (range.max - range.min) : 0.5;
  const slide = bias / 0.45; // -1..1 at full confidence
  const position = Math.min(0.95, Math.max(0.05,
    slide >= 0 ? anchor + slide * (0.95 - anchor)
      : anchor + slide * (anchor - 0.05)));
  const label = state.battleCount === 0 ? "均衡匹配"
    : bias >= 0.18 ? "偏強匹配"
    : bias >= 0.06 ? "略偏強匹配"
    : bias <= -0.18 ? "偏弱匹配"
    : bias <= -0.06 ? "略偏弱匹配"
    : "均衡匹配";
  const winRate = state.battleCount > 0 ? Math.round(totalWr * 100) : 0;
  const recentWinRate = recentWr == null ? null : Math.round(recentWr * 100);
  const baselineWinRate = Math.round(MATCH_BASELINE_WR * 100);
  const note = state.battleCount === 0
    ? `還沒有對戰紀錄，先以 ${baselineWinRate}% 勝率為基準均衡匹配；之後勝率越高對手越強、越低對手越弱。`
    : `總勝率 ${winRate}%（${state.battleWins} 勝/${state.battleCount} 場）`
      + (recentWinRate == null ? "" : `、近 ${recentBattles} 場勝率 ${recentWinRate}%`)
      + `，以 ${baselineWinRate}% 為基準${winRate > baselineWinRate ? "偏高、對手偏強" : winRate < baselineWinRate ? "偏低、對手偏弱" : "、對手均衡"}`
      + `，本次${label}（對手在我方等級 -30%～+150% 範圍內）。`;
  return { baselineWinRate, winRate, recentWinRate, recentBattles, position, label, note };
}
// Loss penalty (2026-12-13, expanded 2026-12-14): losing no
// longer deducts coins. Instead a random proportion of the
// current rank's experience and reputation thresholds is
// deducted, each amount doubled (see battleLossPenalty). The drawn proportion starts at 3–9% and
// tapers by rank (×0.82 per rank) because thresholds grow roughly
// twice as fast as win rewards — without the taper a late-rank loss
// would erase many wins, with it the amount still grows with rank
// while staying comparable to a win's reward. It is also divided by
// the rank's threshold difficulty multiplier (the 2026-12-13
// late-game threshold raise) and by RANK_THRESHOLD_SCALE (×10 from
// 2026-12-13, cut to ×10/3 on 2026-12-14 when thresholds dropped
// to a third), so moving upgrade thresholds neither inflates nor
// deflates the deduction: the amount stays what it always was,
// per the user's "對戰成功/失敗的結算則不增加". The displayed base
// is the current (lower) threshold and the % rises to match. E- has
// a 0 threshold, so the next rank's threshold is
// the base there. The deduction is at least 1 while reputation
// remains and never takes it negative; crossing below the threshold
// can drop the band's rank (but never below the grandfathered
// rank_floor).
function battleLossPenalty(
  rankIdx: number,
  reputation: number,
  battleExp: number,
): {
  repLoss: number; expLoss: number; pct: number;
  repBase: number; expBase: number;
} {
  const next = RANKS[Math.min(1, RANKS.length - 1)]!;
  const repBase = RANKS[rankIdx]!.rep > 0 ? RANKS[rankIdx]!.rep : next.rep;
  const expBase = RANKS[rankIdx]!.exp > 0 ? RANKS[rankIdx]!.exp : next.exp;
  const factor = 0.6 + Math.random() * 0.4; // 60~100%, mean 80%
  const expMean = BATTLE_WIN_EXP_BASE * BATTLE_WIN_RANDOM_MEAN
    * Math.pow(BATTLE_WIN_EXP_GROWTH, rankIdx);
  const repMean = BATTLE_WIN_REP_BASE * BATTLE_WIN_RANDOM_MEAN
    * Math.pow(BATTLE_WIN_REP_GROWTH, rankIdx);
  // 2026-12-14 (user request): a loss deducts BOTH experience and
  // reputation (experience was not deducted before), and each
  // amount is double what the old reputation-only formula drew —
  // the same drawn % of each threshold, ×2. Each deduction is at
  // least 1 while that balance remains and never goes negative.
  const deduct = (mean: number, balance: number) =>
    Math.min(balance, Math.max(balance > 0 ? 1 : 0, Math.round(mean * factor)));
  // Five decimals: at top ranks the drawn % is ~0.001~0.003 even
  // after the 2026-12-14 threshold cut, which fewer decimals
  // would round away.
  return {
    repLoss: deduct(repMean, reputation),
    expLoss: deduct(expMean, battleExp),
    pct: Math.round(factor * 1000) / 10,
    repBase,
    expBase,
  };
}
async function recentBattleResults(ctx: Ctx): Promise<boolean[]> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select({ line: schema.interactionLog.line })
    .from(schema.interactionLog)
    .where(eq(schema.interactionLog.kind, "battle"))
    .orderBy(desc(schema.interactionLog.id))
    .limit(10);
  // Since 2026-12-14 one battle press consumes all accumulated
  // charges and settles ×that count, logged as one entry carrying
  // 「一次消耗 N 次」; expand it back into N results so the
  // last-10 win rate weights it as the N battles it consumed.
  const out: boolean[] = [];
  for (const r of rows) {
    const raw = r.line.match(/一次消耗 (\d+) 次/)?.[1];
    const count = raw ? Math.max(1, parseInt(raw, 10) || 1) : 1;
    const win = r.line.includes("：勝利");
    for (let i = 0; i < count && out.length < 10; i++) out.push(win);
    if (out.length >= 10) break;
  }
  return out;
}
function drawOpponentRank(range: { min: number; max: number }, position: number): number {
  const n = range.max - range.min + 1;
  if (n <= 1) return range.min;
  const sigma = 0.38;
  const weights = Array.from({ length: n }, (_, i) => {
    const pos = i / (n - 1);
    return Math.exp(-((pos - position) ** 2) / (2 * sigma * sigma));
  });
  const total = weights.reduce((a, w) => a + w, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < n; i++) {
    roll -= weights[i]!;
    if (roll <= 0) return range.min + i;
  }
  return range.max;
}
// Stable string hash (FNV-1a) for deterministic rival details: the
// same band on the same Taipei day always fields the same condition,
// cohesion, momentum etc. — assessment inputs, never win/lose dice.
function hashStr(s: string): number {
  let h = 0x811c9dc5;
  for (const ch of s) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 15;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  return h >>> 0;
}


// ---- progression systems -------------------------------------------------
function parseObj(raw: string | null): Record<string, number> {
  if (!raw) return {};
  try { const v: unknown = JSON.parse(raw); return v && typeof v === "object" ? (v as Record<string, number>) : {}; } catch { return {}; }
}
function monthDay(): string { return taipeiDay().slice(5); }
function earnCoins(state: State, amount: number): [State, number] {
  // No daily cap (removed 2026-12-12 at the user's request): every
  // earned coin is credited in full; coinsToday only tracks how many
  // were earned today for display.
  const day = taipeiDay();
  const today = state.coinsDay === day ? state.coinsToday : 0;
  const gain = Math.max(0, amount);
  return [{ ...state, coins: state.coins + gain, coinsToday: today + gain, coinsDay: day }, gain];
}
// 每日任務佇列 (2027-01-02)：每天從 TASK_POOL 隨機排 10 個
// （原本只挑 3 個），一次只出現 3 個，完成並領取獎勵後下一個
// 才補進來。排序以 day+taskId 的穩定雜湊決定，同一天重新整理
// 不會換順序、隔天重新洗牌。獎勵維持隨機 10~99 金幣，同樣以
// day+taskId 播種，介面顯示的金額就是領到的金額。
const DAILY_TASK_TOTAL = 10;
const DAILY_TASK_VISIBLE = 3;
function todaysTasks(day: string) {
  const queue = [...TASK_POOL]
    .sort((a, b) => hashStr(`${day}:queue:${a.id}`) - hashStr(`${day}:queue:${b.id}`))
    .slice(0, DAILY_TASK_TOTAL);
  return queue.map((t) => ({
    ...t,
    reward: 10 + (hashStr(`${day}:${t.id}`) % 90),
  }));
}
type DailyTask = ReturnType<typeof todaysTasks>[number];
// 目前看得到的任務：佇列中前 3 個還沒領取的。領掉一個，
// 後面的自動遞補上來（toRoom 只送這 3 個給介面）。
function visibleTasks(day: string, claimed: string[]): DailyTask[] {
  return todaysTasks(day)
    .filter((t) => !claimed.includes(t.id))
    .slice(0, DAILY_TASK_VISIBLE);
}
// 任務進度以 taskId 為鍵存 tasks_progress。舊版以 kind 為鍵，
// 讀取時 fallback 到 kind，讓改版當天已累積的進度不歸零；
// 之後寫入都用 taskId。
function taskProgress(prog: Record<string, number>, task: DailyTask): number {
  return prog[task.id] ?? prog[task.kind] ?? 0;
}
// Daily ability weakening (2026-12-13, replacing the old flat 0~3
// slip): on the first entry of each Taipei day, 樂團/唱功/吉他 are
// each weakened by an independent random 1%~5% (one decimal place),
// rounded to whole points and at least 1 point while above the
// starting baseline, never below that baseline （保底）. The settled
// amounts and percentages are shown in a toast and the log. The
// percentage rule itself is unchanged by the 9,999 cap (2026-12-13):
// it simply deducts more points at higher stats (100~500 at the cap),
// which the proportional growth/shop gains above are scaled to offset.
// Practice, concert events, battles and shop items keep them up.
const STAT_FLOORS = { band: 18, vocal: 22, guitar: 20 };
interface StatDecay {
  band: number; vocal: number; guitar: number;
  bandPct: number; vocalPct: number; guitarPct: number;
}
function rollDecay(current: number, floor: number): { amount: number; pct: number } {
  const pct = Math.round((1 + Math.random() * 4) * 10) / 10; // 1.0%~5.0%
  if (current <= floor) return { amount: 0, pct };
  const amount = Math.max(1, Math.round((current * pct) / 100));
  return { amount: Math.min(amount, current - floor), pct };
}
// Daily affection decay (2026-12-13, user request): on the first
// entry of each Taipei day, all four members' affection levels each
// drop an independent random 1~3 levels, floored at LV1. Points are
// reset to the new level's threshold (progress into the old level
// is not carried over), so the drop is exactly the drawn levels.
// Outfits already unlocked by Kita's affection are snapshotted into
// owned_outfits before the drop, so unlocked outfits are kept even
// though the level falls below their requirement. A null
// aff_decay_day (pre-0020 row) only stamps today; decay starts
// tomorrow, same convention as the ability weakening above.
interface AffectionDecay {
  kita: { from: number; to: number; drop: number };
  bocchi: { from: number; to: number; drop: number };
  nijika: { from: number; to: number; drop: number };
  ryo: { from: number; to: number; drop: number };
}
function rollAffectionDrop(points: number): {
  points: number; from: number; to: number; drop: number;
} {
  const from = affectionLevel(points);
  const roll = 1 + Math.floor(Math.random() * 3); // 1~3 levels
  const to = Math.max(1, from - roll);
  return { points: affectionPointsForLevel(to), from, to, drop: from - to };
}
function ensureDaily(
  state: State,
): [State, number, StatDecay | null, AffectionDecay | null, number] {
  const day = taipeiDay(); let reward = 0; let diamondReward = 0; let next = state;
  let decay: StatDecay | null = null;
  let affDecay: AffectionDecay | null = null;
  if (next.statDecayDay == null) {
    next = { ...next, statDecayDay: day };
  } else if (next.statDecayDay !== day) {
    const bandRoll = rollDecay(next.bandStat, STAT_FLOORS.band);
    const vocalRoll = rollDecay(next.vocalStat, STAT_FLOORS.vocal);
    const guitarRoll = rollDecay(next.guitarStat, STAT_FLOORS.guitar);
    decay = {
      band: bandRoll.amount, vocal: vocalRoll.amount, guitar: guitarRoll.amount,
      bandPct: bandRoll.pct, vocalPct: vocalRoll.pct, guitarPct: guitarRoll.pct,
    };
    next = {
      ...next,
      statDecayDay: day,
      bandStat: next.bandStat - decay.band,
      vocalStat: next.vocalStat - decay.vocal,
      guitarStat: next.guitarStat - decay.guitar,
    };
  }
  if (next.affDecayDay == null) {
    next = { ...next, affDecayDay: day };
  } else if (next.affDecayDay !== day) {
    // Keep already-unlocked affection outfits before Kita's level
    // drops below their requirement.
    const owned = new Set(ownedOutfitIds(next));
    for (const o of OUTFITS) {
      if (o.needAffection != null && outfitUnlocked(next, o.id)) owned.add(o.id);
    }
    const kita = rollAffectionDrop(next.affKita);
    const bocchi = rollAffectionDrop(next.affBocchi);
    const nijika = rollAffectionDrop(next.affNijika);
    const ryo = rollAffectionDrop(next.affRyo);
    affDecay = {
      kita: { from: kita.from, to: kita.to, drop: kita.drop },
      bocchi: { from: bocchi.from, to: bocchi.to, drop: bocchi.drop },
      nijika: { from: nijika.from, to: nijika.to, drop: nijika.drop },
      ryo: { from: ryo.from, to: ryo.to, drop: ryo.drop },
    };
    next = {
      ...next,
      affDecayDay: day,
      ownedOutfits: JSON.stringify([...owned]),
      affKita: kita.points,
      affBocchi: bocchi.points,
      affNijika: nijika.points,
      affRyo: ryo.points,
    };
  }
  if (next.coinsDay !== day) next = { ...next, coinsToday: 0, coinsDay: day };
  if (next.tasksDay !== day) next = { ...next, tasksDay: day, tasksProgress: "{}", tasksClaimed: "[]" };
  // 每日簽到 (2026-12-22 玩家定案): +100 金幣 +100 鑽石，連續
  // 天數每多 1 天各 +3，連續 30 天起各 190 封頂，斷簽重置
  // 第 1 天；同日不重領、舊存檔無欄位視為未簽到（signin.ts）。
  const signin = settleSignin(next.signinDay, next.signinStreak, day);
  if (signin.claimed) {
    next = { ...next, signinDay: day, signinStreak: signin.streak };
    [next, reward] = earnCoins(next, signin.coins);
    diamondReward = signin.diamonds;
    next = { ...next, diamonds: next.diamonds + diamondReward };
  } else if (next.signinStreak !== signin.streak) {
    next = { ...next, signinStreak: signin.streak };
  }
  return [next, reward, decay, affDecay, diamondReward];
}
function bumpTask(state: State, kind: string): State {
  const day = taipeiDay();
  const base = state.tasksDay === day ? state : { ...state, tasksDay: day, tasksProgress: "{}", tasksClaimed: "[]" };
  // 只有目前顯示中的任務累積進度 (2027-01-02)：還沒輪到的
  // 任務不會先被做完，補進畫面時從 0 開始算。
  const claimed = parseList(base.tasksClaimed);
  const prog = parseObj(base.tasksProgress);
  let changed = false;
  for (const task of visibleTasks(day, claimed)) {
    if (task.kind !== kind) continue;
    prog[task.id] = taskProgress(prog, task) + 1;
    changed = true;
  }
  if (!changed) return base;
  return { ...base, tasksProgress: JSON.stringify(prog) };
}
function addAffection(state: State, who: string, rawAmt: number): State {
  // 好感度增加速度減半 (2026-12-13): every gain counts half; levels
  // run to LV99 with a steepening curve (see features.ts).
  const amt = rawAmt / 2;
  if (who === "後藤一里") return { ...state, affBocchi: state.affBocchi + amt };
  if (who === "伊地知虹夏") return { ...state, affNijika: state.affNijika + amt };
  if (who === "山田涼") return { ...state, affRyo: state.affRyo + amt };
  if (who === "結束樂團") return { ...state, affKita: state.affKita + amt, affBocchi: state.affBocchi + amt, affNijika: state.affNijika + amt, affRyo: state.affRyo + amt };
  return { ...state, affKita: state.affKita + amt };
}
function collectedIds(state: State): string[] { return parseList(state.collected); }
function checkAchievements(state: State): [State, string[]] {
  const have = new Set(parseList(state.achievements));
  const ids = collectedIds(state);
  const byCat = (c: Category) => ALL_EVENTS.filter((e) => categoryOf(e) === c && ids.includes(e.id)).length;
  const onsenTotal = ALL_EVENTS.filter((e) => categoryOf(e) === "onsen").length;
  const postcards = parsePostcards(state.postcards).length;
  const ownedCards = parseOwnedCards(state.ownedCards);
  const cardDistinct = Object.keys(ownedCards).length;
  const cardHasRarity = (r: string) =>
    CARDS.some((c) => c.rarity === r && (ownedCards[c.id] ?? 0) > 0);
  const cond: Record<string, boolean> = {
    gacha1: state.gachaCount >= 1, gacha10: state.gachaCount >= 10,
    collect10: ids.length >= 10, collect50: ids.length >= 50,
    collect100: ids.length >= 100, collect200: ids.length >= 200,
    taiwan20: byCat("taiwan") >= 20, japan20: byCat("japan") >= 20,
    onsen5: byCat("onsen") >= 5, onsen_all: onsenTotal > 0 && byCat("onsen") >= onsenTotal,
    concert1: ids.includes("concert"), guitar10: state.guitarCount >= 10,
    walk10: state.walkCount >= 10, feed10: state.feedCount >= 10,
    visit10: state.visitCount >= 10, aff_kita50: affectionLevel(state.affKita) >= 30,
    aff_all30: affectionLevel(state.affKita) >= 20 && affectionLevel(state.affBocchi) >= 20 && affectionLevel(state.affNijika) >= 20 && affectionLevel(state.affRyo) >= 20,
    signin7: state.signinStreak >= 7, postcard10: postcards >= 10,
    // live5 was 直播新星； repurposed 2026-12-13 when 直播 became
    // the 卡片 collection (id kept so earned unlocks survive).
    live5: cardDistinct >= 5, dream3: state.dreamCount >= 3, cook5: state.cookCount >= 5,
    card_draw1: state.cardDrawCount >= 1,
    card_collect10: cardDistinct >= 10, card_collect30: cardDistinct >= 30,
    card_ssr: cardHasRarity("SSR"), card_ur: cardHasRarity("UR"),
    card_lr: cardHasRarity("LR"), card_all105: cardDistinct >= CARDS.length,
    battle_win1: state.battleWins >= 1, battle_win10: state.battleWins >= 10,
    battle_win50: state.battleWins >= 50,
    collect500: ids.length >= 500, collect1000: ids.length >= 1000,
    taiwan100: byCat("taiwan") >= 100, japan100: byCat("japan") >= 100,
    onsen30: byCat("onsen") >= 30, concert20: byCat("concert") >= 20,
    battle_collect20: byCat("battle") >= 20, coast30: byCat("coast") >= 30,
    world20: byCat("world") >= 20, world50: byCat("world") >= 50,
    world100: byCat("world") >= 100, tour20: byCat("tour") >= 20,
    tour50: byCat("tour") >= 50, tour100: byCat("tour") >= 100,
    collect1300: ids.length >= 1300, postcard30: postcards >= 30,
    fest10: byCat("fest") >= 10, fest25: byCat("fest") >= 25,
    fest54: byCat("fest") >= 56, act10: byCat("activity") >= 10,
    act25: byCat("activity") >= 25, act54: byCat("activity") >= 54,
    collect1500: ids.length >= 1500,
    mount10: byCat("mount") >= 10, mount30: byCat("mount") >= 30,
    beach10: byCat("beach") >= 10, beach25: byCat("beach") >= 25,
    mall10: byCat("mall") >= 10, mall25: byCat("mall") >= 25,
    club10: byCat("club") >= 10, club25: byCat("club") >= 25,
    joint10: byCat("joint") >= 10, joint30: byCat("joint") >= 30,
    collect1700: ids.length >= 1700,
    baiyue10: byCat("baiyue") >= 10, baiyue25: byCat("baiyue") >= 25,
    baiyue50: byCat("baiyue") >= 50, collect1800: ids.length >= 1800,
    craft10: byCat("craft") >= 10, craft20: byCat("craft") >= 23,
    pet10: byCat("pet") >= 10, pet20: byCat("pet") >= 23,
    trad10: byCat("trad") >= 10, trad20: byCat("trad") >= 23,
    sci10: byCat("sci") >= 10, sci20: byCat("sci") >= 23,
    collect1900: ids.length >= 1900,
    garden5: byCat("garden") >= 5, garden11: byCat("garden") >= 11,
    board5: byCat("board") >= 5, board10: byCat("board") >= 10,
    astro5: byCat("astro") >= 5, astro10: byCat("astro") >= 10,
    farm5: byCat("farm") >= 5, farm10: byCat("farm") >= 10,
    collect1950: ids.length >= 1950,
    rank_d: rankIndexOf(state.battleExp, state.reputation, state.rankFloor) >= 3,
    rank_b: rankIndexOf(state.battleExp, state.reputation, state.rankFloor) >= 9,
    rank_s: rankIndexOf(state.battleExp, state.reputation, state.rankFloor) >= 15,
  };
  const fresh: string[] = [];
  for (const a of ACHIEVEMENTS) if (cond[a.id] && !have.has(a.id)) { have.add(a.id); fresh.push(a.name); }
  return fresh.length ? [{ ...state, achievements: JSON.stringify([...have]) }, fresh] : [state, []];
}
function ownedOutfitIds(state: State): string[] {
  return parseList(state.ownedOutfits);
}
function outfitClaimable(state: State, id: string): boolean {
  const o = OUTFITS.find((x) => x.id === id); if (!o) return false;
  if (!o.festivalFrom || !o.festivalTo) return false;
  if (ownedOutfitIds(state).includes(id)) return false;
  const md = monthDay();
  // Windows may wrap the year end (e.g. 跨年 12-28 ~ 01-02).
  return o.festivalFrom <= o.festivalTo
    ? md >= o.festivalFrom && md <= o.festivalTo
    : md >= o.festivalFrom || md <= o.festivalTo;
}
function outfitUnlocked(state: State, id: string): boolean {
  const o = OUTFITS.find((x) => x.id === id); if (!o) return false;
  if (ownedOutfitIds(state).includes(id)) return true;
  if (o.price != null || o.festivalFrom) return false;
  if (o.needAffection != null) return affectionLevel(state.affKita) >= o.needAffection;
  if (o.needAchievement) return parseList(state.achievements).includes(o.needAchievement);
  if (o.needCollected != null) return collectedIds(state).length >= o.needCollected;
  return true;
}
interface Postcard { id: string; title: string; image: string; date: string; text: string }
function parsePostcards(raw: string | null): Postcard[] {
  if (!raw) return [];
  try { const v: unknown = JSON.parse(raw); return Array.isArray(v) ? (v as Postcard[]) : []; } catch { return []; }
}
function collectEvent(state: State, def: EventDef): State {
  const ids = collectedIds(state);
  let next = ids.includes(def.id) ? state : { ...state, collected: JSON.stringify([...ids, def.id]) };
  const cat = categoryOf(def);
  if (cat === "taiwan" || cat === "japan" || cat === "onsen" || cat === "coast" || cat === "world" || cat === "tour" || cat === "fest" || cat === "activity" || cat === "mount" || cat === "beach" || cat === "mall" || cat === "club" || cat === "joint" || cat === "baiyue" || cat === "craft" || cat === "pet" || cat === "trad" || cat === "sci" || cat === "garden" || cat === "board" || cat === "astro" || cat === "farm") {
    const cards = parsePostcards(next.postcards);
    if (!cards.some((c) => c.id === def.id)) {
      const card: Postcard = { id: def.id, title: def.title, image: def.image, date: taipeiDay(), text: def.dialogue.zh.split("\n")[0] ?? def.dialogue.zh };
      next = { ...next, postcards: JSON.stringify([card, ...cards].slice(0, 2500)) };
    }
  }
  return next;
}
// ---- 禮物箱序號 (2026-12-14) -------------------------------------------
// Claim record persisted in pet_state.gift_redemptions (JSON, newest
// first). It is both the once-per-code guard and the history the
// 禮物箱 dialog shows; codes are stored normalized (see giftCodes.ts).
interface GiftRedemption {
  code: string;
  title: string;
  rewardText: string;
  at: string;
}
function parseGiftRedemptions(raw: string | null): GiftRedemption[] {
  if (!raw) return [];
  try {
    const v: unknown = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    return v.filter(
      (x): x is GiftRedemption =>
        !!x && typeof x === "object" &&
        typeof (x as GiftRedemption).code === "string" &&
        typeof (x as GiftRedemption).title === "string" &&
        typeof (x as GiftRedemption).rewardText === "string" &&
        typeof (x as GiftRedemption).at === "string",
    );
  } catch {
    return [];
  }
}

// Settle one gift code's reward onto the state and describe what was
// actually credited (ability/condition caps can trim a nominal
// amount, so the text reports the real gain). Item ids are resolved
// against the existing catalogs; an unknown id is a configuration
// error in giftCodes.ts and aborts the claim before anything is
// recorded, so the code stays redeemable once fixed.
function applyGiftReward(
  state: State,
  def: GiftCodeDef,
): { state: State; rewardText: string; coinGain: number; growth: Growth } {
  const r = def.reward;
  const parts: string[] = [];
  let next = state;
  let coinGain = 0;
  const growth: Growth = { band: 0, vocal: 0, guitar: 0 };
  const num = (label: string, amount: number | undefined, unit = "") => {
    if (!amount) return;
    parts.push(`${label} +${amount.toLocaleString("zh-TW")}${unit}`);
  };

  if (r.coins) {
    [next, coinGain] = earnCoins(next, r.coins);
    num("金幣", coinGain);
  }
  if (r.diamonds) {
    next = { ...next, diamonds: next.diamonds + r.diamonds };
    num("鑽石", r.diamonds);
  }
  if (r.cardFragments) {
    next = { ...next, cardFragments: next.cardFragments + r.cardFragments };
    num("保底碎片", r.cardFragments);
  }
  if (r.battleCharges) {
    next = settleBattleCharges(next);
    next = { ...next, battleCharges: next.battleCharges + r.battleCharges };
    num("對戰次數", r.battleCharges);
  }
  const stat = (
    label: string,
    key: "bandStat" | "vocalStat" | "guitarStat",
    growthKey: keyof Growth,
    amount: number | undefined,
  ) => {
    if (!amount) return;
    const gain = Math.max(0, Math.min(STAT_CAP - next[key], amount));
    next = { ...next, [key]: next[key] + gain };
    growth[growthKey] += gain;
    parts.push(gain > 0 ? `${label} +${gain}` : `${label} 已達上限 9,999`);
  };
  stat("樂團", "bandStat", "band", r.band);
  stat("唱功", "vocalStat", "vocal", r.vocal);
  stat("吉他", "guitarStat", "guitar", r.guitar);
  if (r.exp) {
    next = { ...next, battleExp: next.battleExp + r.exp };
    num("對戰經驗", r.exp);
  }
  if (r.reputation) {
    next = { ...next, reputation: next.reputation + r.reputation };
    parts.push(`聲望 +${formatWan(r.reputation)}`);
  }
  if (r.fans) {
    next = { ...next, fans: next.fans + r.fans };
    parts.push(`粉絲 +${formatWan(r.fans)}`);
  }
  const condition = (
    label: string,
    key: "energy" | "mood" | "hunger",
    amount: number | undefined,
  ) => {
    if (!amount) return;
    const after = clamp(next[key] + amount, 0);
    const gain = after - next[key];
    next = { ...next, [key]: after };
    parts.push(
      gain !== 0
        ? `${label} ${gain > 0 ? "+" : ""}${gain}`
        : `${label} 已達${amount > 0 ? "上限" : "下限"}`,
    );
  };
  condition("精神", "energy", r.energy);
  condition("心情", "mood", r.mood);
  condition("肚子", "hunger", r.hunger);
  if (r.affection) {
    const aff = r.affection;
    next = {
      ...next,
      affKita: next.affKita + (aff.kita ?? 0),
      affBocchi: next.affBocchi + (aff.bocchi ?? 0),
      affNijika: next.affNijika + (aff.nijika ?? 0),
      affRyo: next.affRyo + (aff.ryo ?? 0),
    };
    num("喜多好感", aff.kita, "點");
    num("小孤獨好感", aff.bocchi, "點");
    num("虹夏好感", aff.nijika, "點");
    num("涼好感", aff.ryo, "點");
  }
  if (r.outfitId) {
    const outfit = OUTFITS.find((o) => o.id === r.outfitId);
    if (!outfit) throw new Error("這組序號的獎勵設定有問題（找不到換裝），先跟{name}說一聲喔！");
    if (outfitUnlocked(next, outfit.id)) {
      parts.push(`換裝「${outfit.name}」（已擁有）`);
    } else {
      next = {
        ...next,
        ownedOutfits: JSON.stringify([...ownedOutfitIds(next), outfit.id]),
      };
      parts.push(`換裝「${outfit.name}」解鎖`);
    }
  }
  if (r.shopItemId) {
    const item = SHOP_ITEMS.find((i) => i.id === r.shopItemId);
    if (!item) throw new Error("這組序號的獎勵設定有問題（找不到道具），先跟{name}說一聲喔！");
    const e = item.effects;
    const itemGrowth: Growth = {
      band: shopStatGain(next.bandStat, e.band ?? 0),
      vocal: shopStatGain(next.vocalStat, e.vocal ?? 0),
      guitar: shopStatGain(next.guitarStat, e.guitar ?? 0),
    };
    growth.band += itemGrowth.band;
    growth.vocal += itemGrowth.vocal;
    growth.guitar += itemGrowth.guitar;
    const effectParts: string[] = [];
    if (itemGrowth.band) effectParts.push(`樂團 +${itemGrowth.band}`);
    if (itemGrowth.vocal) effectParts.push(`唱功 +${itemGrowth.vocal}`);
    if (itemGrowth.guitar) effectParts.push(`吉他 +${itemGrowth.guitar}`);
    if (e.exp) effectParts.push(`對戰經驗 +${e.exp}`);
    if (e.rep) effectParts.push(`聲望 +${formatWan(e.rep)}`);
    if (e.energy) effectParts.push(`精神 +${e.energy}`);
    if (e.mood) effectParts.push(`心情 +${e.mood}`);
    if (e.hunger) effectParts.push(`肚子 +${e.hunger}`);
    const affGain = shopAffectionGains(next, e);
    effectParts.push(...affectionGainParts(e, affGain));
    next = {
      ...next,
      affKita: next.affKita + affGain.kita,
      affBocchi: next.affBocchi + affGain.bocchi,
      affNijika: next.affNijika + affGain.nijika,
      affRyo: next.affRyo + affGain.ryo,
      bandStat: next.bandStat + itemGrowth.band,
      vocalStat: next.vocalStat + itemGrowth.vocal,
      guitarStat: next.guitarStat + itemGrowth.guitar,
      battleExp: next.battleExp + (e.exp ?? 0),
      reputation: next.reputation + (e.rep ?? 0),
      energy: clamp(next.energy + (e.energy ?? 0), 0),
      mood: clamp(next.mood + (e.mood ?? 0), 0),
      hunger: clamp(next.hunger + (e.hunger ?? 0), 0),
    };
    parts.push(`道具「${item.name}」${effectParts.length ? `（${effectParts.join("、")}）` : ""}`);
  }
  if (r.cardId) {
    const card = CARDS.find((c) => c.id === r.cardId);
    if (!card) throw new Error("這組序號的獎勵設定有問題（找不到卡片），先跟{name}說一聲喔！");
    const owned = parseOwnedCards(next.ownedCards);
    owned[card.id] = (owned[card.id] ?? 0) + 1;
    next = { ...next, ownedCards: JSON.stringify(owned) };
    parts.push(`卡片「${card.character}・${card.name}（${card.rarity}）」`);
  }
  if (parts.length === 0) {
    throw new Error("這組序號的獎勵設定有問題（沒有獎勵內容），先跟{name}說一聲喔！");
  }
  return { state: next, rewardText: parts.join("、"), coinGain, growth };
}

// 節日限定事件一次限定 (2026-12-24 {name}指示)：免費限時事件只能
// 點一次看，看完（選完選項）橫幅就消失、同一個節日不再出現，
// 隔年同一節日才再來。完成紀錄存 festivalEventDone
// （"<festivalId>:<台北年份>"），chooseEvent 完成節日事件時寫入；
// 橫幅顯示（toRoom）、自動觸發（getRoom）與手動參加
// （festivalEvent）都先查這裡，之前能一直點刷數值的漏洞就此封掉。
// 舊存檔由 localSave 從互動紀錄回填最近一次已完成的節日事件。
function festivalDoneKey(festivalId: string): string {
  return `${festivalId}:${taipeiDay().slice(0, 4)}`;
}
function festivalAvailable(state: State): ReturnType<typeof festivalOn> {
  const fest = festivalOn(monthDay());
  if (!fest) return null;
  return state.festivalEventDone === festivalDoneKey(fest.id) ? null : fest;
}

function festivalDef(id: string): EventDef | undefined {
  const f = FESTIVALS.find((x) => `festival:${x.id}` === id); if (!f) return undefined;
  const mk = (suffix: string, zh: string) => ({ key: `fest_${f.id}_${suffix}`, speaker: "喜多郁代" as const, zh, ja: "" });
  return { id, title: f.title, image: f.id === "christmas" || f.id === "newyear" ? "group" : f.id === "summer_festival" ? "festival" : "kita",
    dialogue: mk("d", f.dialogue),
    choices: [
      { label: f.choices[0].label, reply: mk("a", f.choices[0].reply), effects: f.choices[0].effects },
      { label: f.choices[1].label, reply: mk("b", f.choices[1].reply), effects: f.choices[1].effects }] };
}
function findEvent(id: string): EventDef | undefined {
  return ALL_EVENTS.find((e) => e.id === id) ?? festivalDef(id) ?? forcedDef(id);
}
type Extras = Partial<Pick<Room, "walkResult" | "visitResult" | "newAchievements" | "coinGain" | "signinReward" | "signinDiamonds" | "dream" | "groupChat" | "growth" | "battleResult" | "statDecay" | "affectionDecay" | "shopResult" | "tarotFresh" | "slotResult" | "scratchResult" | "blackjackResult" | "redpointEvents" | "redpointResult" | "cardResult" | "cardResults" | "giftResult" | "rhythmResult" | "mahjongStart" | "mahjongResult" | "horseResult" | "horseTrainResult" | "match3Start" | "match3Result" | "budokaiTrainResult" | "budokaiBattleResult">>;

// Casino mood/energy effect (2026-12-12, tuned same day per user):
// a miss — slot spin with no payout, or a scratch ticket with no
// prize — costs 心情 a flat random 1~10 (reported in the
// result as moodDelta), 精神 dipping a little alongside. Any payout
// counts as a hit and lifts 心情 instead, scaled by the result
// relative to the stake; jackpots get a celebration bump. Floors
// keep her from rock bottom.
function casinoMoodEnergy(
  net: number,
  stake: number,
  big: boolean,
  miss: boolean,
  payout = 0,
): { mood: number; energy: number } {
  if (big) return { mood: 10, energy: 5 };
  if (miss) {
    const loss = 1 + Math.floor(Math.random() * 10); // 1~10
    return { mood: -loss, energy: -Math.min(3, Math.ceil(loss / 4)) };
  }
  if (net > 0 || payout > 0) {
    const ratio = (net > 0 ? net : payout) / Math.max(1, stake);
    const mood = Math.min(8, 1 + Math.round(ratio * 2));
    return { mood, energy: Math.max(1, Math.round(mood / 2)) };
  }
  return { mood: 1, energy: 0 };
}

function casinoForRoom(state: State): Room["casino"] {
  const c = parseCasino(state.casinoState);
  return {
    slot: {
      plays: state.slotCount, wins: state.slotWins,
      wagered: state.slotWagered, paid: state.slotPaid,
      freeSpins: c.freeSpins, freeBet: c.freeBet,
      bets: [...SLOT_BETS],
      paytable: SLOT_PAYTABLE.map((p) => ({ ...p })),
    },
    scratch: {
      price: SCRATCH_PRICE, jackpot: SCRATCH_JACKPOT,
      plays: state.scratchCount, wins: state.scratchWins,
      jackpots: state.scratchJackpots,
      wagered: state.scratchWagered, paid: state.scratchPaid,
      tiers: [...SCRATCH_TIER_PRIZES],
      themes: SCRATCH_THEMES.map((t) => ({
        id: t.id, name: t.name, tagline: t.tagline, play: t.play,
      })),
      pending: c.scratch ? scratchFace(c.scratch) : null,
    },
  };
}

// 黑傑克/撿紅點 settlement shared by deal/act/start/play: fold
// the result into lifetime stats, mood/energy (casino rules: a
// loss costs 心情 1~10, a win lifts it), coins and the dialogue
// line. Returns the new state, the coin gain and the result
// payload for the dialog.
function settleBlackjackInto(
  state: State,
  poker: PokerState,
  settled: BjSettle,
): { state: State; coinGain: number; result: NonNullable<Room["blackjackResult"]> } {
  poker.bj.hand = null;
  poker.bj.stats.plays += 1;
  poker.bj.stats.wins += settled.net > 0 ? 1 : 0;
  poker.bj.stats.wagered += settled.totalBet;
  poker.bj.stats.paid += settled.payout;
  poker.bj.pushes += settled.outcome === "push" ? 1 : 0;
  poker.bj.blackjacks += settled.outcome === "blackjack" ? 1 : 0;
  const big = settled.outcome === "blackjack";
  const delta = casinoMoodEnergy(
    settled.net, settled.totalBet, big, settled.net < 0, settled.payout,
  );
  const line = big
    ? pick(BJ_LINES_BLACKJACK)
    : settled.net > 0
      ? pick(BJ_LINES_WIN)
      : settled.outcome === "push"
        ? pick(BJ_LINES_PUSH)
        : pick(BJ_LINES_LOSE);
  let next = say(
    {
      ...state,
      pokerState: JSON.stringify(poker),
      mood: clamp(state.mood + delta.mood, 0),
      energy: clamp(state.energy + delta.energy, 0),
    },
    { key: "blackjack", speaker: "喜多郁代", zh: line, ja: "" },
  );
  let coinGain = 0;
  if (settled.payout > 0) [next, coinGain] = earnCoins(next, settled.payout);
  return {
    state: next,
    coinGain,
    result: {
      ...settled,
      moodDelta: delta.mood, energyDelta: delta.energy, line,
    },
  };
}

function settleRedPointInto(
  state: State,
  poker: PokerState,
  settled: RpSettle,
): { state: State; coinGain: number; result: NonNullable<Room["redpointResult"]> } {
  poker.rp.game = null;
  poker.rp.stats.plays += 1;
  poker.rp.stats.wins += settled.outcome === "win" ? 1 : 0;
  // wagered is legacy (pre-2027-01-02 betting rules); paid now
  // accumulates the +50 win rewards.
  poker.rp.stats.paid += settled.coinReward;
  poker.rp.draws += settled.outcome === "draw" ? 1 : 0;
  // Playing with a bandmate always lifts the mood a little; a
  // win lifts it more. Losing never deducts coins or mood
  // (2027-01-02 玩家指示）.
  const delta = settled.outcome === "win"
    ? casinoMoodEnergy(settled.coinReward, settled.coinReward, false, false, settled.coinReward)
    : { mood: 1, energy: 0 };
  const line = pick(RP_LINES[settled.opponent][settled.outcome]);
  // Opponent affection: +5 every finished game, +15 on a win,
  // capped at the LV99 point total (actual gain reported).
  const cap = affectionPointsForLevel(AFFECTION_MAX_LEVEL);
  const affField = {
    kita: "affKita", bocchi: "affBocchi",
    nijika: "affNijika", ryo: "affRyo",
  }[settled.opponent] as "affKita" | "affBocchi" | "affNijika" | "affRyo";
  const affectionGain = Math.max(
    0, Math.min(settled.affectionGain, cap - state[affField]),
  );
  let next = say(
    {
      ...state,
      [affField]: state[affField] + affectionGain,
      pokerState: JSON.stringify(poker),
      mood: clamp(state.mood + delta.mood, 0),
      energy: clamp(state.energy + delta.energy, 0),
    },
    {
      key: "redpoint",
      speaker: RP_OPPONENT_NAMES[settled.opponent],
      zh: line, ja: "",
    },
  );
  let coinGain = 0;
  const payout = settled.coinReward + settled.legacyRefund;
  if (payout > 0) [next, coinGain] = earnCoins(next, payout);
  return {
    state: next,
    coinGain,
    result: {
      opponent: settled.opponent,
      opponentName: RP_OPPONENT_NAMES[settled.opponent],
      outcome: settled.outcome,
      playerPoints: settled.playerPoints,
      aiPoints: settled.aiPoints,
      diff: settled.diff,
      coinReward: settled.coinReward,
      legacyRefund: settled.legacyRefund,
      affectionGain,
      moodDelta: delta.mood, energyDelta: delta.energy, line,
    },
  };
}

function parseTarotReading(raw: string | null): TarotReading | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as TarotReading;
    return parsed && Array.isArray(parsed.cards) && parsed.cards.length === 3
      ? parsed : null;
  } catch { return null; }
}

function parseTarotHistory(raw: string | null): TarotReading[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as TarotReading[];
    return Array.isArray(parsed)
      ? parsed.filter((r) => r && Array.isArray(r.cards) && r.cards.length === 3)
      : [];
  } catch { return []; }
}

function tarotForRoom(state: State): Room["tarot"] {
  const today = state.tarotDay === taipeiDay()
    ? parseTarotReading(state.tarotReading) : null;
  const history = parseTarotHistory(state.tarotHistory)
    .filter((r) => r.date !== taipeiDay())
    .slice(0, 14)
    .map((r) => ({
      date: r.date, stars: r.stars, overall: r.overall,
      cards: r.cards.map((c) => ({
        id: c.id, name: c.name, en: c.en, arcana: c.arcana, suit: c.suit,
        rank: c.rank, numeral: c.numeral, element: c.element,
        reversed: c.reversed, position: c.position,
        keywords: c.keywords, meaning: c.meaning,
      })),
      luckyColor: r.luckyColor, luckyItem: r.luckyItem,
      luckyNumber: r.luckyNumber,
    }));
  return { today, history };
}

// ---- shop shelf ---------------------------------------------------------
// Stock refreshes every 300 minutes (2026-12-13, user request;
// previously every 6 hours on Taipei clock boundaries 00/06/12/18):
// 8 of the 50 items chosen by a slot-seeded shuffle, so stock is
// stable within a slot and changes at each boundary. 300 minutes
// does not divide a day, so the cycle runs continuously — every
// slot is exactly 300 minutes and the boundary clock times drift
// through the day. Taipei is UTC+8 with no DST, so shifting the
// epoch by +8h anchors the cycle to Taipei wall time. Prices
// instead fluctuate once per Taipei day (2026-12-13): each item gets
// a deterministic -33%…+33% change vs its base price （原價） for the
// day, stable across all slots that day and re-rolled the next,
// with no minimum/maximum amount clamp on the resulting 現價.
const SHOP_SLOT_MS = 300 * 60 * 1000;
function shopSlot(now = new Date()): { key: string; day: string; nextRefreshAt: Date } {
  const taipeiMs = now.getTime() + 8 * 3600 * 1000;
  const slotIndex = Math.floor(taipeiMs / SHOP_SLOT_MS);
  return {
    key: `s${slotIndex}`,
    day: taipeiDay(now),
    nextRefreshAt: new Date((slotIndex + 1) * SHOP_SLOT_MS - 8 * 3600 * 1000),
  };
}

// Today's % change for one item: FNV-1a over "day:itemId" with a
// murmur-style finalizer so neighbouring days/items decorrelate,
// mapped uniformly onto -33…+33.
function shopDailyPct(day: string, itemId: string): number {
  let h = 0x811c9dc5;
  for (const ch of `${day}:${itemId}`) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 15;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  return ((h >>> 0) % 67) - 33;
}

function shopShelf(
  slotKey: string,
  day: string,
  stats: Pick<State, "bandStat" | "vocalStat" | "guitarStat">,
): {
  id: string; name: string; desc: string;
  price: number; basePrice: number; pricePct: number; effectLabel: string;
}[] {
  let seed = 0;
  for (const ch of slotKey) seed = (seed * 31 + ch.charCodeAt(0)) % 100003;
  const pool = SHOP_ITEMS.map((item, i) => ({ item, key: (seed * (i + 7) + i * i * 13) % 997 }));
  pool.sort((a, b) => a.key - b.key);
  return pool.slice(0, 8).map(({ item }) => {
    const pricePct = shopDailyPct(day, item.id);
    // No floor/cap on the amount: the daily % is the only bound.
    const price = Math.round(item.price * (100 + pricePct) / 100);
    const parts: string[] = [];
    const e = item.effects;
    // Ability labels show the actual scaled gain for the current
    // stats (shopStatGain), not the item's base amount.
    const statPart = (label: string, current: number, base?: number) => {
      if (!base) return;
      const gain = shopStatGain(current, base);
      parts.push(gain > 0 ? `${label} +${gain}` : `${label} 已達上限 9,999`);
    };
    statPart("樂團", stats.bandStat, e.band);
    statPart("唱功", stats.vocalStat, e.vocal);
    statPart("吉他", stats.guitarStat, e.guitar);
    parts.push(...affectionGainParts(e, shopAffectionGains(stats, e)));
    if (e.exp) parts.push(`對戰經驗 +${e.exp}`);
    if (e.rep) parts.push(`聲望 +${formatWan(e.rep)}`);
    if (e.energy) parts.push(`精神 +${e.energy}`);
    if (e.mood) parts.push(`心情 +${e.mood}`);
    if (e.hunger) parts.push(`肚子 +${e.hunger}`);
    return {
      id: item.id, name: item.name, desc: item.desc,
      price, basePrice: item.price, pricePct, effectLabel: parts.join("、"),
    };
  });
}

// ---- room decos （佈置） -------------------------------------------------
// Same 300-minute slot cycle as the item shelf: a slot-seeded shuffle
// picks which decos are buyable this slot (5~7 of the 21-deco
// catalog). Owned decos stay
// equippable forever regardless of the shelf; the default deco is
// always owned and never on the shelf.
function decoShelfIds(slotKey: string): string[] {
  let seed = 0;
  for (const ch of `deco:${slotKey}`) seed = (seed * 31 + ch.charCodeAt(0)) % 100003;
  const pool = ROOM_DECOS.map((deco, i) => ({ deco, key: (seed * (i + 11) + i * i * 17) % 997 }));
  pool.sort((a, b) => a.key - b.key);
  const maxShow = Math.min(ROOM_DECOS.length, 7);
  const minShow = Math.min(ROOM_DECOS.length, 5);
  const count = maxShow === 0 ? 0 : minShow + (seed % (maxShow - minShow + 1));
  return pool.slice(0, count).map(({ deco }) => deco.id);
}
function ownedDecoIds(state: State): string[] {
  return parseList(state.ownedDecos).filter((id) => ROOM_DECOS.some((d) => d.id === id));
}
function equippedDecoId(state: State): string {
  return state.roomDeco !== DEFAULT_ROOM_DECO.id && ownedDecoIds(state).includes(state.roomDeco)
    ? state.roomDeco
    : DEFAULT_ROOM_DECO.id;
}
function decoCatalog(state: State, slotKey: string): Room["shop"]["decos"] {
  const owned = ownedDecoIds(state);
  const equipped = equippedDecoId(state);
  const shelf = decoShelfIds(slotKey);
  return [
    { id: DEFAULT_ROOM_DECO.id, name: DEFAULT_ROOM_DECO.name, desc: DEFAULT_ROOM_DECO.desc,
      price: 0, owned: true, equipped: equipped === DEFAULT_ROOM_DECO.id, onShelf: false },
    ...ROOM_DECOS.map((deco) => ({
      id: deco.id, name: deco.name, desc: deco.desc, price: ROOM_DECO_PRICE,
      owned: owned.includes(deco.id), equipped: equipped === deco.id,
      onShelf: shelf.includes(deco.id),
    })),
  ];
}

// Rank info for the purple rank bar: current label, reputation and
// battle experience, plus the next rank's exp/rep requirements so
// the subtitle can show current progress against them (2026-12-13).
// Fans are shown separately in the bar and are not a rank gate.
// The next rank is index + 1 even when the current rank is held by
// the grandfathered floor — reaching it means meeting its thresholds.
function rankInfo(state: State): Room["rank"] {
  const index = rankIndexOf(state.battleExp, state.reputation, state.rankFloor);
  const current = RANKS[index]!;
  const next = RANKS[index + 1];
  if (!next) {
    return { label: current.label, index, nextLabel: null, reputation: state.reputation,
      exp: state.battleExp, nextExp: null, nextRep: null,
      hint: "已站在傳說的頂點，結束樂團就是閃亮本身！" };
  }
  const expRatio = next.exp > current.exp
    ? (state.battleExp - current.exp) / (next.exp - current.exp) : 1;
  const repRatio = next.rep > current.rep
    ? (state.reputation - current.rep) / (next.rep - current.rep) : 1;
  const ratio = Math.max(0, Math.min(1, Math.min(expRatio, repRatio)));
  const hint = ratio >= 0.85
    ? `距離 ${next.label} 只差臨門一腳了，下一場對戰就是關鍵！`
    : ratio >= 0.6
      ? `距離升級到 ${next.label} 還差一點，繼續對戰累積聲望吧！`
      : ratio >= 0.35
        ? `穩步累積中，往 ${next.label} 的腳步越來越近了。`
        : `贏下對戰累積經驗與聲望，朝 ${next.label} 邁進吧！`;
  return { label: current.label, index, nextLabel: next.label, reputation: state.reputation,
    exp: state.battleExp, nextExp: next.exp, nextRep: next.rep, hint };
}

async function toRoom(
  ctx: Ctx,
  state: State,
  extra?: Extras,
): Promise<Room> {
  const db = ctx.db<typeof schema>();
  const logRows = await db
    .select()
    .from(schema.interactionLog)
    .orderBy(desc(schema.interactionLog.id))
    .limit(12);
  const match = matchInfo(state, await recentBattleResults(ctx));
  const def = state.pendingEvent ? findEvent(state.pendingEvent) : undefined;
  const ids = collectedIds(state);
  const cats = (Object.keys(CATEGORY_LABEL) as Category[]).map((c) => ({
    id: c, label: CATEGORY_LABEL[c],
    total: ALL_EVENTS.filter((e) => categoryOf(e) === c).length,
    collected: ALL_EVENTS.filter((e) => categoryOf(e) === c && ids.includes(e.id)).length,
  }));
  const prog = parseObj(state.tasksProgress);
  const claimed = parseList(state.tasksClaimed);
  const fest = festivalAvailable(state);
  return {
    energy: state.energy,
    mood: state.mood,
    hunger: state.hunger,
    dialogue: state.dialogue,
    speaker: state.speaker,
    voiceKey: state.voiceKey ?? null,
    visitor: state.visitor,
    userName:
      state.userName && state.userName !== "主人"
        ? state.userName
        : getMeta().playerName?.trim() || state.userName || "主人",
    renameCost: RENAME_COST,
    counts: {
      feed: state.feedCount,
      guitar: state.guitarCount,
      rest: state.restCount,
      chat: state.chatCount,
      walk: state.walkCount,
      visit: state.visitCount,
      event: state.eventCount,
      battle: state.battleCount,
      battleWins: state.battleWins,
      tarot: state.tarotCount,
      cardDraws: state.cardDrawCount,
    },
    cooldowns: {
      feed: cooldownUntil(state, "feed"),
      guitar: cooldownUntil(state, "guitar"),
      rest: cooldownUntil(state, "rest"),
      chat: cooldownUntil(state, "chat"),
      walk: cooldownUntil(state, "walk"),
      visit: cooldownUntil(state, "visit"),
      battle: (() => {
        const info = battleChargeInfo(state);
        return info.available > 0 ? null : info.nextAt.toISOString();
      })(),
    },
    battleCharges: (() => {
      const info = battleChargeInfo(state);
      const range = opponentRankRange(rankIndexOf(state.battleExp, state.reputation, state.rankFloor));
      return {
        available: info.available,
        nextAt: info.nextAt.toISOString(),
        intervalMinutes: BATTLE_CHARGE_MS / 60_000,
        opponentMin: RANKS[range.min]!.label,
        opponentMax: RANKS[range.max]!.label,
        baselineWinRate: match.baselineWinRate,
        winRate: match.winRate,
        recentWinRate: match.recentWinRate,
        recentBattles: match.recentBattles,
        matchLabel: match.label,
        matchNote: match.note,
        winStreak: state.battleStreak,
        nextWinBonusPct: state.battleStreak * 10,
        nextWinCoins: Math.round(10 * (1 + state.battleStreak * 0.1)),
      };
    })(),
    stats: { band: state.bandStat, vocal: state.vocalStat, guitar: state.guitarStat, cap: STAT_CAP },
    rank: rankInfo(state),
    growth: extra?.growth ?? NO_GROWTH,
    statDecay: extra?.statDecay ?? null,
    affectionDecay: extra?.affectionDecay ?? null,
    shop: (() => {
      const slot = shopSlot();
      return {
        items: shopShelf(slot.key, slot.day, state),
        priceDay: slot.day,
        nextRefreshAt: slot.nextRefreshAt.toISOString(),
        decos: decoCatalog(state, slot.key),
      };
    })(),
    shopResult: extra?.shopResult ?? null,
    tarot: tarotForRoom(state),
    tarotFresh: extra?.tarotFresh ?? false,
    battleResult: extra?.battleResult ?? null,
    event: def
      ? {
          id: def.id,
          title: def.title,
          image: def.image,
          special: def.id === CONCERT_EVENT.id,
          speaker: def.dialogue.speaker,
          dialogue: def.dialogue.zh,
          category: def.id.startsWith("festival:") ? "fest" : def.id.startsWith("forced:") ? "story" : categoryOf(def),
          voiceKey: def.dialogue.key,
          choices: def.choices.map((c) => ({ label: c.label })),
        }
      : null,
    coins: state.coins,
    coinsToday: state.coinsDay === taipeiDay() ? state.coinsToday : 0,
    gachaCost: GACHA_COST,
    diamonds: state.diamonds,
    cards: (() => {
      const owned = parseOwnedCards(state.ownedCards);
      return {
        drawCost: CARD_DRAW_COST,
        drawTenCost: CARD_DRAW_TEN_COST,
        fragments: state.cardFragments,
        pityThreshold: CARD_PITY_FRAGMENTS,
        pityReady: state.cardFragments >= CARD_PITY_FRAGMENTS,
        drawCount: state.cardDrawCount,
        collectedCount: Object.keys(owned).length,
        total: CARDS.length,
        owned,
        characters: CARD_CHARACTERS.map((c) => ({ ...c, works: c.works ?? [c.work] })),
        rarities: CARD_RARITIES.map((r) => ({
          id: r.id, rate: r.rate, fragments: r.fragments,
        })),
        catalog: CARDS.map((c) => ({
          id: c.id, characterId: c.characterId, character: c.character,
          work: c.work, works: c.works,
          rarity: c.rarity, name: c.name, flavor: c.flavor,
        })),
      };
    })(),
    cardResult: extra?.cardResult ?? null,
    cardResults: extra?.cardResults ?? [],
    affection: { kita: affectionProgress(state.affKita), bocchi: affectionProgress(state.affBocchi), nijika: affectionProgress(state.affNijika), ryo: affectionProgress(state.affRyo) },
    outfit: state.outfit,
    roomDeco: equippedDecoId(state),
    outfits: OUTFITS.map((o) => ({ id: o.id, name: o.name, desc: o.desc, unlock: o.unlock, category: o.category, unlocked: outfitUnlocked(state, o.id), price: o.price ?? null, claimable: outfitClaimable(state, o.id) })),
    collection: {
      total: ALL_EVENTS.length, collectedCount: ids.length, categories: cats,
      items: ALL_EVENTS.filter((e) => ids.includes(e.id)).map((e) => ({ id: e.id, title: e.title, image: e.image, category: categoryOf(e) })),
    },
    achievements: ACHIEVEMENTS.map((a) => ({ ...a, unlocked: parseList(state.achievements).includes(a.id) })),
    tasks: visibleTasks(taipeiDay(), claimed).map((t) => ({ id: t.id, label: t.label, target: t.target, progress: Math.min(t.target, taskProgress(prog, t)), reward: t.reward, claimed: false })),
    tasksTotal: todaysTasks(taipeiDay()).length,
    tasksDone: todaysTasks(taipeiDay()).filter((t) => claimed.includes(t.id)).length,
    signinStreak: state.signinStreak,
    postcards: parsePostcards(state.postcards),
    fans: state.fans,
    festival: fest ? { id: fest.id, name: fest.name, deco: fest.deco } : null,
    recipes: RECIPES.map((r) => ({ id: r.id, name: r.name, ingredients: r.ingredients })),
    newAchievements: extra?.newAchievements ?? [],
    coinGain: extra?.coinGain ?? 0,
    signinReward: extra?.signinReward ?? 0,
    signinDiamonds: extra?.signinDiamonds ?? 0,
    dream: extra?.dream ?? null,
    groupChat: extra?.groupChat ?? null,
    walkResult: extra?.walkResult ?? null,
    visitResult: extra?.visitResult ?? null,
    casino: casinoForRoom(state),
    slotResult: extra?.slotResult ?? null,
    scratchResult: extra?.scratchResult ?? null,
    poker: pokerForRoom(parsePokerState(state.pokerState)),
    blackjackResult: extra?.blackjackResult ?? null,
    redpointEvents: extra?.redpointEvents ?? [],
    redpointResult: extra?.redpointResult ?? null,
    giftBox: (() => {
      // Show each claimed gift under its current title, so renaming
      // a code in giftCodes.ts (e.g. 第一組序號禮包 → 演唱會收入DAY1)
      // also updates history entries claimed under the old name.
      const history = parseGiftRedemptions(state.giftRedemptions).map((h) => {
        const def = findGiftCode(h.code);
        return def ? { ...h, title: def.title } : h;
      });
      return { redeemedCount: history.length, history };
    })(),
    giftResult: extra?.giftResult ?? null,
    rhythm: rhythmForRoom(state.rhythmRecords),
    rhythmResult: extra?.rhythmResult ?? null,
    mahjong: mahjongForRoom(),
    mahjongStart: extra?.mahjongStart ?? null,
    mahjongResult: extra?.mahjongResult ?? null,
    horse: horseForRoom(parseHorseState(state.horseState)),
    horseResult: extra?.horseResult ?? null,
    horseTrainResult: extra?.horseTrainResult ?? null,
    match3: match3ForRoom(parseMatch3State(state.match3State), new Date()),
    match3Start: extra?.match3Start ?? null,
    match3Result: extra?.match3Result ?? null,
    budokai: budokaiForRoom(parseBudokaiState(state.budokaiState)),
    budokaiTrainResult: extra?.budokaiTrainResult ?? null,
    budokaiBattleResult: extra?.budokaiBattleResult ?? null,
    log: logRows.map((r) => ({
      kind: r.kind,
      line: r.line,
      created_at: r.createdAt.toISOString(),
    })),
  };
}

export const Actions = {
  getRoom: defineAction({
    description:
      "讀取喜多郁代房間的目前狀態（精神/心情/肚子數字、樂團/唱功/吉他能力值上限9,999（成長與商店道具增幅隨目前數值比例放大、每日削弱維持1%~5%）、樂團等級E-到SSS+與聲望、粉絲數（2026-12-18升階曲線重做：同階對手勝率55%、每天打滿72次的期望值約1個月到S-、3個月SS-、1年SSS-、2年SSS、5年SSS+；勝利經驗/聲望依對手等級放大、落敗扣同階勝利獎勵平均的60~100%經驗與聲望，既有等級保留不降，升級只看經驗與聲望、粉絲數不列入門檻；粉絲只靠對戰勝利依對手等級等比例增加、輸了不減少，紫色列以萬為單位顯示）、四人好感度（每天首次進房各隨機衰減1~3級、不低於LV1、已解鎖換裝保留並顯示結算提示）、對話、今日串門團員、使用者名字（右上角徽章，點名字花100鑽石改名）、每日任務（每天隨機10個排成佇列、一次顯示3個，領取後補下一個）、互動冷卻與對戰可用次數（每20分鐘累積1次、可累積含離線、冷卻不顯示）、進行中的隨機事件與互動紀錄），並套用隨時間的緩慢狀態變化（精神降到10以下後其持續消耗改由心情與肚子各分攤一半；精神/心情/肚子任兩項低於10或任一項歸零時觸發強制事件「喜多的大爆發：怒吃大喝之夜」，扣100金幣、不足扣至0，數值回復至安全值）；進房間時有機率觸發隨機事件（節日期間優先節日限定；節日限定事件同一個節日只出現一次、看完橫幅就消失，隔年同一節日才再來），兩次自動觸發至少間隔8分鐘；練團室打歌／日麻館打牌期間 client 傳 suppressAutoEvent=true，該期間不自動觸發隨機／節日事件、事件卡也等離開遊戲才顯示，離開後恢復正常機率。",
    request: z.object({ suppressAutoEvent: z.boolean().optional() }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      if (!state.voiceKey) {
        // Older rows may have no line key yet: greet afresh.
        const visitor = (state.visitor as Friend | null) ?? "伊地知虹夏";
        state = say(state, GREETING_LINES[visitor] ?? GREETING_LINES["伊地知虹夏"]!);
      }
      let signinReward = 0;
      let signinDiamonds = 0;
      let statDecay: StatDecay | null = null;
      let affectionDecay: AffectionDecay | null = null;
      [state, signinReward, statDecay, affectionDecay, signinDiamonds] = ensureDaily(state);
      // Fold offline-accrued battle charges into the saved balance.
      state = settleBattleCharges(state);
      // 賽馬場 (2026-12-20): keep the adoption trio / race cards
      // stocked. They persist in horse_state until used, so a
      // refresh can never reroll a foal or a weak field.
      {
        const ensured = ensureHorseCards(parseHorseState(state.horseState));
        if (ensured.changed) {
          state = { ...state, horseState: JSON.stringify(ensured.state) };
        }
      }
      // 異界・武鬥大會 (2026-12-21): 契約候選 10 人同樣持久化，
      // 重新整理不會重抽（刷新要付 5 鑽石走 budokaiRefresh）。
      // 裝備屋/技能屋貨架各 20 件同理持久化（刷新走
      // budokaiRefreshShop，第一批/換系別免費）。
      {
        const bs = parseBudokaiState(state.budokaiState);
        const ensured = ensureShops(ensureCandidates(bs));
        if (ensured !== bs) {
          state = { ...state, budokaiState: JSON.stringify(ensured) };
        }
      }
      // 打歌／打牌期間不自動觸發 (2026-12-16): while 練團室 or
      // 日麻館 is open the client passes suppressAutoEvent, so a
      // refetch landing mid-game (settlement invalidate, etc.)
      // never rolls a random/festival event. The forced binge
      // event in save() still settles if stats hit critical, but
      // its card likewise waits until the game closes.
      // 一次限定：今年這個節日已經看完、卻還掛著一張重複的節日
      // 事件卡（更新前一直點留下的）直接清掉，不讓它再被看一次。
      {
        const festToday = festivalOn(monthDay());
        if (festToday && state.pendingEvent === `festival:${festToday.id}`
          && state.festivalEventDone === festivalDoneKey(festToday.id)) {
          state = { ...state, pendingEvent: null };
        }
      }
      if (!args.suppressAutoEvent) {
        const fest = festivalAvailable(state);
        const festKey = fest ? `festival:${fest.id}:${taipeiDay()}` : null;
        if (fest && festKey && !state.pendingEvent && !parseList(state.recentEvents).includes(festKey) && Math.random() < 0.6) {
          state = { ...state, pendingEvent: `festival:${fest.id}`, lastEventAt: new Date(),
            recentEvents: JSON.stringify([...parseList(state.recentEvents), festKey].slice(-60)) };
        } else {
          state = maybeStartEvent(state, 0.4);
        }
      }
      [state] = checkAchievements(state);
      state = await save(ctx, state);
      if (statDecay) {
        await addLog(ctx, "decay",
          `今日能力削弱：樂團 -${statDecay.band}（-${statDecay.bandPct}%）、唱功 -${statDecay.vocal}（-${statDecay.vocalPct}%）、吉他 -${statDecay.guitar}（-${statDecay.guitarPct}%）`);
      }
      if (affectionDecay) {
        await addLog(ctx, "affection_decay",
          `今日好感度衰減：喜多 LV${affectionDecay.kita.from}→LV${affectionDecay.kita.to}（-${affectionDecay.kita.drop}）、小孤獨 LV${affectionDecay.bocchi.from}→LV${affectionDecay.bocchi.to}（-${affectionDecay.bocchi.drop}）、虹夏 LV${affectionDecay.nijika.from}→LV${affectionDecay.nijika.to}（-${affectionDecay.nijika.drop}）、涼 LV${affectionDecay.ryo.from}→LV${affectionDecay.ryo.to}（-${affectionDecay.ryo.drop}）；已解鎖換裝保留`);
      }
      return toRoom(ctx, state, { signinReward, signinDiamonds, statDecay, affectionDecay });
    },
  }),

  interact: defineAction({
    description:
      "與喜多郁代互動：feed 餵食（冷卻1小時）、guitar 陪練（冷卻1小時，吉他數值隨機增加、增幅隨目前數值比例放大，上限9,999）、rest 休息隨機回復精神50~90（冷卻1小時，報告顯示實際回復數字）、chat 聊天（冷卻1小時）、walk 散步到臺中隨機景點（冷卻1小時，大甲/大安/外埔/清水/沙鹿/梧棲/龍井/大肚共111個散步事件，團員隨機同行，事件卡有地點敘述、感想與2個選擇，完成後收進圖鑑散步分類並留下回憶）、visit 邀請團員串門子（冷卻1小時，friend 指定後藤一里/伊地知虹夏/山田涼）。會改變狀態、換一句對話並保存。",
    request: z.object({
      kind: z.enum(["feed", "guitar", "rest", "chat", "walk", "visit"]),
      friend: z.enum(FRIENDS).optional(),
      recipeId: z.string().optional(),
    }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      const now = new Date();
      let logLine = "";
      let walkResult: Room["walkResult"] = null;
      let visitResult: Room["visitResult"] = null;
      let dream: Room["dream"] = null;
      let growth: Growth = NO_GROWTH;
      [state] = ensureDaily(state);

      switch (args.kind) {
        case "feed": {
          assertCooldownReady(state, "feed");
          const recipe = args.recipeId ? RECIPES.find((r) => r.id === args.recipeId) : undefined;
          if (recipe) {
            const [de, dm, dh] = recipe.effects;
            state = say(
              { ...state, energy: clamp(state.energy + de, 0), mood: clamp(state.mood + dm, 0),
                hunger: clamp(state.hunger + dh, 0), feedCount: state.feedCount + 1,
                cookCount: state.cookCount + 1, feedAt: now },
              { key: `cook_${recipe.id}`, speaker: "喜多郁代", zh: recipe.line, ja: "" },
            );
            logLine = `做了${recipe.name}`;
          } else {
            const food = pick(FOODS);
            state = say(
              { ...state, hunger: clamp(state.hunger + 26, 0), mood: clamp(state.mood + 6, 0),
                energy: clamp(state.energy + 4, 0), feedCount: state.feedCount + 1, feedAt: now },
              food.line,
            );
            logLine = `餵了${food.name}`;
          }
          break;
        }
        case "guitar": {
          assertCooldownReady(state, "guitar");
          const tired = state.energy < 22;
          const gain = growthGain(state.guitarStat, 1, 5);
          growth = { ...NO_GROWTH, guitar: gain };
          state = say(
            {
              ...state,
              energy: clamp(state.energy - (tired ? 4 : 10), 0),
              mood: clamp(state.mood + (tired ? 5 : 12), 0),
              hunger: clamp(state.hunger - 6, 0),
              guitarCount: state.guitarCount + 1,
              guitarStat: state.guitarStat + gain,
              guitarAt: now,
            },
            tired ? GUITAR_TIRED : pick(GUITAR_LINES),
          );
          state = { ...state, dialogue: state.dialogue + growthNote(growth) };
          logLine = gain > 0 ? `陪練（吉他 +${gain}）` : "陪練";
          break;
        }
        case "rest": {
          assertCooldownReady(state, "rest");
          // Rest restores a random 50~90 energy (2026-12-13, was a
          // flat 50); the report shows the actual amount recovered
          // after the 100 cap.
          const restGain = 50 + Math.floor(Math.random() * 41);
          const energyBefore = state.energy;
          state = say(
            {
              ...state,
              energy: clamp(state.energy + restGain, 0),
              mood: clamp(state.mood + 4, 0),
              hunger: clamp(state.hunger - 4, 0),
              restCount: state.restCount + 1,
              restAt: now,
            },
            pick(REST_LINES),
          );
          const energyRecovered = state.energy - energyBefore;
          state = { ...state, dialogue: state.dialogue + `\n♪ 精神 +${energyRecovered}` };
          logLine = `讓她休息（精神 +${energyRecovered}）`;
          if (Math.random() < 0.35) {
            const d = pick(DREAMS);
            dream = { title: d.title, text: d.text, image: d.image };
            state = { ...state, dreamCount: state.dreamCount + 1, mood: clamp(state.mood + 6, 0) };
            logLine = `休息並做了夢：${d.title}（精神 +${energyRecovered}）`;
          }
          break;
        }
        case "chat": {
          assertCooldownReady(state, "chat");
          state = say(
            {
              ...state,
              mood: clamp(state.mood + 8, 0),
              energy: clamp(state.energy - 2, 0),
              chatCount: state.chatCount + 1,
              chatAt: now,
            },
            affectionLevel(state.affKita) >= 30 && Math.random() < 0.4
              ? (() => {
                  const i = Math.floor(Math.random() * AFFECTION_CHAT_LINES.length);
                  return { key: `chat_aff_${i + 1}`, speaker: "喜多郁代" as const, zh: AFFECTION_CHAT_LINES[i]!, ja: "" };
                })()
              : pick(CHAT_LINES),
          );
          logLine = "聊聊天";
          break;
        }
        case "walk": {
          assertCooldownReady(state, "walk");
          // The walk stays on Taichung's coast (2026-12-12): draw one
          // of the 111 coastal walk events as the pending event, so
          // the usual event card shows its scenery illustration,
          // impressions and two choices, and chooseEvent collects it
          // into the album's 散步 category with a postcard. The
          // old all-Taiwan walk spots now live in the gacha pool.
          if (state.pendingEvent) {
            throw new Error("有進行中的事件喔，先完成它再去散步吧！");
          }
          const recent = parseList(state.recentEvents);
          const pool = COAST_EVENT_DEFS.filter(
            (e) => e.id !== state.lastWalkPlace && !recent.includes(e.id),
          );
          const def = pick(pool.length > 0 ? pool : COAST_EVENT_DEFS);
          state = say(
            {
              ...state,
              energy: clamp(state.energy - 4, 0),
              mood: clamp(state.mood + 6, 0),
              hunger: clamp(state.hunger - 4, 0),
              walkCount: state.walkCount + 1,
              walkAt: now,
              lastWalkPlace: def.id,
              pendingEvent: def.id,
              lastEventAt: now,
              recentEvents: JSON.stringify([...recent, def.id].slice(-60)),
            },
            def.dialogue,
          );
          logLine = `散步：${def.title}`;
          break;
        }
        case "visit": {
          assertCooldownReady(state, "visit");
          const friend: Friend =
            args.friend && FRIENDS.includes(args.friend)
              ? args.friend
              : "伊地知虹夏";
          const recent = parseList(state.recentVisitLines);
          const all = VISIT_LINES[friend] ?? [];
          const pool = all.filter((v) => !recent.includes(v.line.key));
          const chosen = pick(pool.length > 0 ? pool : all);
          state = say(
            {
              ...state,
              mood: clamp(state.mood + 14, 0),
              energy: clamp(state.energy - 4, 0),
              visitor: friend,
              visitCount: state.visitCount + 1,
              visitAt: now,
              recentVisitLines: JSON.stringify(
                [...recent, chosen.line.key].slice(-12),
              ),
            },
            chosen.reply,
          );
          visitResult = {
            friend,
            line: chosen.line.zh,
            reply: chosen.reply.zh,
            replyVoiceKey: chosen.reply.key,
          };
          logLine = `${friend}來串門子`;
          break;
        }
      }

      // Interactions can spark a random event (walk/visit already show
      // their own card, so they don't stack another one on top).
      if (args.kind !== "walk" && args.kind !== "visit") {
        state = maybeStartEvent(state, 0.25);
      }
      const coinAmt = args.kind === "chat" || args.kind === "rest" ? 1 : 2;
      let coinGain = 0;
      [state, coinGain] = earnCoins(state, coinAmt);
      state = bumpTask(state, args.kind);
      if (args.kind === "visit" && args.friend) state = addAffection(state, args.friend, 3);
      if (args.kind === "guitar") state = addAffection(state, "後藤一里", 1);
      state = addAffection(state, "喜多郁代", args.kind === "chat" ? 2 : 1);
      let newAchievements: string[] = [];
      [state, newAchievements] = checkAchievements(state);
      state = await save(ctx, state);
      await addLog(ctx, args.kind, logLine);
      ctx.invalidateQueries();
      return toRoom(ctx, state, { walkResult, visitResult, dream, coinGain, newAchievements, growth });
    },
  }),

  triggerEvent: defineAction({
    description:
      "轉蛋：花費10金幣立刻觸發一個隨機事件（轉蛋池共1879個：劇情日常252、台灣旅遊264含原散步10個景點的散步回憶、日本旅遊253、溫泉71、演唱會81、對戰勝利/敗北100、世界旅遊155（38處世界景點各4篇）、巡迴演唱會152（38座巡迴城市各4場）、各國節日56（原18個節日各3篇：台灣端午龍舟烤肉、中秋、春節、元宵、媽祖遶境、日本櫻花祭夏日祭典雪祭、泰國潑水節、印度排燈節、巴西嘉年華、西班牙番茄節、墨西哥亡靈節、德國啤酒節等，另加泰國水燈節、韓國保寧泥漿節）、特殊活動54（18種活動各3篇：泰國電音節、大港開唱、富士搖滾、K-POP音樂祭、熱氣球嘉年華、海上花火、冰雪節、燈光節、沙雕、風箏、馬拉松應援、衝浪、滑雪、觀星、侯麗節、巴黎時裝週、阿波舞等）、登山健行48（12座世界名山各4篇：富士山、玉山、馬特洪峰、聖母峰基地營、吉力馬札羅、馬丘比丘、優勝美地半圓頂、黃山、庫克山、教會山、漢拏山、白朗峰）、海邊游泳40（10處海灘各4篇：沖繩、墾丁、普吉島、峇里島、邦代、威基基、馬爾地夫、聖托里尼、里約科帕卡巴納、釜山海雲台，泳裝圖為運動型防曬衣與泳褲）、百貨購物32（8處百貨商圈各4篇：台北101、銀座、明洞、海港城、烏節路、巴黎老佛爺、倫敦哈洛德、紐約第五大道）、夜店駐唱32（8間音樂夜店各4篇：下北澤、心齋橋、弘大、信義區、蘭桂坊、考山路、倫敦Soho、布魯克林，只喝檸檬汽水與汽水）、聯合演出48（12場與原創知名樂團的聯合演出各4篇，夜店駐唱與聯合演出完成也會提升樂團／唱功與聲望）、台灣百岳108（27座台灣百岳各4篇：玉山主峰、雪山主峰、秀姑巒山、南湖大山、玉山東峰、奇萊北峰、合歡主峰、合歡東峰、合歡北峰、石門山、三叉山嘉明湖、向陽山、北大武山、關山、塔關山、庫哈諾辛山、畢祿山、羊頭山、屏風山、白姑大山、品田山、桃山、志佳陽大山、大霸尖山、小霸尖山、奇萊南峰、郡大山，出發／攻頂／補給美食／日出雲海，過場圖為寫實山林背景配登山裝備角色）、手作工坊23（滴膠吊飾、香氛蠟燭、羊毛氈、皮革敲字、簇絨地毯、調香、玻璃吹製、繞線戒指、拼布提袋等）、寵物照顧23（柴犬散步、柯基洗澡、長毛貓梳毛、倉鼠跑道、玄鳳鸚鵡、六角恐龍、蜜袋鼯、山羊幼崽餵奶、水豚、狐獴、迷你馬等）、傳統工藝23（藍染、漆器描金、竹編、剪紙、篆刻、糖畫、皮影操偶、景泰藍掐絲、手工造紙、錫器敲紋、漆線雕、陀螺彩繪等）、科學實驗23（顯微鏡細胞、小蘇打火山、明礬結晶、紫甘藍酸鹼變色、水火箭、太陽能小車、草莓DNA萃取、乾冰泡泡、磁懸浮列車、稜鏡分光等）、園藝與花草11（玫瑰嫁接、繡球調色、多肉葉插、盆景整枝、蘭花換盆、育苗播種、堆肥翻堆、藤蔓棚架、花壇邊界石、昆蟲旅館、壓花書籤）、桌遊與益智10（圍棋、拉密、千片拼圖、數獨、魔術方塊、資源拓荒桌遊、合作解謎卡牌、疊疊樂、記憶翻牌、字母拼字）、天文與宇宙10（天文館穹幕、流星雨野餐、月相記錄、日晷測影、星座盤、火星探測車模型、太空站對接模擬、隕石標本、日食觀測、行星儀）、農場與田園10（插秧、擠牛奶、撿雞蛋、蜂箱採蜜、芒果套袋、曬穀翻穀、茶園採茶、水圳清淤、碾米、稻草人製作），出遊組合含四人、兩兩與單人，避免短期重複；低機率出現結束樂團四人演唱會特別事件；111個散步事件只由散步功能抽取、不在轉蛋池；圖鑑總計1990個，手作工坊／寵物照顧／傳統工藝／科學實驗／園藝與花草／桌遊與益智／天文與宇宙／農場與田園完成後也會留下回憶）。已有進行中事件時直接回傳該事件。",
    request: z.object({}),
    response: roomResponse,
    async handler(ctx): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      let newAchievements: string[] = [];
      if (!state.pendingEvent) {
        if (state.coins < GACHA_COST) {
          throw new Error(`金幣不足！轉蛋一次需要 ${GACHA_COST} 金幣，你現在有 ${state.coins} 金幣。先餵食、聊天、散步或完成每日任務賺金幣吧！`);
        }
        state = { ...state, coins: state.coins - GACHA_COST, gachaCount: state.gachaCount + 1 };
        state = startEvent(state);
        state = bumpTask(state, "gacha");
        [state, newAchievements] = checkAchievements(state);
      }
      state = await save(ctx, state);
      ctx.invalidateQueries();
      return toRoom(ctx, state, { newAchievements });
    },
  }),

  spinGacha: defineAction({
    description: "轉蛋：花費10金幣隨機抽一個事件（共1879個：劇情日常252、台灣旅遊264含原散步景點的散步回憶、日本旅遊253、溫泉71、演唱會81、對戰100、世界旅遊155、巡迴演唱會152、各國節日56、特殊活動54、登山健行48、海邊游泳40、百貨購物32、夜店駐唱32、聯合演出48、台灣百岳108（27座百岳各4篇）、手作工坊23、寵物照顧23、傳統工藝23、科學實驗23、園藝與花草11、桌遊與益智10、天文與宇宙10、農場與田園10，低機率四人演唱會特別事件；散步111個只由散步抽取，圖鑑總計1990個）；已有進行中事件時不收費直接回傳。金幣不足會提示賺幣方式。",
    request: z.object({}),
    response: roomResponse,
    async handler(ctx): Promise<Room> {
      return Actions.triggerEvent.handler(ctx, {});
    },
  }),

  chooseEvent: defineAction({
    description:
      "選擇進行中隨機事件的選項（choice 為 0 或 1），套用精神/心情/肚子變化、換上喜多的回應台詞並記錄事件次數；演唱會、巡迴、音樂祭活動、夜店駐唱與聯合演出事件完成時樂團與唱功隨機增加（四人演唱會特別事件增幅更大，巡迴、音樂祭、夜店駐唱與聯合演出另加聲望），對戰勝利事件增加聲望與能力、敗北事件檢討後增加吉他與樂團；各國節日、特殊活動、登山健行、海邊游泳、百貨購物、夜店駐唱、聯合演出、台灣百岳、手作工坊、寵物照顧、傳統工藝、科學實驗、園藝與花草、桌遊與益智、天文與宇宙與農場與田園完成後留下回憶。",
    request: z.object({ choice: z.union([z.literal(0), z.literal(1)]) }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      const def = state.pendingEvent ? findEvent(state.pendingEvent) : undefined;
      if (!def) throw new Error("現在沒有進行中的事件喔！");
      const choice = def.choices[args.choice]!;
      const [dEnergy, dMood, dHunger] = choice.effects;
      // Concert performances grow 樂團 and 唱功 (the four-person
      // concert special event grows them more). Battle win events add
      // reputation and a little growth; battle lose events turn the
      // review into guitar/band growth and a small reputation gain.
      let growth: Growth = NO_GROWTH;
      let repGain = 0;
      const cat = categoryOf(def);
      const musicActivity = cat === "activity"
        && MUSIC_ACTIVITY_SLUGS.has(def.id.slice(4, -2));
      if (CONCERT_EVENT_IDS.has(def.id) || cat === "concert" || cat === "tour" || cat === "club" || cat === "joint" || musicActivity) {
        if (cat === "tour" || musicActivity || cat === "club") repGain = 1 + Math.floor(Math.random() * 4);
        if (cat === "joint") repGain = 2 + Math.floor(Math.random() * 5);
        const special = def.id === CONCERT_EVENT.id;
        growth = {
          band: growthGain(state.bandStat, special ? 3 : 1, special ? 8 : 5),
          vocal: growthGain(state.vocalStat, special ? 3 : 1, special ? 8 : 5),
          guitar: 0,
        };
      } else if (def.id.startsWith("battlewin_")) {
        growth = {
          band: growthGain(state.bandStat, 1, 3),
          vocal: growthGain(state.vocalStat, 1, 3),
          guitar: 0,
        };
        repGain = 2 + Math.floor(Math.random() * 5);
      } else if (def.id.startsWith("battlelose_")) {
        growth = {
          band: growthGain(state.bandStat, 1, 2),
          vocal: 0,
          guitar: growthGain(state.guitarStat, 1, 3),
        };
        repGain = 1 + Math.floor(Math.random() * 2);
      }
      state = say(
        {
          ...state,
          energy: clamp(state.energy + dEnergy, 0),
          mood: clamp(state.mood + dMood, 0),
          hunger: clamp(state.hunger + dHunger, 0),
          bandStat: state.bandStat + growth.band,
          vocalStat: state.vocalStat + growth.vocal,
          guitarStat: state.guitarStat + growth.guitar,
          reputation: state.reputation + repGain,
          pendingEvent: null,
          // 節日限定事件看完就消失：記下今年這個節日已參加，
          // 橫幅與自動觸發都不再出現（隔年才再來）。
          ...(def.id.startsWith("festival:")
            ? { festivalEventDone: festivalDoneKey(def.id.slice("festival:".length)) }
            : {}),
          eventCount: state.eventCount + 1,
        },
        choice.reply,
      );
      [state] = ensureDaily(state);
      if (!def.id.startsWith("festival:") && !def.id.startsWith("forced:")) state = collectEvent(state, def);
      let coinGain = 0;
      [state, coinGain] = earnCoins(state, 2);
      state = bumpTask(state, "event");
      state = addAffection(state, def.dialogue.speaker, 2);
      let newAchievements: string[] = [];
      [state, newAchievements] = checkAchievements(state);
      state = await save(ctx, state);
      await addLog(ctx, "event", `事件：${def.title}`);
      ctx.invalidateQueries();
      return toRoom(ctx, state, { coinGain, newAchievements, growth });
    },
  }),

  claimTask: defineAction({
    description: "領取今日已完成的每日任務金幣獎勵（每天隨機10個任務排成佇列、一次顯示3個，完成並領取後下一個才補進來；每個完成隨機+10~99金幣，介面顯示的金額就是領到的金額，金幣每日獲得無上限）。",
    request: z.object({ taskId: z.string() }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      [state] = ensureDaily(state);
      const claimed = parseList(state.tasksClaimed);
      // 只能領目前顯示中的 3 個之一（還沒輪到的不能先領）。
      const task = visibleTasks(taipeiDay(), claimed).find((t) => t.id === args.taskId);
      if (!task) {
        if (claimed.includes(args.taskId)) throw new Error("這個任務的獎勵已經領過了！");
        throw new Error("這個任務還沒輪到喔，先完成畫面上的任務吧！");
      }
      const prog = taskProgress(parseObj(state.tasksProgress), task);
      if (prog < task.target) throw new Error(`任務還沒完成：${task.label}（${prog}/${task.target}）`);
      let coinGain = 0;
      [state, coinGain] = earnCoins(state, task.reward);
      state = { ...state, tasksClaimed: JSON.stringify([...claimed, task.id]) };
      state = await save(ctx, state);
      ctx.invalidateQueries();
      return toRoom(ctx, state, { coinGain });
    },
  }),

  renameUser: defineAction({
    description: "改名：花 100 鑽石更改房間右上角顯示的使用者名字（點名字徽章開啟；原本的地區天氣徽章已刪除）。名字 1~12 個字、不能和現在一樣；鑽石不足或名字不合規定時不扣鑽石。改名後留言板與台詞稱呼同步新名字。",
    request: z.object({
      name: z.string().trim().min(1, "先輸入新名字喔！").max(12, "名字最多 12 個字喔！"),
    }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      [state] = ensureDaily(state);
      const name = args.name.trim();
      if (!name) throw new Error("先輸入新名字喔！");
      if (name === (state.userName && state.userName !== "主人" ? state.userName : getMeta().playerName?.trim() || "主人")) throw new Error("這就是現在的名字喔，換一個吧！");
      if (state.diamonds < RENAME_COST) {
        throw new Error(`鑽石不夠啦（目前 ${state.diamonds} 顆），改名要 ${RENAME_COST} 顆鑽石。`);
      }
      state = say(
        { ...state, userName: name, diamonds: state.diamonds - RENAME_COST },
        { key: "rename_user", speaker: "喜多郁代", zh: `改名成功！從今天起叫你「${name}」喔，閃閃發亮的新名字！`, ja: "" },
      );
      state = await save(ctx, state);
      await addLog(ctx, "rename", `改名為「${name}」（-${RENAME_COST} 鑽石）`);
      ctx.invalidateQueries();
      return toRoom(ctx, state);
    },
  }),

  redeemGiftCode: defineAction({
    description:
      "禮物箱序號兌換（展開資訊旁「語音」開關右邊的「禮物箱」按鈕）：輸入指定的序號，領取該序號設定的特定貨幣或道具獎勵（可包含金幣、鑽石、保底碎片、對戰次數、樂團/唱功/吉他、對戰經驗、聲望、粉絲、精神/心情/肚子、四人好感點數、換裝解鎖、商店道具或收藏卡片，依序號設定而定）。序號定義在 server/src/giftCodes.ts、由管理員指定新增（第一組序號 20261212「演唱會收入DAY1」可獲得 100 金幣＋100 鑽石）；比對不分大小寫且忽略空格與連字號。每組序號只能領一次（序號另有註明可重複者除外），領過的會記錄在禮物箱歷史；序號不存在、已領過或不在有效期間內會提示原因、不會扣任何東西。",
    request: z.object({ code: z.string().trim().min(1, "先輸入序號喔！").max(64) }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      const def = findGiftCode(args.code);
      if (!def) throw new Error("這組序號不存在喔，再確認一下拼字好嗎？");
      const today = taipeiDay();
      if (def.validFrom && today < def.validFrom)
        throw new Error(`「${def.title}」還沒開放兌換，${def.validFrom} 之後再來喔！`);
      if (def.validUntil && today > def.validUntil)
        throw new Error(`「${def.title}」的兌換期間已經結束了（到 ${def.validUntil} 為止）。`);
      const history = parseGiftRedemptions(state.giftRedemptions);
      const normalized = normalizeGiftCode(def.code);
      if (!def.repeatable && history.some((h) => h.code === normalized))
        throw new Error(`「${def.title}」這組序號已經領過了喔！`);
      const applied = applyGiftReward(state, def);
      const message =
        def.message ??
        `哇，禮物箱裡有「${def.title}」！{name}準備的禮物，閃閃發亮，謝謝你！`;
      state = say(applied.state, {
        key: `gift_${normalized.toLowerCase()}`,
        speaker: "喜多郁代",
        zh: `${message}\n🎁 ${applied.rewardText}`,
        ja: "",
      });
      state = {
        ...state,
        giftRedemptions: JSON.stringify([
          {
            code: normalized,
            title: def.title,
            rewardText: applied.rewardText,
            at: new Date().toISOString(),
          },
          ...history,
        ]),
      };
      let newAchievements: string[] = [];
      [state, newAchievements] = checkAchievements(state);
      state = await save(ctx, state);
      await addLog(ctx, "gift", `禮物箱兌換「${def.title}」：${applied.rewardText}`);
      ctx.invalidateQueries();
      return toRoom(ctx, state, {
        coinGain: applied.coinGain,
        growth: applied.growth,
        newAchievements,
        giftResult: {
          code: def.code,
          title: def.title,
          rewardText: applied.rewardText,
          message,
        },
      });
    },
  }),

  setOutfit: defineAction({
    description: "幫喜多換裝（共165套），只能換已解鎖的服裝（好感度／金幣購買／成就／圖鑑收集／節日領取解鎖，未解鎖會被拒絕），換裝後房間主畫面跟著換。",
    request: z.object({ outfitId: z.string() }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      const outfit = OUTFITS.find((o) => o.id === args.outfitId);
      if (!outfit) throw new Error("找不到這套服裝喔！");
      if (!outfitUnlocked(state, outfit.id)) throw new Error(`「${outfit.name}」還沒解鎖：${outfit.unlock}`);
      state = say({ ...state, outfit: outfit.id },
        { key: `outfit_${outfit.id}`, speaker: "喜多郁代", zh: `換上「${outfit.name}」了！{name}，怎麼樣，有沒有閃閃發亮？`, ja: "" });
      state = await save(ctx, state);
      ctx.invalidateQueries();
      return toRoom(ctx, state);
    },
  }),

  buyOutfit: defineAction({
    description: "用金幣購買一套服裝（共51套可用金幣購買，價格180～600金幣，2026-12-13 全面調為原價3倍；已買下的不受影響、永久擁有），買下後自動換上。",
    request: z.object({ outfitId: z.string() }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      const outfit = OUTFITS.find((o) => o.id === args.outfitId);
      if (!outfit || outfit.price == null) throw new Error("這套服裝不能用金幣購買喔！");
      if (ownedOutfitIds(state).includes(outfit.id)) throw new Error(`「${outfit.name}」已經買過了！`);
      if (state.coins < outfit.price)
        throw new Error(`金幣不夠喔！「${outfit.name}」要 ${outfit.price} 金幣，你現在有 ${state.coins} 枚。和喜多互動、做每日任務就能賺金幣，每天想賺多少都可以。`);
      state = say({
        ...state,
        coins: state.coins - outfit.price,
        ownedOutfits: JSON.stringify([...ownedOutfitIds(state), outfit.id]),
        outfit: outfit.id,
      }, { key: `outfit_buy_${outfit.id}`, speaker: "喜多郁代", zh: `哇，{name}買了「${outfit.name}」給我！馬上換上——怎麼樣，有沒有閃閃發亮？`, ja: "" });
      state = await save(ctx, state);
      ctx.invalidateQueries();
      return toRoom(ctx, state);
    },
  }),

  claimOutfit: defineAction({
    description: "領取節日限定服裝（萬聖節南瓜裝10/25~10/31、生日派對裝4/18~4/21喜多生日週），期間內免費領取、永久擁有並自動換上。",
    request: z.object({ outfitId: z.string() }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      const outfit = OUTFITS.find((o) => o.id === args.outfitId);
      if (!outfit || !outfit.festivalFrom) throw new Error("這套服裝不是節日限定喔！");
      if (ownedOutfitIds(state).includes(outfit.id)) throw new Error(`「${outfit.name}」已經領過了！`);
      if (!outfitClaimable(state, outfit.id))
        throw new Error(`「${outfit.name}」${outfit.unlock}，期間到了再來領喔！`);
      state = say({
        ...state,
        ownedOutfits: JSON.stringify([...ownedOutfitIds(state), outfit.id]),
        outfit: outfit.id,
      }, { key: `outfit_claim_${outfit.id}`, speaker: "喜多郁代", zh: `節日限定「${outfit.name}」到手！{name}，我們一起慶祝吧，閃閃發亮！`, ja: "" });
      state = await save(ctx, state);
      ctx.invalidateQueries();
      return toRoom(ctx, state);
    },
  }),

  groupChat: defineAction({
    description: "結束樂團團員群組聊天（共200種話題，依現實世界觀與少女樂團活動設計：Live演出、練團製作、SNS宣傳周邊、學校生活、打工金錢、季節節日、出遊美食、團員夢想、健康美容；話題以跳躍順序輪替，200種全部出現前不重複）：不帶 choice 取得目前話題與團員訊息；帶 choice 回覆選項，隨機增加該選項對應團員好感度1~5點（結果顯示實際數字）並賺1金幣。",
    request: z.object({ choice: z.number().int().min(0).max(5).optional() }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      [state] = ensureDaily(state);
      // Stride 73 is coprime with 200, so topics jump between
      // categories and all 200 appear before any repeat.
      const script = GROUP_CHATS[(state.groupCount * 73) % GROUP_CHATS.length]!;
      let chosen: Room["groupChat"] extends { chosen: infer C } | null ? C : never = null;
      let coinGain = 0; let newAchievements: string[] = [];
      if (args.choice != null) {
        const reply = script.replies[args.choice];
        if (!reply) throw new Error("這個回覆選項不存在喔！");
        // Random affection for the member the chosen reply speaks
        // to: 1~5 points (2026-12-16). addAffection halves raw
        // amounts, so pass gain*2 to land exactly on gain points.
        const gain = 1 + Math.floor(Math.random() * 5);
        chosen = { label: reply.label, who: reply.who, response: reply.response, affection: gain };
        state = addAffection(state, reply.who, gain * 2);
        state = { ...state, groupCount: state.groupCount + 1, mood: clamp(state.mood + 4, 0) };
        [state, coinGain] = earnCoins(state, 1);
        state = bumpTask(state, "group");
        [state, newAchievements] = checkAchievements(state);
        state = await save(ctx, state);
        ctx.invalidateQueries();
      }
      return toRoom(ctx, state, { coinGain, newAchievements, groupChat: {
        topic: script.topic, messages: script.messages,
        replies: script.replies.map((r) => ({ label: r.label })), chosen } });
    },
  }),


  festivalEvent: defineAction({
    description: "觸發今天的節日限定事件（新年／情人節／喜多生日／夏日祭典／萬聖節／聖誕節），免費；同一個節日只能參加一次，看完（選完選項）橫幅就消失，隔年同一節日才再來。",
    request: z.object({}),
    response: roomResponse,
    async handler(ctx): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      const fest = festivalOn(monthDay());
      if (!fest) throw new Error("今天沒有節日限定事件喔，敬請期待下一個節日！");
      if (state.festivalEventDone === festivalDoneKey(fest.id)) {
        throw new Error(`今年的${fest.name}限定事件已經參加過了喔，明年再一起過吧！`);
      }
      if (!state.pendingEvent) state = { ...state, pendingEvent: `festival:${fest.id}`, lastEventAt: new Date() };
      state = await save(ctx, state);
      ctx.invalidateQueries();
      return toRoom(ctx, state);
    },
  }),

  battle: defineAction({
    description:
      "樂團對戰（每20分鐘累積1次、可累積含離線，介面只顯示可用次數、不顯示冷卻；2026-12-14起按下對戰一次消耗全部累積次數、不再一次只扣1次，只進行一場演出判定勝負，結算成果乘上消耗次數：贏的對戰經驗／聲望／粉絲／金幣／鑽石、輸的扣經驗與聲望（同階勝利獎勵平均的60~100%、不扣成負數）、對戰場次／勝場／連勝都×次數，心情／精神／好感／每日任務照一場演出結算，結果畫面顯示單場金額×次數的明細）：對手樂團等級在我方等級-30%～+150%內出現（至少上下各1階，範圍內都遇得到），並依勝率調整匹配：以55%勝率為基準，總勝率與近10場勝率偏離基準越高、對手在範圍內越偏強，低於基準則偏弱（偏離越大偏向越明顯），介面顯示勝率、55%基準與匹配說明，比拼演唱會自動進行。對手共50個原創樂團（不同團名、曲風、標誌圖形、配色與口號，曲風借鑑現實風格但不抄襲真實樂團名稱或標誌）；演出先進行五場對位對決——主唱對決（喜多郁代）、吉他手對決（後藤一里）、貝斯手對決（山田涼）、鼓手對決（伊地知虹夏）、支持者對決——對手成員以佩戴樂團標誌的白灰人影剪影動作登場，每個樂團各位置強弱固定不同（例如某團鼓手特別強、主唱較弱）；五場對決分數由同一套確定性評估的對應能力、團員好感、當日狀態、粉絲數與總戰力差距推導，單場可以輸但不改變演唱會勝負，之後接原本三首歌（開場曲/副歌高潮/安可曲）熱度決勝，整段演出7秒可跳過、震動特效加強（每場對位對決與三曲決勝震屏、被壓制面板劇烈搖晃），結果畫面附五場對決戰績回顧。勝負由確定性多要素戰力評估決定、不擲勝負骰：等級權重、樂團/唱功/吉他能力、三圍均衡、聲望與粉絲、好感羈絆（對手為團員默契）、精神/心情/肚子與團員到場狀態、換裝造型（對手為造型魅力）、圖鑑與成就、近期事件氣勢、對戰戰績、舞台經驗、簽到與每日任務累積、塔羅運勢、曲風相性共14項加權（能力三圍上限9,999，超過999的部分以對數壓縮換算戰力；高等級對手的三圍也會成長到數千），結果顯示逐項評估明細與摘要；總戰力相同時依要素順序分勝負。贏了增加隨機樂團對戰經驗與聲望（2026-12-18升階曲線重做後經驗單場約100×1.55^對手階級、聲望約48×1.5^對手階級，再乘隨機0.8~1.4與越級加成；粉絲／金幣／鑽石不變）與粉絲數，粉絲增量依對手等級等比例放大（對手每高一階約多33%、越級挑戰再加成，輸了粉絲不減少），對手越強獎勵越高，並額外獲得單場10金幣、連勝每多1場金幣再多10%（1連勝10、2連勝11、3連勝12枚，依此類推；一次消耗多次時以單場金幣×次數結算、連勝一次加上消耗次數），勝利另外隨機獲得單場1~5顆鑽石×次數（結果畫面顯示，鑽石用於轉蛋右邊的抽卡，10顆抽一次）；輸了連勝重置為0且不扣金幣，改扣單場經驗與聲望再×次數（經驗與聲望兩者都扣，金額為同階勝利獎勵平均的隨機60~100%，平均80%；結果顯示扣減比例與數字，不扣成負數，跌破門檻時等級會下降、但不低於改版前既有等級）。經驗與聲望都達到門檻時樂團等級提升（E-到SSS+，越後面越困難；2026-12-18升階曲線重做，門檻依同階對手勝率55%、每天打滿72次的期望值校準：約1個月到S-、3個月SS-、1年SSS-、2年SSS、5年SSS+，每一階期望值都為正不會卡死，經驗與聲望同步累積；改版前既有等級保留不降，保底以上等級仍可能因落敗扣減下降；粉絲數不列入升級門檻，只是對戰勝利的成長與顯示）。",
    request: z.object({}),
    response: roomResponse,
    async handler(ctx): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      const now = new Date();
      // Spend ALL accrued charges at once (2026-12-14, user
      // request: 累積的次數一次消耗、結算成果×累積的次數 — no
      // longer 1 charge per press). One concert is performed and
      // assessed; every settlement amount below is the
      // single-battle amount × chargesUsed. The accrual anchor
      // keeps running untouched, so the next charge still lands
      // on its 20-minute schedule.
      state = settleBattleCharges(state, now);
      if (state.battleCharges <= 0) {
        throw new Error("對戰次數用完了喔！累積到次數再來挑戰吧。");
      }
      const chargesUsed = state.battleCharges;
      state = { ...state, battleCharges: 0 };
      const chargesLeft = state.battleCharges;
      const rankIdx = rankIndexOf(state.battleExp, state.reputation, state.rankFloor);

      // Draw the rival: identity is random and its rank is drawn
      // from our rank level -30% ~ +150% (at least 1 rank each way),
      // biased by win rate against the 55% baseline (total + last
      // 10): above the baseline rivals skew stronger inside the
      // range, below it weaker; every rank in range stays
      // reachable. Everything
      // after the draw is deterministic
      // assessment — no win/lose dice.
      const rival = pick(RIVAL_BANDS);
      const range = opponentRankRange(rankIdx);
      const match = matchInfo(state, await recentBattleResults(ctx));
      const oppIdx = drawOpponentRank(range, match.position);
      const opponentRange = `${RANKS[range.min]!.label}～${RANKS[range.max]!.label}`;

      // Rival details are fixed functions of the band, its rank and
      // the Taipei day (seeded hashes): the same band at the same
      // rank on the same day always fields identical stats, condition,
      // cohesion, momentum and fortune.
      const seed = hashStr(rival.name);
      const daySeed = hashStr(`${rival.name}:${taipeiDay()}`);
      // Rival ability average by rank (2026-12-13, cap 9,999): the old
      // linear curve (26 + 12/rank) holds through A- (idx 12, avg 170)
      // so existing matchups are unchanged; above that it grows
      // ~×1.45 per rank into the thousands (S+ ~1,091 … SSS+ 9,500),
      // so top-rank rivals keep pace with stats past the old 999 cap.
      // Per-band tilt and genre tilt scale with the average too.
      const oppAvg = oppIdx <= 12
        ? 26 + oppIdx * 12
        : Math.min(9500, Math.round(170 * Math.pow(1.45, oppIdx - 12)));
      const tiltUnit = Math.max(1, Math.round(oppAvg / 100));
      const tilt = ((seed % 13) - 6) * tiltUnit; // fixed per band
      const genreKey: "band" | "vocal" | "guitar" =
        ["City Pop", "電子流行", "偶像流行", "流行", "青春流行", "夢幻流行", "清新流行", "昭和歌謠", "可愛流行", "K-POP風", "演歌", "寶萊塢風", "巴薩諾瓦", "夏威夷"].includes(rival.genre)
          ? "vocal"
          : ["龐克", "高速龐克", "金屬", "電子搖滾", "死亡金屬", "視覺系搖滾", "衝浪搖滾", "車庫搖滾", "噪音搖滾", "工業金屬", "交響金屬", "哥德搖滾", "藍調", "佛朗明哥"].includes(rival.genre)
            ? "guitar"
            : "band";
      const genreTilt = {
        band: (genreKey === "band" ? 5 : -2) * tiltUnit,
        vocal: (genreKey === "vocal" ? 6 : genreKey === "guitar" ? -3 : -2) * tiltUnit,
        guitar: (genreKey === "guitar" ? 6 : genreKey === "vocal" ? -3 : -2) * tiltUnit,
      };
      const oppStat = (v: number) => Math.min(STAT_CAP, Math.max(3, v));
      const opp = {
        band: oppStat(oppAvg + tilt + genreTilt.band),
        vocal: oppStat(oppAvg - tilt + genreTilt.vocal),
        guitar: oppStat(oppAvg + ((seed % 7) - 3) * tiltUnit + genreTilt.guitar),
      };
      // Rival reputation stays on the unscaled base (threshold
      // scale divided back out): moving the upgrade thresholds
      // (×10, then a third of that) must not quietly strengthen or
      // weaken every rival in the 聲望與粉絲 assessment factor or
      // change battle settlement.
      const oppRep = oppIdx === 0
        ? seed % 9
        : Math.round(RANKS[oppIdx]!.rep * (0.85 + (seed % 31) / 100));
      const oppFans = Math.round(110 * Math.pow(1.5, oppIdx) * (0.8 + (seed % 41) / 100));
      const oppCond = {
        energy: 58 + (daySeed % 38),
        mood: 55 + ((daySeed >> 3) % 41),
        hunger: 52 + ((daySeed >> 5) % 44),
        visitor: daySeed % 3 === 0,
      };
      const oppWinRate = 35 + (seed % 45); // %

      // ---- deterministic multi-factor assessment (2026-12-13) ----
      // Fourteen weighted factors per side; totals are the row sums.
      const abilityPower = (b: number, v: number, g: number) =>
        Math.round(effectiveStat(b) + effectiveStat(v) * 1.1 + effectiveStat(g) * 0.9);
      const rankPower = (idx: number) => idx * 12;
      const balancePower = (b: number, v: number, g: number) =>
        Math.round(12 * (Math.min(b, v, g) / Math.max(1, Math.max(b, v, g))));
      const repFansPower = (rep: number, fans: number) =>
        Math.round(5 * Math.log10(1 + rep)) + Math.round(3 * Math.log10(1 + fans));
      const conditionPowerOf = (e: number, m: number, h: number, visitor: boolean) =>
        Math.round(e / 10) + Math.round(m / 10) + Math.round(h / 12) + (visitor ? 6 : 0);

      const kitaLv = affectionLevel(state.affKita);
      const memberLvs = [affectionLevel(state.affBocchi), affectionLevel(state.affNijika), affectionLevel(state.affRyo)];
      const memberPower = Math.round(kitaLv * 0.25 + (memberLvs[0]! + memberLvs[1]! + memberLvs[2]!) * 0.145);
      const conditionPower = conditionPowerOf(state.energy, state.mood, state.hunger, !!state.visitor);
      const outfitDef = OUTFITS.find((o) => o.id === state.outfit);
      const outfitCatBonus: Record<string, number> = {
        stage: 9, festival: 7, fantasy: 6, world: 6, job: 5, sport: 5, daily: 3,
      };
      const unlockedOutfits = OUTFITS.filter((o) => outfitUnlocked(state, o.id)).length;
      const collectedCount = collectedIds(state).length;
      const achievementCount = parseList(state.achievements).length;
      const recent = parseList(state.recentEvents).slice(-24);
      let momentum = 0;
      let recentHot = 0;
      for (const id of recent) {
        if (id.startsWith("battlewin_") || id.startsWith("tour_") || id.startsWith("liveev_") || id === "concert") {
          momentum += 2; recentHot++;
        } else if (id.startsWith("battlelose_")) momentum -= 1;
      }
      momentum = clamp(momentum, -6, 12);
      const ourWinRate = state.battleCount > 0
        ? Math.round((state.battleWins / state.battleCount) * 100) : 0;
      const tasksClaimedToday = state.tasksDay === taipeiDay()
        ? parseList(state.tasksClaimed).length : 0;
      const tarotStars = state.tarotDay === taipeiDay()
        ? parseTarotReading(state.tarotReading)?.stars ?? null : null;
      const ourKeyStat = genreKey === "vocal" ? state.vocalStat
        : genreKey === "guitar" ? state.guitarStat : state.bandStat;
      const oppKeyStat = opp[genreKey];
      const matchup = clamp(
        Math.round((effectiveStat(ourKeyStat) - effectiveStat(oppKeyStat)) / 8), -6, 6);
      const keyLabel = genreKey === "vocal" ? "唱功" : genreKey === "guitar" ? "吉他" : "樂團";

      const ourAbility = abilityPower(state.bandStat, state.vocalStat, state.guitarStat);
      const oppAbility = abilityPower(opp.band, opp.vocal, opp.guitar);
      const factors: { label: string; ours: number; theirs: number; note: string }[] = [
        { label: "等級權重", ours: rankPower(rankIdx), theirs: rankPower(oppIdx),
          note: `我方 ${RANKS[rankIdx]!.label} 對 對手 ${RANKS[oppIdx]!.label}（可遇範圍 ${opponentRange}，${match.label}）` },
        { label: "能力三圍", ours: ourAbility, theirs: oppAbility,
          note: `樂團 ${state.bandStat.toLocaleString("zh-TW")}/${opp.band.toLocaleString("zh-TW")}、唱功 ${state.vocalStat.toLocaleString("zh-TW")}/${opp.vocal.toLocaleString("zh-TW")}、吉他 ${state.guitarStat.toLocaleString("zh-TW")}/${opp.guitar.toLocaleString("zh-TW")}（唱功×1.1、吉他×0.9${Math.max(state.bandStat, state.vocalStat, state.guitarStat, opp.band, opp.vocal, opp.guitar) > 999 ? "；超過 999 的部分以對數壓縮換算" : ""}）` },
        { label: "三圍均衡", ours: balancePower(state.bandStat, state.vocalStat, state.guitarStat),
          theirs: balancePower(opp.band, opp.vocal, opp.guitar),
          note: "短板越少、配合越穩" },
        { label: "聲望與粉絲", ours: repFansPower(state.reputation, state.fans),
          theirs: repFansPower(oppRep, oppFans),
          note: `聲望 ${formatWan(state.reputation)}/${formatWan(oppRep)}、粉絲 ${formatWan(state.fans)}/${formatWan(oppFans)}（對數換算）` },
        { label: "好感羈絆", ours: memberPower,
          theirs: Math.round(3 + oppIdx * 1.1 + (seed % 8)),
          note: `喜多 LV${kitaLv}、小孤獨 LV${memberLvs[0]}、虹夏 LV${memberLvs[1]}、涼 LV${memberLvs[2]}；對手為團員默契` },
        { label: "今日狀態", ours: conditionPower,
          theirs: conditionPowerOf(oppCond.energy, oppCond.mood, oppCond.hunger, oppCond.visitor),
          note: `精神 ${state.energy}/${oppCond.energy}、心情 ${state.mood}/${oppCond.mood}、肚子 ${state.hunger}/${oppCond.hunger}${state.visitor ? `、${state.visitor}到場應援` : ""}` },
        { label: "換裝造型",
          ours: (outfitCatBonus[outfitDef?.category ?? "daily"] ?? 3) + Math.round(3 * Math.log10(1 + unlockedOutfits)),
          theirs: Math.round(3 + oppIdx * 0.35 + ((seed >> 4) % 6)),
          note: `目前穿「${outfitDef?.name ?? "學校制服"}」（${outfitDef ? OUTFIT_CATEGORY_LABEL[outfitDef.category] : "日常四季"}）、已解鎖 ${unlockedOutfits} 套；對手為造型魅力` },
        { label: "圖鑑與成就",
          ours: Math.round(6 * Math.log10(1 + collectedCount)) + Math.round(achievementCount * 0.6),
          theirs: Math.round(2 + oppIdx * 0.9 + ((seed >> 6) % 5)),
          note: `圖鑑 ${collectedCount} 個、成就 ${achievementCount} 個；對手為演出資歷` },
        { label: "近期氣勢", ours: momentum,
          theirs: clamp(Math.round(((daySeed >> 7) % 15) - 4 + oppIdx * 0.2), -6, 12),
          note: `近期演唱會/巡迴/對戰勝利事件 ${recentHot} 件` },
        { label: "對戰戰績",
          ours: state.battleCount === 0 ? 0 : Math.round((state.battleWins / state.battleCount) * 14) - 4,
          theirs: Math.round((oppWinRate / 100) * 14) - 4,
          note: `我方 ${state.battleWins} 勝/${state.battleCount} 場（勝率 ${ourWinRate}%）、對手勝率約 ${oppWinRate}%` },
        { label: "舞台經驗",
          ours: Math.round(4 * Math.log10(1 + state.liveCount + state.groupCount * 0.5)),
          theirs: Math.round(1 + oppIdx * 0.5 + ((seed >> 8) % 4)),
          note: `過去直播 ${state.liveCount} 次、團員群聊 ${state.groupCount} 次` },
        { label: "日常累積",
          ours: Math.round(Math.min(state.signinStreak, 21) * 0.4) + tasksClaimedToday,
          theirs: Math.round(((seed >> 9) % 5) + oppIdx * 0.2),
          note: `連續簽到 ${state.signinStreak} 天、今日已領任務獎勵 ${tasksClaimedToday} 個` },
        { label: "塔羅運勢",
          ours: tarotStars == null ? 0 : (tarotStars - 3) * 3,
          theirs: ((daySeed >> 11) % 13) - 6,
          note: tarotStars == null ? "今日尚未占卜（占卜後依星等加減）" : `今日塔羅 ${tarotStars} 星` },
        { label: "曲風相性", ours: Math.max(0, matchup), theirs: Math.max(0, -matchup),
          note: `對手是${rival.genre}，決勝點在${keyLabel}（${ourKeyStat} 對 ${oppKeyStat}）` },
      ];
      const ourTotal = factors.reduce((a, f) => a + f.ours, 0);
      const oppTotal = factors.reduce((a, f) => a + f.theirs, 0);

      let win: boolean;
      let verdict: string;
      if (ourTotal !== oppTotal) {
        win = ourTotal > oppTotal;
        verdict = win
          ? `我方總戰力 ${ourTotal} 勝過對手 ${oppTotal}（差 ${ourTotal - oppTotal}），演唱會熱度全面壓制！`
          : `對手總戰力 ${oppTotal} 高於我方 ${ourTotal}（差 ${oppTotal - ourTotal}），這次被比下去了。`;
      } else {
        // Dead heat: first differing factor in assessment order decides.
        const decider = factors.find((f) => f.ours !== f.theirs);
        win = decider ? decider.ours > decider.theirs : true;
        verdict = decider
          ? `雙方總戰力相同（${ourTotal} 對 ${oppTotal}），以「${decider.label}」細項分出勝負——${win ? "結束樂團險勝！" : "對手險勝。"}`
          : `雙方所有要素完全相同（${ourTotal} 對 ${oppTotal}），主場的結束樂團險勝！`;
      }
      const diffs = factors
        .map((f) => ({ label: f.label, diff: f.ours - f.theirs }))
        .filter((d) => d.diff !== 0)
        .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
      const advantages = diffs.filter((d) => d.diff > 0).slice(0, 3)
        .map((d) => `${d.label} +${d.diff}`).join("、");
      const disadvantages = diffs.filter((d) => d.diff < 0).slice(0, 3)
        .map((d) => `${d.label} ${d.diff}`).join("、");
      const summary = [
        advantages ? `我方優勢：${advantages}` : "",
        disadvantages ? `我方劣勢：${disadvantages}` : "",
      ].filter(Boolean).join("；") || "雙方各項要素勢均力敵。";

      // Three rounds partition each side's total power by its stat
      // composition, so the heat tug-of-war mirrors the real gap:
      // a blowout looks one-sided, a close match stays glued.
      const roundShares = (b: number, v: number, g: number) => {
        const w = [0.3 + effectiveStat(b) / 4000, 0.38 + effectiveStat(v) / 4000, 0.32 + effectiveStat(g) / 4000];
        const sum = w[0]! + w[1]! + w[2]!;
        return w.map((x) => x / sum);
      };
      const ourShares = roundShares(state.bandStat, state.vocalStat, state.guitarStat);
      const oppShares = roundShares(opp.band, opp.vocal, opp.guitar);
      const roundLabels = ["開場曲", "副歌高潮", "安可曲"];
      const rounds = roundLabels.map((label, i) => ({
        label,
        ours: Math.round(ourTotal * (ourShares[i] ?? 0)),
        theirs: Math.round(oppTotal * (oppShares[i] ?? 0)),
      }));

      // Position duels (2026-12-13, user request): 主唱/吉他手/
      // 貝斯手/鼓手/支持者 head-to-heads staged before the
      // three-song decider. Each duel is a deterministic sub-score
      // of the same assessment — the relevant ability, that
      // member's affection level, today's condition and the crowd
      // size — plus the rival band's seeded per-position strength
      // (fixed per band name, so a given band always fields e.g. a
      // fearsome drummer and a shaky vocalist) and a shared
      // momentum term from the total-power gap, so the duel tally
      // usually leans the way the concert verdict does while any
      // single duel can still flip. Duels never change the verdict.
      const momentumTerm = clamp(Math.round((ourTotal - oppTotal) / 3), -14, 14);
      const posTilt = (i: number) => (hashStr(`${rival.name}:duel:${i}`) % 17) - 8;
      // Log-ratio stat comparison: a 2x stat lead is worth ~9 duel
      // points, a 10x lead ~28 — blowouts stay one-sided without
      // every duel saturating at the same 8:92.
      const statDiff = (ours: number, theirs: number, weight = 30) =>
        weight * Math.log10((ours + 40) / (theirs + 40));
      const duelScore = (diff: number) => {
        const d = clamp(Math.round(diff), -42, 42);
        return { ours: 50 + d, theirs: 50 - d, win: d > 0 ? true : d < 0 ? false : null };
      };
      const duelDefs: {
        role: "vocal" | "guitar" | "bass" | "drums" | "supporters";
        label: string; ourName: string; theirRole: string; diff: number;
        winNote: string; loseNote: string; drawNote: string;
      }[] = [
        {
          role: "vocal", label: "主唱對決", ourName: "喜多郁代", theirRole: "主唱",
          diff: statDiff(state.vocalStat, opp.vocal)
            + (state.mood - oppCond.mood) / 12 + kitaLv * 0.15
            + momentumTerm * 0.5 - posTilt(0),
          winNote: "喜多的高音穿透全場，喜多氣場全開！",
          loseNote: "對手主唱的聲壓好強，喜多被壓制了一點…",
          drawNote: "兩位主唱的和聲幾乎重疊，勢均力敵！",
        },
        {
          role: "guitar", label: "吉他手對決", ourName: "後藤一里", theirRole: "吉他手",
          diff: statDiff(state.guitarStat, opp.guitar)
            + memberLvs[0]! * 0.15 + momentumTerm * 0.5 - posTilt(1),
          winNote: "小孤獨的吉他 SOLO 炸裂，手指快到看不見！",
          loseNote: "對手吉他手的速彈好猛，小孤獨咬牙跟上…",
          drawNote: "兩把吉他你來我往，誰也不讓誰！",
        },
        {
          role: "bass", label: "貝斯手對決", ourName: "山田涼", theirRole: "貝斯手",
          diff: statDiff(state.bandStat, opp.band, 24)
            + statDiff(state.guitarStat, opp.guitar, 10)
            + memberLvs[2]! * 0.15 + momentumTerm * 0.5 - posTilt(2),
          winNote: "涼的低音沉穩推進，Groove 完全被她掌控！",
          loseNote: "對手貝斯的低音牆好厚，涼皺起眉頭…",
          drawNote: "低音線互相纏繞，節奏組打成平手！",
        },
        {
          role: "drums", label: "鼓手對決", ourName: "伊地知虹夏", theirRole: "鼓手",
          diff: statDiff(state.bandStat, opp.band, 24)
            + (state.energy - oppCond.energy) / 12
            + memberLvs[1]! * 0.15 + momentumTerm * 0.5 - posTilt(3),
          winNote: "虹夏的鼓點俐落爆發，全場跟著跳起來！",
          loseNote: "對手鼓手的連打好兇，虹夏全力守住節奏…",
          drawNote: "鼓棒交鋒，節拍精準到像同一個人！",
        },
        {
          role: "supporters", label: "支持者對決", ourName: "結束樂團的支持者", theirRole: "支持者",
          diff: 9 * (Math.log10(1 + state.fans) - Math.log10(1 + oppFans))
            + (state.mood - 60) / 10 + momentumTerm * 0.6 - posTilt(4),
          winNote: "螢光棒匯成一片海，應援聲壓過對面！",
          loseNote: "對手的應援團聲勢驚人，我們這邊也不服輸！",
          drawNote: "兩邊應援聲浪對撞，難分高下！",
        },
      ];
      const duels = duelDefs.map((d) => {
        const s = duelScore(d.diff);
        return {
          role: d.role, label: d.label, ourName: d.ourName,
          theirName: `${rival.name}的${d.theirRole}`,
          ours: s.ours, theirs: s.theirs, win: s.win,
          note: s.win === true ? d.winNote : s.win === false ? d.loseNote : d.drawNote,
        };
      });

      // Rewards: random amounts (allowed), scaled by rival strength;
      // beating a higher-ranked band pays an upset bonus. Losing
      // deducts no coins; it deducts a random proportion of the
      // current rank's exp/rep thresholds instead, doubled
      // (battleLossPenalty, 2026-12-14).
      // The *Base amounts are the single-battle settlement; the
      // settled totals multiply them by chargesUsed (2026-12-14:
      // all accumulated charges consumed at once, 結算×次數）.
      let repGainBase = 0;
      let expGainBase = 0;
      let fansGainBase = 0;
      let repLossBaseAmt = 0;
      let expLossBaseAmt = 0;
      let repLossPct = 0;
      let repLossBase = 0;
      let expLossBase = 0;
      if (win) {
        const upset = oppIdx > rankIdx ? 1 + 0.3 * (oppIdx - rankIdx) : 1;
        // 2026-12-14 (user request): win experience and reputation
        // are halved (fans/coins/diamonds unchanged).
        expGainBase = Math.max(1, Math.round(BATTLE_WIN_EXP_BASE * Math.pow(BATTLE_WIN_EXP_GROWTH, oppIdx) * (0.8 + Math.random() * 0.6) * upset));
        repGainBase = Math.max(1, Math.round(BATTLE_WIN_REP_BASE * Math.pow(BATTLE_WIN_REP_GROWTH, oppIdx) * (0.8 + Math.random() * 0.6) * upset));
        // Fans (2026-12-13): winning also grows the fanbase in
        // proportion to the rival's rank — each rank up is worth
        // ~33% more fans, plus the same upset bonus as exp/rep
        // when the rival outranks us. Fans never decrease and are
        // display/growth only (not a rank-up threshold).
        fansGainBase = Math.max(1, Math.round(5 * Math.pow(1.33, oppIdx) * (0.8 + Math.random() * 0.6) * upset));
      } else {
        const penalty = battleLossPenalty(rankIdx, state.reputation, state.battleExp);
        repLossBaseAmt = penalty.repLoss;
        expLossBaseAmt = penalty.expLoss;
        repLossPct = penalty.pct;
        repLossBase = penalty.repBase;
        expLossBase = penalty.expBase;
      }
      const expGain = expGainBase * chargesUsed;
      const repGain = repGainBase * chargesUsed;
      const fansGain = fansGainBase * chargesUsed;
      // The multiplied deduction still never takes reputation
      // negative; the result shows when it was capped at 0.
      const repLoss = Math.min(state.reputation, repLossBaseAmt * chargesUsed);
      const expLoss = Math.min(state.battleExp, expLossBaseAmt * chargesUsed);
      const battleLines = win ? BATTLE_WIN_LINES : BATTLE_LOSE_LINES;
      const battleLineIdx = Math.floor(Math.random() * battleLines.length);
      const line = battleLines[battleLineIdx]!;
      // Win coins + streak (2026-12-13): 10 coins base, +10% per
      // consecutive win beyond the first; a loss resets the streak.
      // Since 2026-12-14 a win adds all chargesUsed to the streak
      // at once, and the single-battle coin amount (streak bonus
      // of the first win in the batch) is multiplied by
      // chargesUsed, like every other settlement amount.
      const prevWinStreak = state.battleStreak;
      const winStreak = win ? prevWinStreak + chargesUsed : 0;
      const streakBonusPct = win ? prevWinStreak * 10 : 0;
      const coinGainBase = win ? Math.round(10 * (1 + streakBonusPct / 100)) : 0;
      const coinGain = coinGainBase * chargesUsed;
      // Win diamonds (2026-12-13): random 1~5 鑽石 on top of the
      // coin reward, spent on 抽卡 (10 per draw); the single
      // roll is multiplied by chargesUsed (2026-12-14).
      const diamondGainBase = win ? 1 + Math.floor(Math.random() * 5) : 0;
      const diamondGain = diamondGainBase * chargesUsed;
      state = say(
        {
          ...state,
          battleExp: Math.max(0, state.battleExp + expGain - expLoss),
          reputation: Math.max(0, state.reputation + repGain - repLoss),
          fans: state.fans + fansGain,
          // Battle count / wins also settle ×chargesUsed
          // (2026-12-14): the batch counts as that many battles
          // with this verdict. Mood/energy below stay a single
          // concert's change.
          battleCount: state.battleCount + chargesUsed,
          battleWins: state.battleWins + (win ? chargesUsed : 0),
          battleStreak: winStreak,
          diamonds: state.diamonds + diamondGain,
          battleAt: now,
          mood: clamp(state.mood + (win ? 12 : -4), 0),
          energy: clamp(state.energy - 6, 0),
        },
        { key: `${win ? "battle_win" : "battle_lose"}_${battleLineIdx + 1}`, speaker: "喜多郁代", zh: line, ja: "" },
      );
      const newRankIdx = rankIndexOf(state.battleExp, state.reputation, state.rankFloor);
      const levelUp = newRankIdx > rankIdx
        ? { from: RANKS[rankIdx]!.label, to: RANKS[newRankIdx]!.label }
        : null;
      // A reputation deduction can drop the band below its rank
      // threshold; surface that instead of silently changing rank.
      const levelDown = newRankIdx < rankIdx
        ? { from: RANKS[rankIdx]!.label, to: RANKS[newRankIdx]!.label }
        : null;
      if (levelUp) {
        state = { ...state, dialogue: `${state.dialogue}\n★ 樂團等級提升：${levelUp.from} → ${levelUp.to}！` };
      }
      if (levelDown) {
        state = { ...state, dialogue: `${state.dialogue}\n▼ 樂團等級下降：${levelDown.from} → ${levelDown.to}，下次贏回來！` };
      }
      if (coinGain > 0) [state] = earnCoins(state, coinGain);
      // Batch settlement note (2026-12-14): when more than one
      // charge was consumed at once, say so and show the
      // single-battle × count breakdown behind the totals.
      const batchNote = chargesUsed > 1
        ? `一次消耗 ${chargesUsed} 次，結算 ×${chargesUsed}！` : "";
      const timesNote = (base: number) => chargesUsed > 1
        ? `（單場 ${base.toLocaleString("zh-TW")} × ${chargesUsed} 次）` : "";
      const timesNoteWan = (base: number) => chargesUsed > 1
        ? `（單場 ${formatWan(base)} × ${chargesUsed} 次）` : "";
      if (win) {
        state = { ...state, dialogue: `${state.dialogue}\n♪ ${batchNote}${winStreak >= 2 ? `${winStreak} 連勝！` : ""}勝利金幣 +${coinGain.toLocaleString("zh-TW")}${timesNote(coinGainBase)}${streakBonusPct > 0 ? `（連勝加成 +${streakBonusPct}%）` : ""}、粉絲 +${formatWan(fansGain)}${timesNoteWan(fansGainBase)}` };
        state = { ...state, dialogue: `${state.dialogue}\n◆ 鑽石 +${diamondGain.toLocaleString("zh-TW")}${timesNote(diamondGainBase)}（集滿 10 顆可以抽卡喔！）` };
      } else {
        if (chargesUsed > 1) {
          state = { ...state, dialogue: `${state.dialogue}\n▼ ${batchNote}經驗 -${expLoss.toLocaleString("zh-TW")}（單場 -${expLossBaseAmt.toLocaleString("zh-TW")} × ${chargesUsed} 次${expLoss < expLossBaseAmt * chargesUsed ? "，扣到 0 為止" : ""}）、聲望 -${formatWan(repLoss)}（單場 -${formatWan(repLossBaseAmt)} × ${chargesUsed} 次${repLoss < repLossBaseAmt * chargesUsed ? "，扣到 0 為止" : ""}）` };
        }
        if (prevWinStreak >= 2) {
          state = { ...state, dialogue: `${state.dialogue}\n▼ ${prevWinStreak} 連勝中斷，連勝重置` };
        }
      }
      state = bumpTask(state, "battle");
      state = addAffection(state, "結束樂團", win ? 2 : 1);
      // Often the battle leaves a story behind: queue a battle
      // win/lose event matching the result (shows after the cutscene).
      if (!state.pendingEvent && Math.random() < 0.45) {
        const prefix = win ? "battlewin_" : "battlelose_";
        const recent = parseList(state.recentEvents);
        const pool = EVENTS.filter((e) => e.id.startsWith(prefix) && !recent.includes(e.id));
        const def = pick(pool.length > 0 ? pool : EVENTS.filter((e) => e.id.startsWith(prefix)));
        state = {
          ...state,
          pendingEvent: def.id,
          lastEventAt: new Date(),
          recentEvents: JSON.stringify([...recent, def.id].slice(-60)),
        };
      }
      let newAchievements: string[] = [];
      [state, newAchievements] = checkAchievements(state);
      state = await save(ctx, state);
      await addLog(ctx, "battle",
        `對戰${rival.name}（${RANKS[oppIdx]!.label}）：${win ? `勝利（一次消耗 ${chargesUsed} 次，結算 ×${chargesUsed}），經驗 +${expGain}，聲望 +${repGain}，粉絲 +${fansGain}，金幣 +${coinGain}（單場 ${coinGainBase} × ${chargesUsed} 次，${winStreak} 連勝${streakBonusPct > 0 ? `，連勝加成 +${streakBonusPct}%` : ""}），鑽石 +${diamondGain}` : repLoss > 0 || expLoss > 0 ? `落敗（一次消耗 ${chargesUsed} 次，結算 ×${chargesUsed}），經驗 -${expLoss}（單場 -${expLossBaseAmt} × ${chargesUsed} 次${expLoss < expLossBaseAmt * chargesUsed ? "，扣到 0 為止" : ""}）、聲望 -${repLoss}（單場 -${repLossBaseAmt} × ${chargesUsed} 次${repLoss < repLossBaseAmt * chargesUsed ? "，扣到 0 為止" : ""}；依${RANKS[rankIdx]!.label}同階勝利獎勵平均的 ${repLossPct}% 隨機扣減）` : `落敗（一次消耗 ${chargesUsed} 次，結算 ×${chargesUsed}），經驗與聲望不足未扣`}${levelUp ? `，等級提升至 ${levelUp.to}` : ""}${levelDown ? `，等級下降至 ${levelDown.to}` : ""}`);
      ctx.invalidateQueries();
      return toRoom(ctx, state, {
        newAchievements, coinGain,
        battleResult: {
          opponent: {
            name: rival.name, genre: rival.genre, rank: RANKS[oppIdx]!.label,
            emblem: rival.emblem, color: rival.color, color2: rival.color2, motto: rival.motto,
            band: opp.band, vocal: opp.vocal, guitar: opp.guitar,
            rankPower: rankPower(oppIdx), abilityPower: oppAbility, totalPower: oppTotal,
            reputation: oppRep, fans: oppFans,
            energy: oppCond.energy, mood: oppCond.mood, hunger: oppCond.hunger,
          },
          ours: {
            rank: RANKS[rankIdx]!.label,
            band: state.bandStat, vocal: state.vocalStat, guitar: state.guitarStat,
            rankPower: rankPower(rankIdx), abilityPower: ourAbility,
            memberPower, conditionPower, totalPower: ourTotal,
          },
          factors, summary, opponentRange, matchNote: match.note,
          chargesUsed, chargesLeft, expGain,
          settlementBase: {
            exp: expGainBase, rep: repGainBase, fans: fansGainBase,
            coins: coinGainBase, diamonds: diamondGainBase,
            repLoss: repLossBaseAmt, expLoss: expLossBaseAmt,
          },
          duels, rounds, win, verdict, repGain, fansGain, repLoss, repLossPct, repLossBase,
          expLoss, expLossBase,
          levelUp, levelDown, coinGain, diamondGain, winStreak, prevWinStreak, streakBonusPct, line,
        },
      });
    },
  }),

  drawCard: defineAction({
    description:
      "抽卡收藏：花費10顆鑽石抽一張收藏卡片，或100顆鑽石十連抽一次抽十張（count=10，2026-12-17新增；十連就是十次單抽依序結算，機率、重複碎片與保底都逐抽判定，保底可在十連中途觸發；鑽石由樂團對戰勝利隨機獲得1~5顆）。卡池共440張（2027-01-02新增新年參拜卡：22位角色各稀有度再加一張、日本新年參拜主題）：孤獨搖滾7位角色（喜多郁代、後藤一里、伊地知虹夏、山田涼、伊地知星歌、廣井菊里、後藤二里）、MyGO!!!!! 5位角色（高松燈、千早愛音、要樂奈、長崎爽世、椎名立希）、Ave Mujica 5位角色（豐川祥子、三角初華、若葉睦、八幡海鈴、祐天寺若麥）與Girls Band Cry 5位角色（井芹仁菜、河原木桃香、安和昴、海老塚智、魯帕）各20張，稀有度R每角色2種卡面、SR3種、SSR4種、UR5種、LR6種，越稀有卡面與卡框越華麗。機率R70%、SR25%、SSR4%、UR0.9%、LR0.1%（稀有度內每張卡等機率）。抽到重複卡會另外獲得保底碎片（基礎值R1個、SR2個、SSR10個、UR25個、LR100個，卡片本身照樣保留累積持有數；同一張卡持有數量每滿100張，之後重複獲得的碎片就再+100%：持有100張時以200%結算、200張時300%，依此類推無上限，例如R卡持有100張時重複+2個、200張時+3個，各稀有度都以自己的基礎值乘上倍率）；保底碎片集滿1000個時，下一次抽卡必出UR或LR（UR90%/LR10%）並扣除1000個碎片。十連抽的演出只有新卡會跳出來顯示，抽到舊卡只顯示獲得的碎片數量。卡片純收藏、沒有能力或效果，在原直播分頁改成的「卡片」收藏頁觀看（依作品（孤獨搖滾/MyGO!!!!!/Ave Mujica/Girls Band Cry）/稀有度篩選、未收集剪影、點開大圖）。鑽石不足會提示先去對戰獲勝賺鑽石。",
    request: z.object({
      count: z.union([z.literal(1), z.literal(10)]).optional(),
    }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      [state] = ensureDaily(state);
      const count = args.count ?? 1;
      const cost = count === 10 ? CARD_DRAW_TEN_COST : CARD_DRAW_COST;
      if (state.diamonds < cost) {
        throw new Error(`鑽石不足！${count === 10 ? "抽卡十次" : "抽卡一次"}需要 ${cost} 顆鑽石，你現在有 ${state.diamonds} 顆。樂團對戰獲勝可以隨機獲得 1~5 顆鑽石喔！`);
      }
      // Settle each draw in sequence (十連抽 = ten single draws):
      // pity is checked against the fragment balance before each
      // draw, so it can trigger mid-ten when duplicates push the
      // balance over the threshold.
      const owned = parseOwnedCards(state.ownedCards);
      let fragments = state.cardFragments;
      const results: NonNullable<Room["cardResult"]>[] = [];
      for (let i = 0; i < count; i++) {
        const pity = fragments >= CARD_PITY_FRAGMENTS;
        const card = drawCardDef(Math.random, pity);
        const settle = settleCardDraw(owned, fragments, card, pity);
        owned[card.id] = settle.ownedCount;
        fragments = settle.fragmentsAfter;
        results.push({
          cardId: card.id, character: card.character, rarity: card.rarity,
          name: card.name, flavor: card.flavor,
          isNew: settle.isNew, ownedCount: settle.ownedCount,
          fragmentsGain: settle.fragmentsGain,
          fragmentsBase: settle.fragmentsBase,
          fragmentsMultiplier: settle.fragmentsMultiplier,
          fragmentsAfter: settle.fragmentsAfter,
          pityTriggered: settle.pityTriggered,
          diamondsAfter: state.diamonds - cost,
        });
      }
      const rarityRank = { R: 0, SR: 1, SSR: 2, UR: 3, LR: 4 } as const;
      const best = results.reduce((a, b) =>
        rarityRank[b.rarity] > rarityRank[a.rarity] ? b : a,
      );
      const newCards = results.filter((r) => r.isNew);
      const fragmentsGainTotal = results.reduce(
        (sum, r) => sum + r.fragmentsGain, 0,
      );
      const pityTriggered = results.some((r) => r.pityTriggered);
      const first = results[0]!;
      const line = count === 1
        ? first.isNew
          ? first.rarity === "LR"
            ? `傳說的 LR 卡出現了！！「${first.name}」——${first.character}的傳說卡面，閃亮到睜不開眼睛！`
            : first.rarity === "UR"
              ? `UR 卡入手！「${first.name}」，${first.character}的華麗卡面，太耀眼了！`
              : first.rarity === "SSR"
                ? `SSR 卡入手！「${first.name}」，${first.character}的卡面好漂亮！`
                : `抽到${first.rarity}卡「${first.name}」！${first.character}的收藏又多一張啦！`
          : `是重複的「${first.name}」呢，換成 ${first.fragmentsGain} 個保底碎片${first.fragmentsMultiplier > 1 ? `（這張已經持有 ${first.ownedCount - 1} 張，基礎 ${first.fragmentsBase} 個 × ${first.fragmentsMultiplier * 100}% 加成！）` : ""}（目前 ${first.fragmentsAfter} 個，集滿 ${CARD_PITY_FRAGMENTS} 個下次必出 UR 或 LR 喔！）`
        : newCards.length > 0
          ? `十連抽！新卡 ${newCards.length} 張入手${best.rarity === "LR" || best.rarity === "UR" ? `，最稀有的是 ${best.rarity}「${best.name}」！！` : `，最稀有的是 ${best.rarity}「${best.name}」！`}${fragmentsGainTotal > 0 ? `重複卡換成保底碎片 +${fragmentsGainTotal}（目前 ${fragments} 個）。` : ""}`
          : `十連抽這次都是重複卡呢，換成保底碎片 +${fragmentsGainTotal}（目前 ${fragments} 個，集滿 ${CARD_PITY_FRAGMENTS} 個下次必出 UR 或 LR 喔！）`;
      state = say(
        {
          ...state,
          diamonds: state.diamonds - cost,
          cardFragments: fragments,
          ownedCards: JSON.stringify(owned),
          cardDrawCount: state.cardDrawCount + count,
        },
        {
          key: best.rarity === "UR" || best.rarity === "LR"
            ? "card_draw_rare" : "card_draw",
          speaker: "喜多郁代", zh: line, ja: "",
        },
      );
      state = bumpTask(state, "card");
      let newAchievements: string[] = [];
      [state, newAchievements] = checkAchievements(state);
      state = await save(ctx, state);
      await addLog(ctx, "card",
        count === 1
          ? `抽卡：${first.rarity}「${first.name}」（${first.character}）${first.isNew ? "新卡入手！" : `重複，保底碎片 +${first.fragmentsGain}${first.fragmentsMultiplier > 1 ? `（基礎 ${first.fragmentsBase} × ${first.fragmentsMultiplier * 100}%）` : ""}`}${first.pityTriggered ? "（保底觸發，必出 UR/LR）" : ""}`
          : `抽卡十連：新卡 ${newCards.length} 張（${newCards.map((r) => `${r.rarity}「${r.name}」`).join("、") || "無"}），重複 ${count - newCards.length} 張換保底碎片 +${fragmentsGainTotal}${pityTriggered ? "（保底觸發，必出 UR/LR）" : ""}`);
      ctx.invalidateQueries();
      return toRoom(ctx, state, {
        newAchievements,
        cardResult: best,
        cardResults: results,
      });
    },
  }),

  buyItem: defineAction({
    description:
      "商店：用金幣購買目前貨架上的一次性道具並立刻使用（80種道具每300分鐘隨機上架8種，其中20種是2026-12-13新增的吉他道具、30種是2026-12-24新增的四人好感（喜多/小孤獨/虹夏/涼單人專屬各3階+10/+25/+60點、全員3階每人+6/+14/+20點，好感上限LV99）與團練（樂團）7種、唱功8種道具，價格與增幅依道具敘述由便宜小幅到昂貴大幅；道具原價18~180金幣，現價依每日物價浮動：每種道具每天（台北日期）漲跌-33%~+33%、同日不變、隔日重新浮動，現價金額不設上下限，介面顯示原價／現價／漲跌）。效果小幅：樂團/唱功/吉他基礎+1~8（實際增幅隨目前數值比例放大、貨架顯示實際增加量、上限9,999）、四人好感點數（貨架顯示實際增加量）、對戰經驗、聲望+2~15或狀態回復；金幣不足會提示。道具在轉蛋與對戰按鈕右邊的「商店」裡，介面會顯示距離下次貨架更新的倒數。",
    request: z.object({ itemId: z.string() }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      const slot = shopSlot();
      const shelf = shopShelf(slot.key, slot.day, state);
      const entry = shelf.find((i) => i.id === args.itemId);
      const item = SHOP_ITEMS.find((i) => i.id === args.itemId);
      if (!entry || !item) throw new Error("這個道具這個時段沒有上架喔，貨架每300分鐘會刷新一次！");
      if (state.coins < entry.price)
        throw new Error(`金幣不夠喔！「${item.name}」現在要 ${entry.price} 金幣，你現在有 ${state.coins} 枚。和喜多互動、做每日任務就能賺金幣，每天想賺多少都可以。`);
      const e = item.effects;
      const growth: Growth = {
        band: shopStatGain(state.bandStat, e.band ?? 0),
        vocal: shopStatGain(state.vocalStat, e.vocal ?? 0),
        guitar: shopStatGain(state.guitarStat, e.guitar ?? 0),
      };
      const affGain = shopAffectionGains(state, e);
      state = say(
        {
          ...state,
          coins: state.coins - entry.price,
          affKita: state.affKita + affGain.kita,
          affBocchi: state.affBocchi + affGain.bocchi,
          affNijika: state.affNijika + affGain.nijika,
          affRyo: state.affRyo + affGain.ryo,
          bandStat: state.bandStat + growth.band,
          vocalStat: state.vocalStat + growth.vocal,
          guitarStat: state.guitarStat + growth.guitar,
          battleExp: state.battleExp + (e.exp ?? 0),
          reputation: state.reputation + (e.rep ?? 0),
          energy: clamp(state.energy + (e.energy ?? 0), 0),
          mood: clamp(state.mood + (e.mood ?? 0), 0),
          hunger: clamp(state.hunger + (e.hunger ?? 0), 0),
        },
        { key: `shop_${item.id}`, speaker: "喜多郁代", zh: item.line, ja: "" },
      );
      const effectText = entry.effectLabel;
      state = { ...state, dialogue: `${state.dialogue}\n♪ 使用「${item.name}」：${effectText}` };
      let newAchievements: string[] = [];
      [state, newAchievements] = checkAchievements(state);
      state = bumpTask(state, "shop");
      state = await save(ctx, state);
      await addLog(ctx, "shop", `商店購買「${item.name}」（現價 ${entry.price} 金幣，原價 ${entry.basePrice}，今日${entry.pricePct > 0 ? `漲 ${entry.pricePct}%` : entry.pricePct < 0 ? `跌 ${-entry.pricePct}%` : "與原價相同"}）：${effectText}`);
      ctx.invalidateQueries();
      return toRoom(ctx, state, {
        newAchievements,
        growth,
        shopResult: { name: item.name, text: effectText },
      });
    },
  }),

  buyDeco: defineAction({
    description:
      "商店「佈置」：用固定1000金幣購買本時段上架的房間佈置（更換房間背景圖，左邊窗景、右邊室內；目前101款：台北窗景樂團房、阿里山雲海山間小屋、北海道雪原少女房、東京窗景時尚女孩房、秋葉原窗景宅女房、高雄港都海洋房、花蓮窗景山海房、暴雨窗景溫暖避雨房、颱風天備糧小窩、下雪天暖爐小屋、山林露營帳篷小屋、京都窗景和風房、首爾窗景韓系房、巴黎窗景法式房、紐約窗景Loft房、威尼斯運河義式房、沖繩海景海島房、墾丁海景南島房、玉山窗景登山小屋、九份窗景老街茶屋、日月潭窗景湖畔木屋、海底水族窗、峇里島藤編房、竹林禪意房、城堡公主房、田園農場、富士山溫泉旅館、溫室花房、香港維港摩登房、古典圖書館、倫敦英倫圖書房、星空天文台（夜景）、大阪道頓堀霓虹音樂房、澎湖玄武岩、普羅旺斯薰衣草石屋、復古喫茶店、櫻花河畔粉房、聖托里尼愛琴海白藍房、向日葵鄉村房、台南老屋、太魯閣峽谷、加拿大班夫、不丹虎穴寺、義大利多洛米蒂、尼泊爾喜馬拉雅、美國大提頓、奧地利哈爾施塔特、中國黃山、冰島火山、日本上高地、秘魯馬丘比丘、瑞士馬特洪峰、法國白朗峰、紐西蘭南阿爾卑斯、挪威峽灣、希臘奧林帕斯、智利百內、西班牙庇里牛斯、越南沙壩、韓國雪嶽山、中國張家界、俄羅斯阿爾泰、巴西亞馬遜、馬來西亞婆羅洲、哥倫比亞喬科、澳洲丹翠、厄瓜多雲霧林、喬治亞高加索、伊朗赫卡尼亞、愛爾蘭威克洛、緬甸克欽、泰國考索、馬達加斯加、哥斯大黎加雲霧林、巴布亞高地、土耳其龐蒂克、蘇格蘭高地、菲律賓馬德雷、斯里蘭卡辛哈拉加、印尼蘇門答臘、印度西高止、嘉義檜意森活村、台東池上、南投清境、桃園大溪、台中高美濕地、綠島、新竹南寮、基隆正濱漁港、金門、蘭嶼、彰化鹿港、馬祖芹壁、高雄美濃、苗栗三義龍騰斷橋、屏東東港、新北淡水、新北烏來、小琉球、宜蘭龜山島、雲林北港），和道具一樣每300分鐘隨機上架5~7種。買下永久擁有並立刻套用，之後可隨時在商店「佈置」的「我的佈置」切換；原本的臺中窗景房間是免費的預設佈置、隨時可切回。金幣不足或本時段未上架會提示。",
    request: z.object({ decoId: z.string() }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      const deco = ROOM_DECOS.find((d) => d.id === args.decoId);
      if (!deco) throw new Error("找不到這款佈置喔！");
      if (ownedDecoIds(state).includes(deco.id)) throw new Error(`「${deco.name}」已經買過了，在「我的佈置」就能套用喔！`);
      if (!decoShelfIds(shopSlot().key).includes(deco.id))
        throw new Error(`「${deco.name}」這個時段沒有上架喔，佈置和道具一樣每300分鐘會刷新一次！`);
      if (state.coins < ROOM_DECO_PRICE)
        throw new Error(`金幣不夠喔！「${deco.name}」要 ${ROOM_DECO_PRICE} 金幣，你現在有 ${state.coins} 枚。和喜多互動、做每日任務就能賺金幣，每天想賺多少都可以。`);
      state = say({
        ...state,
        coins: state.coins - ROOM_DECO_PRICE,
        ownedDecos: JSON.stringify([...ownedDecoIds(state), deco.id]),
        roomDeco: deco.id,
      }, { key: `deco_buy_${deco.id}`, speaker: "喜多郁代", zh: deco.line, ja: "" });
      state = await save(ctx, state);
      await addLog(ctx, "shop", `商店購買佈置「${deco.name}」（${ROOM_DECO_PRICE} 金幣），房間背景已更換`);
      ctx.invalidateQueries();
      return toRoom(ctx, state);
    },
  }),

  setDeco: defineAction({
    description:
      "商店「佈置」：套用已擁有的房間佈置（或切回免費的預設佈置「臺中窗景少女樂手房」），房間背景圖立刻更換。未購買的佈置不能套用，要先在本時段上架時用1000金幣購買。",
    request: z.object({ decoId: z.string() }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      const deco = args.decoId === DEFAULT_ROOM_DECO.id
        ? DEFAULT_ROOM_DECO
        : ROOM_DECOS.find((d) => d.id === args.decoId);
      if (!deco) throw new Error("找不到這款佈置喔！");
      if (deco.id !== DEFAULT_ROOM_DECO.id && !ownedDecoIds(state).includes(deco.id))
        throw new Error(`「${deco.name}」還沒買喔，本時段有上架的話用 ${ROOM_DECO_PRICE} 金幣就能買下！`);
      state = say({ ...state, roomDeco: deco.id },
        { key: `deco_${deco.id}`, speaker: "喜多郁代", zh: deco.id === DEFAULT_ROOM_DECO.id ? deco.line : `房間換成「${deco.name}」了！{name}，怎麼樣，有沒有閃閃發亮？`, ja: "" });
      state = await save(ctx, state);
      ctx.invalidateQueries();
      return toRoom(ctx, state);
    },
  }),

  drawTarot: defineAction({
    description:
      "塔羅占卜：商店右邊的「塔羅」按鈕，每天（台北日期）可占卜一次今日運勢。完整78張牌（22張大阿爾克那＋權杖/聖杯/寶劍/錢幣各14張小阿爾克那）洗牌後抽三張牌陣（過去/現在/未來），含正位/逆位，喜多以占卜師造型主持，逐張講解牌名、關鍵字與牌義，並給出整體、工作/學業、感情、人際、健康提醒與幸運色/幸運物/幸運數字的綜合解讀。當天已抽過會直接回傳今日結果，明天才能再抽；過去的占卜保存在歷史紀錄。占卜僅供娛樂參考。",
    request: z.object({}),
    response: roomResponse,
    async handler(ctx): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      const today = taipeiDay();
      if (state.tarotDay === today && parseTarotReading(state.tarotReading)) {
        state = await save(ctx, state);
        return toRoom(ctx, state);
      }
      const reading = drawTarotReading(today);
      const history = [
        reading,
        ...parseTarotHistory(state.tarotHistory).filter((r) => r.date !== today),
      ].slice(0, 60);
      const cardNames = reading.cards
        .map((c) => `${c.position}「${c.name}${c.reversed ? "・逆位" : ""}」`)
        .join("、");
      state = say(
        {
          ...state,
          tarotDay: today,
          tarotReading: JSON.stringify(reading),
          tarotHistory: JSON.stringify(history),
          tarotCount: state.tarotCount + 1,
          mood: clamp(state.mood + 2, 0),
        },
        {
          key: `tarot_${today}`,
          speaker: "喜多郁代",
          zh: `占卜結果出爐！${cardNames}。${reading.kitaLine}`,
          ja: "",
        },
      );
      state = await save(ctx, state);
      await addLog(ctx, "tarot", `塔羅占卜（${"★".repeat(reading.stars)}${"☆".repeat(5 - reading.stars)}）：${cardNames}`);
      ctx.invalidateQueries();
      return toRoom(ctx, state, { tarotFresh: true });
    },
  }),

  playSlots: defineAction({
    description:
      "結束樂團老虎機（轉蛋下一行的「老虎機」按鈕）：3轉輪×3列、5條賠付線（上/中/下/斜×2），圖案為7/喜多/小孤獨/虹夏/涼/吉他/貝斯/鼓棒/麥克風/星星與淡紫音符空白格（不賠付），鼓棒與星星兩連也有小獎（小役）。下注與房間金幣連動（5/10/25/50/100金幣，金幣不足會提示、輸光不負債）；3把以上吉他散布觸發8次免費旋轉（獎金×2、再觸發+5），免費旋轉期間下注0自動使用。總勝率約14.8%（每轉中獎率，2026-12-13 先由約3.7%加倍到約7.4%、再加倍到約14.8%，獎金賠率不變，新增命中主要來自鼓棒/星星小役兩連，免費旋轉觸發略降）、長期還原率約94.5%（不破100%、無法刷錢）的娛樂賠率，大獎賠率較高（777×777、喜多三連×350）；中獎加喜多的心情與精神，未中獎一次心情隨機扣1~10（結果會顯示扣減數字）。",
    request: z.object({ bet: z.number().int().min(0).max(100) }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      const casino: CasinoState = parseCasino(state.casinoState);
      const free = casino.freeSpins > 0;
      const bet = free ? casino.freeBet : args.bet;
      if (!free) {
        if (!(SLOT_BETS as readonly number[]).includes(bet)) {
          throw new Error("下注金額要選 5、10、25、50 或 100 金幣喔！");
        }
        if (state.coins < bet) {
          throw new Error(`金幣不夠啦（目前 ${state.coins} 枚），先和喜多互動賺一點金幣再來玩吧！`);
        }
      }
      const outcome = spinSlot(bet / 5, free ? 2 : 1);
      const freeSpinsWon = outcome.guitars >= 3 ? (free ? 5 : 8) : 0;
      casino.freeSpins = Math.max(0, casino.freeSpins - (free ? 1 : 0)) + freeSpinsWon;
      casino.freeBet = casino.freeSpins > 0 ? bet : 0;
      const net = outcome.win - (free ? 0 : bet);
      const big = outcome.jackpot777 || outcome.win >= bet * 20;
      // 未中 (no payout and no free-spin trigger) → 心情 -1~10 random.
      const slotMiss = outcome.win === 0 && freeSpinsWon === 0;
      const delta = freeSpinsWon > 0 && !big
        ? { mood: 5, energy: 2 }
        : casinoMoodEnergy(net, bet, big, slotMiss, outcome.win);
      const line = outcome.jackpot777 || big
        ? pick(SLOT_LINES_BIG)
        : freeSpinsWon > 0
          ? pick(SLOT_LINES_FREE)
          : outcome.win > 0
            ? pick(SLOT_LINES_WIN)
            : pick(SLOT_LINES_LOSE);
      state = say(
        {
          ...state,
          coins: state.coins - (free ? 0 : bet),
          slotCount: state.slotCount + 1,
          slotWins: state.slotWins + (outcome.win > 0 ? 1 : 0),
          slotWagered: state.slotWagered + (free ? 0 : bet),
          slotPaid: state.slotPaid + outcome.win,
          casinoState: JSON.stringify(casino),
          mood: clamp(state.mood + delta.mood, 0),
          energy: clamp(state.energy + delta.energy, 0),
        },
        { key: "slot", speaker: "喜多郁代", zh: line, ja: "" },
      );
      let coinGain = 0;
      if (outcome.win > 0) [state, coinGain] = earnCoins(state, outcome.win);
      state = bumpTask(state, "slot");
      state = await save(ctx, state);
      await addLog(ctx, "slot",
        `老虎機${free ? "免費旋轉" : `下注 ${bet} 金幣`}：${outcome.jackpot777 ? "777 大獎！" : outcome.win > 0 ? `中獎 +${outcome.win} 金幣` : "未中獎"}${freeSpinsWon > 0 ? `，免費旋轉 +${freeSpinsWon}` : ""}，心情 ${delta.mood >= 0 ? "+" : ""}${delta.mood}`);
      ctx.invalidateQueries();
      return toRoom(ctx, state, {
        coinGain,
        slotResult: {
          bet, free,
          grid: outcome.grid,
          winLines: outcome.winLines,
          win: outcome.win, net, guitars: outcome.guitars,
          jackpot777: outcome.jackpot777, reach: outcome.reach,
          freeSpinsWon, freeSpinsLeft: casino.freeSpins,
          moodDelta: delta.mood, energyDelta: delta.energy, line,
        },
      });
    },
  }),

  buyScratch: defineAction({
    description:
      "買一張刮刮樂（轉蛋下一行的「刮刮樂」按鈕，老虎機旁）：每張 10 金幣（與房間金幣連動，金幣不足會提示、輸光不負債），五種票面各有不同玩法（2026-12-14 改版，封面同步重新設計；規則只寫在這裡，畫面不放規則小字）：結束樂團＝刮出團員頭像、集齊四人中獎（未中票只差一人）；演唱會之夜＝3×3 螢光棒、同色連成一直線中獎；海線夕陽＝9 個貝殼、找到 3 個相同圖案中獎；奇幻冒險＝6 個寶箱、金幣寶箱金額加總派彩，但刮到陷阱寶箱全部沒收（未中票必藏一個陷阱）；溫泉旅行＝2 個幸運號碼對 6 顆溫泉蛋號碼、對中蛋的獎金加總。獎金分級五種相同：10/20/40/100/200/500/1,000/頭獎 2,000 金幣，中獎率約 42.4%、頭獎機率約 1/2,500、長期還原率約 93%（與改版前完全相同）。買票先扣 10 金幣並保存待刮票面，離開房間再回來可繼續刮；刮開結算用 revealScratch。已有待刮票時重複呼叫不會重複扣款，改版前買的舊票維持原票面結算。",
    request: z.object({
      theme: z.enum(["band", "concert", "coast", "fantasy", "onsen"]).optional(),
    }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      const casino: CasinoState = parseCasino(state.casinoState);
      if (casino.scratch) {
        // Already holding an unscratched ticket: never double-charge.
        state = await save(ctx, state);
        ctx.invalidateQueries();
        return toRoom(ctx, state);
      }
      if (state.coins < SCRATCH_PRICE) {
        throw new Error(`金幣不夠啦（目前 ${state.coins} 枚），刮刮樂一張 ${SCRATCH_PRICE} 金幣，先和喜多互動賺一點金幣再來買吧！`);
      }
      const ticket = drawScratchTicket(args.theme ?? "band");
      casino.scratch = ticket;
      const themeName = SCRATCH_THEMES.find((t) => t.id === ticket.theme || (ticket.theme === "xian" && t.id === "fantasy"))?.name ?? ticket.theme;
      state = say(
        {
          ...state,
          coins: state.coins - SCRATCH_PRICE,
          scratchCount: state.scratchCount + 1,
          scratchWagered: state.scratchWagered + SCRATCH_PRICE,
          casinoState: JSON.stringify(casino),
        },
        {
          key: "scratch_buy", speaker: "喜多郁代",
          zh: `「${themeName}」刮刮樂買好啦！用手指慢慢刮開塗層，看看下面藏了什麼✨`,
          ja: "",
        },
      );
      state = await save(ctx, state);
      await addLog(ctx, "scratch", `買了一張「${themeName}」刮刮樂（${SCRATCH_PRICE} 金幣）`);
      ctx.invalidateQueries();
      return toRoom(ctx, state);
    },
  }),

  revealScratch: defineAction({
    description:
      "刮開結算待刮的刮刮樂：塗層刮開（手指刮除過半自動結算，或一鍵刮開）後呼叫，依該票玩法判定派彩到房間金幣（集齊四人／螢光棒連線／三個相同貝殼得票面獎金；寶箱金幣加總、刮到陷阱沒收；溫泉蛋對中號碼獎金加總；改版前舊票依原四遊戲區×倍數結算）。中大獎（200 金幣以上）有四人點陣小人跳舞慶祝；中獎加喜多的心情與精神，沒中心情一次隨機扣 1~10（結果會顯示扣減數字）。沒有待刮票時會提示先買一張。",
    request: z.object({}),
    response: roomResponse,
    async handler(ctx): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      const casino: CasinoState = parseCasino(state.casinoState);
      const ticket = casino.scratch;
      if (!ticket) {
        throw new Error("還沒有待刮的刮刮樂喔，先買一張再刮吧！");
      }
      casino.scratch = null;
      // Thresholds scale with the price this ticket was bought at, so
      // a pending 50-coin ticket from before the reprice still
      // settles (and celebrates) under its own prize scale.
      const ticketPrice = ticket.price ?? 50;
      const net = ticket.payout - ticketPrice;
      const big = ticket.payout >= ticketPrice * 20;
      const jackpot = ticket.payout >= ticketPrice * 200;
      const delta = casinoMoodEnergy(
        net, ticketPrice, big, ticket.payout === 0, ticket.payout,
      );
      const line = jackpot
        ? pick(SCRATCH_LINES_JACKPOT)
        : big
          ? pick(SCRATCH_LINES_BIG)
          : ticket.payout > 0
            ? pick(SCRATCH_LINES_WIN)
            : pick(SCRATCH_LINES_LOSE);
      const themeName = SCRATCH_THEMES.find((t) => t.id === ticket.theme || (ticket.theme === "xian" && t.id === "fantasy"))?.name ?? ticket.theme;
      state = say(
        {
          ...state,
          scratchWins: state.scratchWins + (ticket.payout > 0 ? 1 : 0),
          scratchJackpots: state.scratchJackpots + (ticket.payout >= ticketPrice * 100 ? 1 : 0),
          scratchPaid: state.scratchPaid + ticket.payout,
          casinoState: JSON.stringify(casino),
          mood: clamp(state.mood + delta.mood, 0),
          energy: clamp(state.energy + delta.energy, 0),
        },
        { key: "scratch", speaker: "喜多郁代", zh: line, ja: "" },
      );
      let coinGain = 0;
      if (ticket.payout > 0) [state, coinGain] = earnCoins(state, ticket.payout);
      state = bumpTask(state, "scratch");
      state = await save(ctx, state);
      await addLog(ctx, "scratch",
        `刮開「${themeName}」刮刮樂：${ticket.payout > 0 ? `中獎 +${ticket.payout} 金幣${ticket.multiplier > 1 ? `（基礎 ${ticket.basePrize} ×${ticket.multiplier}）` : ""}` : "未中獎"}，心情 ${delta.mood >= 0 ? "+" : ""}${delta.mood}`);
      ctx.invalidateQueries();
      return toRoom(ctx, state, {
        coinGain,
        scratchResult: {
          theme: ticket.theme, payout: ticket.payout,
          basePrize: ticket.basePrize, multiplier: ticket.multiplier, net,
          wins: ticket.wins,
          moodDelta: delta.mood, energyDelta: delta.energy, line,
          big, jackpot,
        },
      });
    },
  }),

  finishRhythm: defineAction({
    description:
      "練團室節奏遊戲結算（刮刮樂右邊的「練團室」按鈕）：四軌落下音符，單點／連點／雙押（長按與滑鍵都沒有，開場無倒數、直接配合音樂開始），判定只有 PERFECT／GOOD／MISS，不計分只看 COMBO，只有 MISS 斷連。全接 FULL COMBO（歌曲清單綠色 FC 徽章）、全 PERFECT 顯示 ALL PERFECT（紅色 AP 徽章）。2026-12-18 起有兩個難度，練團室標題列右側可切換「普通／困難」並記住上次選擇：困難基準每分鐘約 250 打點、普通約 100 打點（依歌曲長度、-10%～+20% 內，慢歌困難也約 250）；62 首都有兩個難度，以後新增的歌曲也一次做兩個難度（普通約 100、困難約 250、四分＋八分＋十六分音符無三十二分、長連打頻率高、無長按、響度統一約 -8.5 LUFS）。FC／AP 徽章、最佳 COMBO、打過次數兩難度分開記錄；每首歌普通和困難首次過關各獎勵 100 金幣＋100 鑽石、各自只發一次（舊的困難紀錄與已領獎勵保留、不重領）。另外每次結算打出 FULL COMBO 隨機加吉他 5~20、ALL PERFECT 隨機加吉他 15~30（AP 只套 15~30、不疊加 FC，每次達成都給、兩難度皆適用，吉他上限 9,999，結算畫面顯示實際增加量）。目前歌曲共 62 首（歌曲清單結束樂團固定最上面、其餘同演唱者放一起），譜面照拍子走、變速段照各段拍子（2026-12-21 全曲改回四分＋八分＋十六分音符、無三十二分，可長連打／雙押／反拍：困難多段長連打、普通六連小串；困難 249.9～250.2、普通 99.9～100.1 打點/分，慢歌困難也回到約 250）。各首音符數（困難／普通）：青春情結 854／342、小小海洋 933／373、吉他,孤獨與藍色星球 954／382、有什麼不好 946／378、那個樂團 892／357、孤身一人的東京 967／387、若能化為星座 1075／430、破音!! 850／340、秘密基地 967／387、紛亂嘈雜 1104／442、追憶 1150／460、唱不出情歌 788／315、絕不會忘記 929／372、翻轉岩石,晨光灑落你身 1133／453、INMU KING 1029／412、在混亂中迷失 942／377、蹦蹦跳跳 858／343、正要清醒 912／365、讓我聽見 946／378、昏厥 696／278、麻木感 775／310、新界 1117／447、RATATATA 896／358、PA PA YA!! 975／390、狐狸假面 1025／410、抗爭之路 2108／843、甩頭狂熱者 1050／420、失真 771／308、光與黑暗 996／398（前七首 BABYMETAL，2026-12-18 新增）、如今的我們 1138／455、甜心黑豹+龍族 1183／473、精彩衝刺 1225／490、我們的LIVE 1346／538、孤獨的天堂 1146／458、雪色光暈 758／303（後六首 μ's+Awoki，2026-12-20 新增）、怪物 867／347、祝福 825／330、群青 1092／437、三原色 942／377、勇者 850／340、或許 1096／438、亡靈 775／310、偶像 942／377、幽靈東京 871／348、飛天 767／307（後十首 YOASOBI，2026-12-23 新增）、腦漿炸裂女孩 833／333、太陽系迪斯可 875／350、砂之惑星 1071／428、千本櫻 1046／418、外星人外星人 775／310、洛基 962／385（後六首 初音+Re:ply，2026-12-30 新增）、夏露露 975／390、幽靈守則 896／358、破壞現狀 379／152、新寶島 1267／507、unravel 971／388、前前前世 1179／472（後六首 Re:ply+翻唱，2026-12-30 新增）、幽靈戰船 1146／458、III 808／323、寶鐘海賊團 458／183、美少女無罪 912／365、Unison 1025／410（後五首 寶鐘瑪琳，2026-12-30 新增）。歌曲清單只顯示歌名＋演唱者（徽章照目前選的難度顯示）。",
    request: z.object({
      songId: z.string().min(1).max(64),
      // Difficulty played (2026-12-18); defaulted so a client from
      // before the split still settles as the 困難 chart it played.
      difficulty: z.enum(["normal", "hard"]).default("hard"),
      perfect: z.number().int().min(0).max(100000),
      good: z.number().int().min(0).max(100000),
      miss: z.number().int().min(0).max(100000),
      maxCombo: z.number().int().min(0).max(100000),
    }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      const song = RHYTHM_SONGS.find((s) => s.id === args.songId);
      if (!song) throw new Error("這首歌不在練團室的歌曲清單裡喔！");
      if (
        args.perfect + args.good + args.miss !==
        rhythmNoteCount(song, args.difficulty)
      ) {
        throw new Error("演奏紀錄對不起來，再打一次試試看吧！");
      }
      if (args.maxCombo > args.perfect + args.good) {
        throw new Error("演奏紀錄對不起來，再打一次試試看吧！");
      }
      const fc = args.miss === 0;
      const ap = fc && args.good === 0;
      const records = parseRhythmRecords(state.rhythmRecords);
      // Per-difficulty record (2026-12-18): 困難 keeps the legacy
      // bare-song-id key, 普通 its own — first-clear reward and
      // badges are separate, neither re-pays the other.
      const recordKey = rhythmRecordKey(song.id, args.difficulty);
      const prev = records[recordKey] ?? {
        cleared: false, fc: false, ap: false,
        bestCombo: 0, plays: 0, rewardClaimed: false,
      };
      const firstClear = !prev.rewardClaimed;
      const rewardCoins = firstClear ? RHYTHM_FIRST_CLEAR_COINS : 0;
      const rewardDiamonds = firstClear ? RHYTHM_FIRST_CLEAR_DIAMONDS : 0;
      records[recordKey] = {
        cleared: true,
        fc: prev.fc || fc,
        ap: prev.ap || ap,
        bestCombo: Math.max(prev.bestCombo, args.maxCombo),
        plays: prev.plays + 1,
        rewardClaimed: true,
      };
      state = { ...state, rhythmRecords: JSON.stringify(records) };
      if (rewardCoins > 0) [state] = earnCoins(state, rewardCoins);
      if (rewardDiamonds > 0)
        state = { ...state, diamonds: state.diamonds + rewardDiamonds };
      // FC/AP 吉他 bonus (2026-12-15): every qualifying settlement
      // pays, AP's 15~30 replaces FC's 5~20 (never stacked), and
      // the gain is trimmed to the 9,999 cap inside the helper.
      const guitarGain = rhythmGuitarGain(fc, ap, state.guitarStat, STAT_CAP);
      if (guitarGain > 0)
        state = { ...state, guitarStat: state.guitarStat + guitarGain };
      state = bumpTask(state, "rhythm");
      state = await save(ctx, state);
      const difficultyLabel = args.difficulty === "normal" ? "普通" : "困難";
      await addLog(
        ctx,
        "rhythm",
        ap
          ? `練團室《${song.title}》${difficultyLabel} ALL PERFECT！${args.maxCombo} COMBO，吉他 +${guitarGain}`
          : fc
            ? `練團室《${song.title}》${difficultyLabel} FULL COMBO！${args.maxCombo} COMBO，吉他 +${guitarGain}`
            : `練團室《${song.title}》${difficultyLabel}過關，MAX ${args.maxCombo} COMBO`,
      );
      ctx.invalidateQueries();
      return toRoom(ctx, state, {
        coinGain: rewardCoins,
        rhythmResult: {
          songId: song.id, title: song.title,
          difficulty: args.difficulty,
          perfect: args.perfect, good: args.good, miss: args.miss,
          maxCombo: args.maxCombo, fc, ap, firstClear,
          rewardCoins, rewardDiamonds, guitarGain,
        },
      });
    },
  }),
  startMahjong: defineAction({
    description:
      "日麻館開局（刮刮樂右邊的「日麻館」按鈕，四個團員打日本麻將東風戰，四人中選一位操作、其他三人 AI，依日本麻將一般規則：吃碰槓、立直、振聽、寶牌、役種與符點計算、流局聽牌罰符、連莊本場供託都有）：開始一場扣 100 金幣（選人畫面顯示「入場100金幣」），金幣不足不能開局。中途關閉或離開未打完，入場費不退、也不發名次獎勵；再開新場會再扣一次入場費。打完一場東風戰（飛人提前結束或東4結束）依所選角色最終順位結算：第一名 +250 金幣、第二名 +150、第三名 +50、最後一名 +1，只發一次。",
    request: z.object({
      character: z.number().int().min(0).max(3),
    }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      const matchId =
        `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      const started = startMahjongMatch(
        parseMahjongState(state.mahjongState),
        state.coins,
        args.character,
        matchId,
        new Date().toISOString(),
      );
      if (!started.ok) throw new Error("金幣不足");
      state = {
        ...state,
        coins: started.coins,
        mahjongState: JSON.stringify(started.state),
      };
      state = await save(ctx, state);
      await addLog(
        ctx,
        "mahjong",
        `日麻館入場 -${MAHJONG_ENTRY_FEE} 金幣（操作${MAHJONG_CHARACTERS[args.character]}）`,
      );
      ctx.invalidateQueries();
      return toRoom(ctx, state, {
        mahjongStart: {
          matchId,
          character: args.character,
          entryFee: MAHJONG_ENTRY_FEE,
        },
      });
    },
  }),
  finishMahjong: defineAction({
    description:
      "日麻館東風戰結算：打完整場（飛人提前結束或東4結束）後，依所選角色最終順位發金幣——第一名 +250、第二名 +150、第三名 +50、最後一名 +1，計入房間金幣餘額與今日金幣。只發一次：同一場重複結算（結算畫面重進或重新整理）不會重複入帳。未打完中途離開不結算、入場費不退。",
    request: z.object({
      matchId: z.string().min(1).max(64),
      rank: z.number().int().min(1).max(4),
    }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      const done = finishMahjongMatch(
        parseMahjongState(state.mahjongState),
        args.matchId,
        args.rank,
      );
      if (done.kind === "unknown") throw new Error("這場對局已經結束了");
      if (done.kind === "already") {
        // Repeat finish of an already-paid match: report the
        // original settlement, credit nothing again.
        return toRoom(ctx, state, {
          mahjongResult: {
            matchId: args.matchId,
            character: done.character,
            rank: done.rank,
            reward: done.reward,
            alreadySettled: true,
          },
        });
      }
      state = { ...state, mahjongState: JSON.stringify(done.state) };
      let coinGain = 0;
      if (done.reward > 0) [state, coinGain] = earnCoins(state, done.reward);
      state = await save(ctx, state);
      await addLog(
        ctx,
        "mahjong",
        `日麻館終局第${done.rank}名（操作${MAHJONG_CHARACTERS[done.character]}），+${done.reward} 金幣`,
      );
      ctx.invalidateQueries();
      return toRoom(ctx, state, {
        coinGain,
        mahjongResult: {
          matchId: args.matchId,
          character: done.character,
          rank: done.rank,
          reward: done.reward,
          alreadySettled: false,
        },
      });
    },
  }),
  dealBlackjack: defineAction({
    description:
      "黑傑克開局下注發牌（第二排第一個「黑傑克」按鈕，2027-01-02 新增）：21點，押房間金幣10/20/50/100（金幣不足會提示、輸光不負債），每局新洗一副52張牌（不能算牌）。玩家與莊家各兩張、莊家一張暗牌（暗牌與牌堆只在伺服器，畫面只看得到莊家明牌）；開局玩家黑傑克（A+10/J/Q/K）直接結算賠1.5倍（押100回250），莊家黑傑克玩家輸押注，雙方黑傑克平手退押注。之後用 actBlackjack 要牌/停牌/雙倍下注：莊家17點停牌（軟17也停），雙倍下注限前兩張牌、再押同額只補一張。進行中的一局會保存，離開再回來繼續同一局、不能重抽換牌；已有進行中的局時不能開新局。長期投報為負（模擬：基本策略還原率約99.5%、亂打約94%，無穩賺）；贏了加喜多心情與精神，輸了心情一次隨機扣1~10（結果會顯示數字）。",
    request: z.object({ bet: z.number().int().min(0).max(100) }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      const poker = parsePokerState(state.pokerState);
      if (poker.bj.hand) {
        throw new Error("上一局黑傑克還沒打完喔，先把這局打完再開新局吧！");
      }
      if (!(POKER_BETS as readonly number[]).includes(args.bet)) {
        throw new Error("下注金額要選 10、20、50 或 100 金幣喔！");
      }
      if (state.coins < args.bet) {
        throw new Error(`金幣不夠啦（目前 ${state.coins} 枚），先和喜多互動賺一點金幣再來玩吧！`);
      }
      const { hand, settled } = dealBlackjack(args.bet);
      poker.bj.hand = hand;
      state = { ...state, coins: state.coins - args.bet, pokerState: JSON.stringify(poker) };
      if (settled) {
        const done = settleBlackjackInto(state, poker, settled);
        state = await save(ctx, done.state);
        await addLog(ctx, "blackjack",
          `黑傑克下注 ${settled.totalBet} 金幣：${settled.outcome === "blackjack" ? "黑傑克！" : settled.outcome === "push" ? "平手" : "莊家黑傑克"}，${settled.net >= 0 ? "+" : ""}${settled.net} 金幣`);
        ctx.invalidateQueries();
        return toRoom(ctx, state, { coinGain: done.coinGain, blackjackResult: done.result });
      }
      state = say(
        state,
        { key: "blackjack_deal", speaker: "喜多郁代", zh: "發牌啦！要牌還是停牌，{name}決定🎵", ja: "" },
      );
      state = await save(ctx, state);
      await addLog(ctx, "blackjack", `黑傑克下注 ${args.bet} 金幣開局`);
      ctx.invalidateQueries();
      return toRoom(ctx, state);
    },
  }),

  actBlackjack: defineAction({
    description:
      "黑傑克進行中的一局操作：hit 要牌（補一張，爆牌輸押注、剛好21點自動停牌結算）、stand 停牌（莊家補牌到17點停、比大小，贏回押注兩倍、平手退押注、輸了押注沒收）、double 雙倍下注（限前兩張牌，再押同額金幣、只補一張就結算，金幣不足不能雙倍）。莊家17點停牌含軟17；玩家黑傑克在發牌時已用賠1.5倍結算、不會走到這裡。結算只發一次（結算後這一局清除），沒有進行中的局會提示先下注開局。",
    request: z.object({ move: z.enum(["hit", "stand", "double"]) }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      const poker = parsePokerState(state.pokerState);
      const hand = poker.bj.hand;
      if (!hand) {
        throw new Error("還沒有進行中的黑傑克喔，先下注開一局吧！");
      }
      if (args.move === "double") {
        if (hand.player.length !== 2 || hand.doubled) {
          throw new Error("只有前兩張牌的時候可以雙倍下注喔！");
        }
        if (state.coins < hand.bet) {
          throw new Error(`金幣不夠雙倍下注啦（目前 ${state.coins} 枚，還需要 ${hand.bet} 枚），要牌或停牌吧！`);
        }
        state = { ...state, coins: state.coins - hand.bet };
      }
      const { hand: nextHand, settled } = actBlackjack(hand, args.move);
      poker.bj.hand = nextHand;
      state = { ...state, pokerState: JSON.stringify(poker) };
      if (!settled) {
        state = await save(ctx, state);
        ctx.invalidateQueries();
        return toRoom(ctx, state);
      }
      const done = settleBlackjackInto(state, poker, settled);
      state = await save(ctx, done.state);
      const outcomeText = settled.outcome === "bust"
        ? `爆牌（${settled.playerTotal}點）`
        : settled.outcome === "dealerBust"
          ? `莊家爆牌（${settled.dealerTotal}點）`
          : settled.outcome === "push"
            ? `平手（${settled.playerTotal}點）`
            : settled.net > 0
              ? `贏了（${settled.playerTotal}對${settled.dealerTotal}點）`
              : `輸了（${settled.playerTotal}對${settled.dealerTotal}點）`;
      await addLog(ctx, "blackjack",
        `黑傑克${settled.doubled ? "雙倍下注" : ""}押 ${settled.totalBet} 金幣：${outcomeText}，${settled.net >= 0 ? "+" : ""}${settled.net} 金幣，心情 ${done.result.moodDelta >= 0 ? "+" : ""}${done.result.moodDelta}`);
      ctx.invalidateQueries();
      return toRoom(ctx, state, { coinGain: done.coinGain, blackjackResult: done.result });
    },
  }),

  startRedPoint: defineAction({
    description:
      "撿紅點開局（第二排第二個「撿紅點」按鈕）：台灣規則，對手每場隨機是結束樂團四人之一（喜多郁代／後藤一里／伊地知虹夏／山田涼，畫面顯示名字與頭像）。不押注、入場不扣金幣。52張牌雙方各12張手牌、桌面4張明牌、牌堆24張，玩家先出。用 playRedPoint 出牌：手牌跟桌面一張湊成10（A=1…9）或10/J/Q/K配同樣的牌就能把兩張撿走，湊不到就把牌放到桌面；出完牌再翻牌堆一張，能配就自動撿走紅點最高的那張、不能配就放到桌面，然後換對手出牌翻牌。紅點計分：紅A 20分、紅K/Q/J/10各10分、紅9~2依點數、黑牌0分。結算：紅點比對手多算贏、金幣+50；輸或平手金幣不加不減。每打完一場不管輸贏都加對手好感度5點、贏了加15點（封頂LV99，結果顯示實際增加量）。進行中的一局會保存（含對手是誰），離開再回來繼續；已有進行中的局時不能開新局。對手手牌與牌堆只在伺服器，畫面只看得到張數。",
    request: z.object({}),
    response: roomResponse,
    async handler(ctx): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      const poker = parsePokerState(state.pokerState);
      if (poker.rp.game) {
        throw new Error("上一局撿紅點還沒打完喔，先把這局打完再開新局吧！");
      }
      const game = dealRedPoint();
      poker.rp.game = game;
      const oppName = RP_OPPONENT_NAMES[game.opponent];
      state = say(
        { ...state, pokerState: JSON.stringify(poker) },
        {
          key: "redpoint_start",
          speaker: oppName,
          zh: `${RP_OPPONENT_SHORT[game.opponent]}來當對手！撿紅點開始，紅A有20分，{name}先出牌🎵`,
          ja: "",
        },
      );
      state = await save(ctx, state);
      await addLog(ctx, "redpoint", `撿紅點開局（對手：${oppName}，不押注）`);
      ctx.invalidateQueries();
      return toRoom(ctx, state);
    },
  }),

  playRedPoint: defineAction({
    description:
      "撿紅點出牌：card 是手牌的牌 id（0~51），target 是要撿的桌面牌 id（點數相加等於10，或10/J/Q/K配同樣的牌），湊不到或想保留時 target 傳 null 把牌放到桌面。出牌後自動翻牌堆一張（能配自動撿紅點最高的那張），接著對手AI（結束樂團四人隨機一位）出牌翻牌，redpointEvents 回傳這一輪雙方動作。雙方手牌打完結算：紅點比對手多算贏、金幣+50，輸或平手金幣不加不減；不管輸贏都加對手好感度（贏+15點、輸或平手+5點，封頂LV99），結算只發一次。牌不在手牌、桌面沒這張或湊不起來會提示且不扣任何東西。",
    request: z.object({
      card: z.number().int().min(0).max(51),
      target: z.number().int().min(0).max(51).nullable(),
    }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      const poker = parsePokerState(state.pokerState);
      const game = poker.rp.game;
      if (!game) {
        throw new Error("還沒有進行中的撿紅點喔，先開一局吧！");
      }
      const { game: nextGame, events, settled } = playRedPoint(game, args.card, args.target);
      poker.rp.game = nextGame;
      state = { ...state, pokerState: JSON.stringify(poker) };
      if (!settled) {
        state = await save(ctx, state);
        ctx.invalidateQueries();
        return toRoom(ctx, state, { redpointEvents: events });
      }
      const done = settleRedPointInto(state, poker, settled);
      let newAchievements: string[] = [];
      [state, newAchievements] = checkAchievements(done.state);
      state = await save(ctx, state);
      const outcomeText = settled.outcome === "win"
        ? "贏了" : settled.outcome === "draw" ? "平手" : "輸了";
      await addLog(ctx, "redpoint",
        `撿紅點對${done.result.opponentName}：紅點 ${settled.playerPoints} 對 ${settled.aiPoints}，${outcomeText}，金幣 +${settled.coinReward}${settled.legacyRefund > 0 ? `（舊局押注退回 ${settled.legacyRefund}）` : ""}，${done.result.opponentName}好感 +${done.result.affectionGain}點`);
      ctx.invalidateQueries();
      return toRoom(ctx, state, {
        coinGain: done.coinGain,
        newAchievements,
        redpointEvents: events,
        redpointResult: done.result,
      });
    },
  }),

  finishRhythm: defineAction({
    description:
      "練團室節奏遊戲結算（刮刮樂右邊的「練團室」按鈕）：四軌落下音符，單點／連點／雙押（長按與滑鍵都沒有，開場無倒數、直接配合音樂開始），判定只有 PERFECT／GOOD／MISS，不計分只看 COMBO，只有 MISS 斷連。全接 FULL COMBO（歌曲清單綠色 FC 徽章）、全 PERFECT 顯示 ALL PERFECT（紅色 AP 徽章）。2026-12-18 起有兩個難度，練團室標題列右側可切換「普通／困難」並記住上次選擇：困難基準每分鐘約 250 打點、普通約 100 打點（依歌曲長度、-10%～+20% 內，慢歌困難也約 250）；62 首都有兩個難度，以後新增的歌曲也一次做兩個難度（普通約 100、困難約 250、四分＋八分＋十六分音符無三十二分、長連打頻率高、無長按、響度統一約 -8.5 LUFS）。FC／AP 徽章、最佳 COMBO、打過次數兩難度分開記錄；每首歌普通和困難首次過關各獎勵 100 金幣＋100 鑽石、各自只發一次（舊的困難紀錄與已領獎勵保留、不重領）。另外每次結算打出 FULL COMBO 隨機加吉他 5~20、ALL PERFECT 隨機加吉他 15~30（AP 只套 15~30、不疊加 FC，每次達成都給、兩難度皆適用，吉他上限 9,999，結算畫面顯示實際增加量）。目前歌曲共 62 首（歌曲清單結束樂團固定最上面、其餘同演唱者放一起），譜面照拍子走、變速段照各段拍子（2026-12-21 全曲改回四分＋八分＋十六分音符、無三十二分，可長連打／雙押／反拍：困難多段長連打、普通六連小串；困難 249.9～250.2、普通 99.9～100.1 打點/分，慢歌困難也回到約 250）。各首音符數（困難／普通）：青春情結 854／342、小小海洋 933／373、吉他,孤獨與藍色星球 954／382、有什麼不好 946／378、那個樂團 892／357、孤身一人的東京 967／387、若能化為星座 1075／430、破音!! 850／340、秘密基地 967／387、紛亂嘈雜 1104／442、追憶 1150／460、唱不出情歌 788／315、絕不會忘記 929／372、翻轉岩石,晨光灑落你身 1133／453、INMU KING 1029／412、在混亂中迷失 942／377、蹦蹦跳跳 858／343、正要清醒 912／365、讓我聽見 946／378、昏厥 696／278、麻木感 775／310、新界 1117／447、RATATATA 896／358、PA PA YA!! 975／390、狐狸假面 1025／410、抗爭之路 2108／843、甩頭狂熱者 1050／420、失真 771／308、光與黑暗 996／398（前七首 BABYMETAL，2026-12-18 新增）、如今的我們 1138／455、甜心黑豹+龍族 1183／473、精彩衝刺 1225／490、我們的LIVE 1346／538、孤獨的天堂 1146／458、雪色光暈 758／303（後六首 μ's+Awoki，2026-12-20 新增）、怪物 867／347、祝福 825／330、群青 1092／437、三原色 942／377、勇者 850／340、或許 1096／438、亡靈 775／310、偶像 942／377、幽靈東京 871／348、飛天 767／307（後十首 YOASOBI，2026-12-23 新增）、腦漿炸裂女孩 833／333、太陽系迪斯可 875／350、砂之惑星 1071／428、千本櫻 1046／418、外星人外星人 775／310、洛基 962／385（後六首 初音+Re:ply，2026-12-30 新增）、夏露露 975／390、幽靈守則 896／358、破壞現狀 379／152、新寶島 1267／507、unravel 971／388、前前前世 1179／472（後六首 Re:ply+翻唱，2026-12-30 新增）、幽靈戰船 1146／458、III 808／323、寶鐘海賊團 458／183、美少女無罪 912／365、Unison 1025／410（後五首 寶鐘瑪琳，2026-12-30 新增）。歌曲清單只顯示歌名＋演唱者（徽章照目前選的難度顯示）。",
    request: z.object({
      songId: z.string().min(1).max(64),
      // Difficulty played (2026-12-18); defaulted so a client from
      // before the split still settles as the 困難 chart it played.
      difficulty: z.enum(["normal", "hard"]).default("hard"),
      perfect: z.number().int().min(0).max(100000),
      good: z.number().int().min(0).max(100000),
      miss: z.number().int().min(0).max(100000),
      maxCombo: z.number().int().min(0).max(100000),
    }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      const song = RHYTHM_SONGS.find((s) => s.id === args.songId);
      if (!song) throw new Error("這首歌不在練團室的歌曲清單裡喔！");
      if (
        args.perfect + args.good + args.miss !==
        rhythmNoteCount(song, args.difficulty)
      ) {
        throw new Error("演奏紀錄對不起來，再打一次試試看吧！");
      }
      if (args.maxCombo > args.perfect + args.good) {
        throw new Error("演奏紀錄對不起來，再打一次試試看吧！");
      }
      const fc = args.miss === 0;
      const ap = fc && args.good === 0;
      const records = parseRhythmRecords(state.rhythmRecords);
      // Per-difficulty record (2026-12-18): 困難 keeps the legacy
      // bare-song-id key, 普通 its own — first-clear reward and
      // badges are separate, neither re-pays the other.
      const recordKey = rhythmRecordKey(song.id, args.difficulty);
      const prev = records[recordKey] ?? {
        cleared: false, fc: false, ap: false,
        bestCombo: 0, plays: 0, rewardClaimed: false,
      };
      const firstClear = !prev.rewardClaimed;
      const rewardCoins = firstClear ? RHYTHM_FIRST_CLEAR_COINS : 0;
      const rewardDiamonds = firstClear ? RHYTHM_FIRST_CLEAR_DIAMONDS : 0;
      records[recordKey] = {
        cleared: true,
        fc: prev.fc || fc,
        ap: prev.ap || ap,
        bestCombo: Math.max(prev.bestCombo, args.maxCombo),
        plays: prev.plays + 1,
        rewardClaimed: true,
      };
      state = { ...state, rhythmRecords: JSON.stringify(records) };
      if (rewardCoins > 0) [state] = earnCoins(state, rewardCoins);
      if (rewardDiamonds > 0)
        state = { ...state, diamonds: state.diamonds + rewardDiamonds };
      // FC/AP 吉他 bonus (2026-12-15): every qualifying settlement
      // pays, AP's 15~30 replaces FC's 5~20 (never stacked), and
      // the gain is trimmed to the 9,999 cap inside the helper.
      const guitarGain = rhythmGuitarGain(fc, ap, state.guitarStat, STAT_CAP);
      if (guitarGain > 0)
        state = { ...state, guitarStat: state.guitarStat + guitarGain };
      state = bumpTask(state, "rhythm");
      state = await save(ctx, state);
      const difficultyLabel = args.difficulty === "normal" ? "普通" : "困難";
      await addLog(
        ctx,
        "rhythm",
        ap
          ? `練團室《${song.title}》${difficultyLabel} ALL PERFECT！${args.maxCombo} COMBO，吉他 +${guitarGain}`
          : fc
            ? `練團室《${song.title}》${difficultyLabel} FULL COMBO！${args.maxCombo} COMBO，吉他 +${guitarGain}`
            : `練團室《${song.title}》${difficultyLabel}過關，MAX ${args.maxCombo} COMBO`,
      );
      ctx.invalidateQueries();
      return toRoom(ctx, state, {
        coinGain: rewardCoins,
        rhythmResult: {
          songId: song.id, title: song.title,
          difficulty: args.difficulty,
          perfect: args.perfect, good: args.good, miss: args.miss,
          maxCombo: args.maxCombo, fc, ap, firstClear,
          rewardCoins, rewardDiamonds, guitarGain,
        },
      });
    },
  }),
  startMahjong: defineAction({
    description:
      "日麻館開局（刮刮樂右邊的「日麻館」按鈕，四個團員打日本麻將東風戰，四人中選一位操作、其他三人 AI，依日本麻將一般規則：吃碰槓、立直、振聽、寶牌、役種與符點計算、流局聽牌罰符、連莊本場供託都有）：開始一場扣 100 金幣（選人畫面顯示「入場100金幣」），金幣不足不能開局。中途關閉或離開未打完，入場費不退、也不發名次獎勵；再開新場會再扣一次入場費。打完一場東風戰（飛人提前結束或東4結束）依所選角色最終順位結算：第一名 +250 金幣、第二名 +150、第三名 +50、最後一名 +1，只發一次。",
    request: z.object({
      character: z.number().int().min(0).max(3),
    }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      const matchId =
        `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      const started = startMahjongMatch(
        parseMahjongState(state.mahjongState),
        state.coins,
        args.character,
        matchId,
        new Date().toISOString(),
      );
      if (!started.ok) throw new Error("金幣不足");
      state = {
        ...state,
        coins: started.coins,
        mahjongState: JSON.stringify(started.state),
      };
      state = await save(ctx, state);
      await addLog(
        ctx,
        "mahjong",
        `日麻館入場 -${MAHJONG_ENTRY_FEE} 金幣（操作${MAHJONG_CHARACTERS[args.character]}）`,
      );
      ctx.invalidateQueries();
      return toRoom(ctx, state, {
        mahjongStart: {
          matchId,
          character: args.character,
          entryFee: MAHJONG_ENTRY_FEE,
        },
      });
    },
  }),
  finishMahjong: defineAction({
    description:
      "日麻館東風戰結算：打完整場（飛人提前結束或東4結束）後，依所選角色最終順位發金幣——第一名 +250、第二名 +150、第三名 +50、最後一名 +1，計入房間金幣餘額與今日金幣。只發一次：同一場重複結算（結算畫面重進或重新整理）不會重複入帳。未打完中途離開不結算、入場費不退。",
    request: z.object({
      matchId: z.string().min(1).max(64),
      rank: z.number().int().min(1).max(4),
    }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      const done = finishMahjongMatch(
        parseMahjongState(state.mahjongState),
        args.matchId,
        args.rank,
      );
      if (done.kind === "unknown") throw new Error("這場對局已經結束了");
      if (done.kind === "already") {
        // Repeat finish of an already-paid match: report the
        // original settlement, credit nothing again.
        return toRoom(ctx, state, {
          mahjongResult: {
            matchId: args.matchId,
            character: done.character,
            rank: done.rank,
            reward: done.reward,
            alreadySettled: true,
          },
        });
      }
      state = { ...state, mahjongState: JSON.stringify(done.state) };
      let coinGain = 0;
      if (done.reward > 0) [state, coinGain] = earnCoins(state, done.reward);
      state = await save(ctx, state);
      await addLog(
        ctx,
        "mahjong",
        `日麻館終局第${done.rank}名（操作${MAHJONG_CHARACTERS[done.character]}），+${done.reward} 金幣`,
      );
      ctx.invalidateQueries();
      return toRoom(ctx, state, {
        coinGain,
        mahjongResult: {
          matchId: args.matchId,
          character: done.character,
          rank: done.rank,
          reward: done.reward,
          alreadySettled: false,
        },
      });
    },
  }),
  adoptHorse: defineAction({
    description:
      "賽馬場領養小馬（老虎機下一行的「賽馬場」按鈕）：沒有馬時有三隻候選可選一隻領養——弱（成長型）100金幣、起始數值低但成長空間大；中（均衡型）200金幣；強（即戰力）300金幣、起始數值高但成長空間小。每隻名字、毛色、耐力/速度/場地起始值與潛力上限都不同（潛力總和有S/A/B/C/D資質評級），還各有隨機擅長的距離（短距離/中距離/長距離）與場地（草地/泥地）：合拍時能力加成（弱+5%/+4%、中+7%/+5%、強+9%/+6%），不合時扣減10~20%（距離差一級10~12%、差兩級16~20%、場地不合10~15%，總扣減封頂20%，強馬扣得最重）。每隻還有後追（越強越容易觸發，數值有顯示、不帶%符號）：比賽路程過半時，依機率觸發後半程速度翻倍，訓練可加點提升（見trainHorse）。三隻候選由伺服器產生並保存，重新整理不會重抽；領養後進入十回合養成，下一場賽事的距離與場地領養當下就公布，可照著配點。已有馬（養成中或出賽中）時不能再領養，要等牠跑滿十場榮譽退休或提前退休。",
    request: z.object({ foalId: z.string().min(1).max(80) }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      const hs = ensureHorseCards(parseHorseState(state.horseState)).state;
      if (hs.horse) throw new Error(`已經有馬「${hs.horse.name}」了，先把牠養大、出賽到退休再領養下一隻吧！`);
      const foal = hs.foals.find((f) => f.id === args.foalId);
      if (!foal) throw new Error("這隻小馬不在領養名單裡喔，重新打開賽馬場看看。");
      if (state.coins < foal.price) {
        throw new Error(`金幣不夠啦（目前 ${state.coins} 枚），領養「${foal.name}」要 ${foal.price} 金幣，先和喜多互動賺一點再來吧！`);
      }
      const horse: Horse = {
        ...foal,
        trainRound: 0, races: 0, wins: 0, top3: 0, prizeTotal: 0,
        rankHistory: [], adoptedAt: new Date().toISOString(),
      };
      const next: HorseState = ensureHorseCards({ ...hs, horse, foals: [], ownCard: null }).state;
      state = say(
        { ...state, coins: state.coins - foal.price, horseState: JSON.stringify(next) },
        { key: "horse", speaker: "喜多郁代", zh: `領養了小馬「${foal.name}」！接下來十回合好好訓練牠，耐力、速度、場地都要顧到喔🐴`, ja: "" },
      );
      state = await save(ctx, state);
      await addLog(ctx, "horse", `賽馬場領養小馬「${foal.name}」（${foal.price} 金幣），開始十回合養成`);
      ctx.invalidateQueries();
      return toRoom(ctx, state);
    },
  }),
  trainHorse: defineAction({
    description:
      "賽馬場訓練一回合：養成共十回合，每回合有2點可以分配到耐力/速度/場地/後追（點 + 分配、不能超過該項潛力上限、要用完2點，潛力空間不足時用完能用的就好；後追數值有顯示（不帶%符號）、上限為該馬的後追潛力，弱馬後追成長空間最大、強馬最小）。分配完會發生一個隨機事件，好壞各半：50%好事件（吃到好飼料耐力+、換新蹄鐵速度+、適應泥地場地+、後半程衝刺特訓後追+等，+2~5）、50%壞事件（扭傷速度-、吃壞肚子耐力-、怕水坑場地-、後半程提不起勁後追-等，-2~4），共97則不重複（含後追事件20則、好壞各半，後追增減顯示不帶%），事件文字與增減的數值一定對得起來。十回合養完就可以出賽；養成進度存檔保存，中途離開回來繼續。",
    request: z.object({
      stamina: z.number().int().min(0).max(2),
      speed: z.number().int().min(0).max(2),
      track: z.number().int().min(0).max(2),
      chase: z.number().int().min(0).max(2).default(0),
    }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      const hs = parseHorseState(state.horseState);
      const horse = hs.horse;
      if (!horse) throw new Error("還沒有馬喔，先領養一隻小馬再訓練吧！");
      if (horse.trainRound >= TRAIN_ROUNDS) throw new Error(`「${horse.name}」已經養成完成了，去賽馬場出賽吧！`);
      const alloc = { stamina: args.stamina, speed: args.speed, track: args.track, chase: args.chase };
      const headroom = {
        stamina: Math.max(0, horse.potential.stamina - horse.stats.stamina),
        speed: Math.max(0, horse.potential.speed - horse.stats.speed),
        track: Math.max(0, horse.potential.track - horse.stats.track),
      };
      for (const k of STAT_KEYS) {
        if (alloc[k] > headroom[k]) {
          throw new Error(`${STAT_LABEL[k]}已經到潛力上限了（${horse.potential[k]}），點數分給其他項目吧！`);
        }
      }
      const chaseHeadroomPoints = Math.floor(
        Math.max(0, horse.chasePotential - horse.chase) / CHASE_TRAIN_PCT,
      );
      if (alloc.chase > chaseHeadroomPoints) {
        throw new Error("後追已經到潛力上限了，點數分給其他項目吧！");
      }
      const totalHeadroom =
        headroom.stamina + headroom.speed + headroom.track + chaseHeadroomPoints;
      const spent = alloc.stamina + alloc.speed + alloc.track + alloc.chase;
      const required = Math.min(TRAIN_POINTS, totalHeadroom);
      if (spent !== required) {
        throw new Error(`這一回合要分配 ${required} 點（目前分配了 ${spent} 點），把點數用完再訓練喔！`);
      }
      let trained: Horse = {
        ...horse,
        stats: {
          stamina: horse.stats.stamina + alloc.stamina,
          speed: horse.stats.speed + alloc.speed,
          track: horse.stats.track + alloc.track,
        },
        chase: Math.min(
          horse.chasePotential,
          horse.chase + alloc.chase * CHASE_TRAIN_PCT,
        ),
        trainRound: horse.trainRound + 1,
      };
      const rolled = rollTrainEvent(Math.random, trained);
      trained = rolled.horse;
      let next: HorseState = { ...hs, horse: trained };
      next = ensureHorseCards(next).state;
      const done = trained.trainRound >= TRAIN_ROUNDS;
      state = say(
        { ...state, horseState: JSON.stringify(next) },
        {
          key: "horse", speaker: "喜多郁代",
          zh: done
            ? `「${trained.name}」十回合養成完成！可以去賽馬場出賽了，加油加油🐴✨`
            : rolled.event.text,
          ja: "",
        },
      );
      state = await save(ctx, state);
      await addLog(ctx, "horse",
        `訓練「${trained.name}」第${trained.trainRound}/${TRAIN_ROUNDS}回合（耐力+${alloc.stamina} 速度+${alloc.speed} 場地+${alloc.track} 後追+${alloc.chase}點）：${rolled.event.text}`);
      ctx.invalidateQueries();
      return toRoom(ctx, state, {
        horseTrainResult: {
          round: trained.trainRound, alloc, event: rolled.event, trainingDone: done,
        },
      });
    },
  }),
  retireHorse: defineAction({
    description:
      "賽馬場提前退休：讓目前的馬提前退休（養成中或未跑滿十場都可以），紀錄會留在退休名單（標記提前退休、只保留最新10筆），之後可以再領養新馬。跑滿十場的馬會自動榮譽退休，不需要呼叫這個。",
    request: z.object({}),
    response: roomResponse,
    async handler(ctx): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      const hs = parseHorseState(state.horseState);
      const horse = hs.horse;
      if (!horse) throw new Error("目前沒有馬可以退休喔。");
      let next: HorseState = {
        ...hs,
        horse: null,
        ownCard: null,
        foals: [],
        retired: [retireRecord(horse, true), ...hs.retired].slice(0, RETIRED_CAP),
      };
      next = ensureHorseCards(next).state;
      state = say(
        { ...state, horseState: JSON.stringify(next) },
        { key: "horse", speaker: "喜多郁代", zh: `「${horse.name}」提前退休了，辛苦啦！之後可以再領養新的小馬喔🐴`, ja: "" },
      );
      state = await save(ctx, state);
      await addLog(ctx, "horse", `「${horse.name}」提前退休（出賽${horse.races}場、${horse.wins}勝），紀錄留在退休名單`);
      ctx.invalidateQueries();
      return toRoom(ctx, state);
    },
  }),
  runHorseRace: defineAction({
    description:
      "賽馬場開跑一場。kind=own 是自己的馬出賽（養成完成後，8匹馬（自己1+NPC7）、入場費15金幣，名次獎金第1名67/第2名27/第3名15/第4名7/第5名4金幣（獎金總和120=入場費15×8、獎金池自給自足，隨機名次長期約扣領養費、不穩賺）；對手與自己的馬接近同級（公平版，勝率接近公平1/8約12.5%，養成專精與距離/場地合拍仍有優勢），跑滿十場強制榮譽退休並留下紀錄（退休紀錄只保留最新10筆））；kind=bet 是純賭馬場次（8匹NPC馬）。兩種都可以下注賭馬（不一定只能賭自己的馬）：betIndex 指定馬匹、betType=win 獨贏（猜第1名）/place 複勝（猜前3名）、stake 下注10/25/50/100金幣，賠率依每匹馬的耐力/速度/場地、擅長的距離（短/中/長）與場地（草地/泥地）（合拍加成、不合扣減10~20%且總扣減封頂20%，NPC馬也一樣）與本場距離、場地（草地/泥地）、馬場狀態計算（短距離速度權重高、長距離耐力權重高、重場地場地適應權重高；賠率對合拍加成的反映比實際影響保守一點，長期投報率約-5%~+15%：亂買還原率約95.5%、看準合拍獨贏約102%、看準高後追複勝約102%、合拍加後追一起挑約105%、最佳策略約112~115%不超過約+15%）。勝負由三項數值加權評估乘合拍加減、加當日狀態決定，不是純擲骰。每匹馬都有後追（NPC馬也有，數值寫在下注名單上、不帶%符號）：路程過半時依機率觸發後半程速度翻倍（真的進勝負公式與動畫，觸發會標示「後追！」），賠率已計入後追觸發的期望值（長期投報率維持-5%~+15%）。天氣（晴天/多雲/陰天/小雨/大雨/強風）與每匹馬的天氣影響（隨機-10%~+10%，真的進勝負公式）下注、進場前都不顯示，開跑後才揭曉；賠率有算進天氣不確定性、不含本場實際天氣增減（開跑前誰都不知道），熱門馬也可能被天氣拖累。每場的出賽名單與賠率由伺服器產生並保存到開跑為止，重新整理不能重抽弱對手；開跑後自動產生下一場，距離與場地一定與上一場不同並提前顯示。",
    request: z.object({
      kind: z.enum(["own", "bet"]),
      betIndex: z.number().int().min(0).max(7).nullable(),
      betType: z.enum(["win", "place"]).default("win"),
      stake: z.number().int().min(0).max(100).default(0),
    }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      let hs = ensureHorseCards(parseHorseState(state.horseState)).state;
      const card = args.kind === "own" ? hs.ownCard : hs.betCard;
      if (!card) {
        throw new Error(args.kind === "own"
          ? "自己的馬還不能出賽喔，先把十回合養成完成吧！"
          : "賭馬場次還沒準備好，重新打開賽馬場看看。");
      }
      const horse = hs.horse;
      if (args.kind === "own" && (!horse || horse.trainRound < TRAIN_ROUNDS)) {
        throw new Error("自己的馬還不能出賽喔，先把十回合養成完成吧！");
      }
      const entryFee = args.kind === "own" ? RACE_ENTRY_FEE : 0;
      let stake = 0;
      if (args.betIndex !== null) {
        if (!(BET_STAKES as readonly number[]).includes(args.stake)) {
          throw new Error("下注金額要選 10、25、50 或 100 金幣喔！");
        }
        stake = args.stake;
      }
      if (args.kind === "bet" && args.betIndex === null) {
        throw new Error("賭馬場次要先選一匹馬下注才能開跑喔！");
      }
      const cost = entryFee + stake;
      if (state.coins < cost) {
        throw new Error(`金幣不夠啦（目前 ${state.coins} 枚），這一場需要 ${cost} 金幣，先和喜多互動賺一點再來吧！`);
      }
      const { weather, order } = settleRace(card);
      const ownFinisher = order.find((f) => f.own) ?? null;
      const ownRank = args.kind === "own" && ownFinisher ? ownFinisher.rank : null;
      const prize = ownRank ? (RACE_PRIZES[ownRank - 1] ?? 0) : 0;
      let bet: NonNullable<Room["horseResult"]>["bet"] = null;
      let betPayout = 0;
      if (args.betIndex !== null) {
        const runner = card.runners[args.betIndex]!;
        const finisher = order.find((f) => f.cardIndex === args.betIndex)!;
        const odds = args.betType === "win" ? runner.oddsWin : runner.oddsPlace;
        const hit = args.betType === "win" ? finisher.rank === 1 : finisher.rank <= 3;
        betPayout = hit ? Math.floor(stake * odds) : 0;
        bet = {
          cardIndex: args.betIndex, name: runner.name, type: args.betType,
          stake, odds, payout: betPayout, hit,
        };
        hs = {
          ...hs,
          betPlays: hs.betPlays + 1,
          betHits: hs.betHits + (hit ? 1 : 0),
        };
      }
      let retiredNow = false;
      if (args.kind === "own" && horse && ownRank) {
        const raced: Horse = {
          ...horse,
          races: horse.races + 1,
          wins: horse.wins + (ownRank === 1 ? 1 : 0),
          top3: horse.top3 + (ownRank <= 3 ? 1 : 0),
          prizeTotal: horse.prizeTotal + prize,
          rankHistory: [...horse.rankHistory, ownRank],
        };
        hs = {
          ...hs,
          totalRaces: hs.totalRaces + 1,
          totalWins: hs.totalWins + (ownRank === 1 ? 1 : 0),
          ownCard: null,
        };
        if (raced.races >= MAX_RACES) {
          // 跑滿十場固定強制榮譽退休 (2026-12-20 主人確認）.
          retiredNow = true;
          hs = {
            ...hs,
            horse: null,
            foals: [],
            retired: [retireRecord(raced, false), ...hs.retired].slice(0, RETIRED_CAP),
          };
        } else {
          hs = { ...hs, horse: raced };
        }
      }
      if (args.kind === "bet") hs = { ...hs, betCard: null };
      hs = ensureHorseCards(hs, Math.random, {
        own: { distance: card.distance, surface: card.surface },
        bet: { distance: card.distance, surface: card.surface },
      }).state;
      const moodDelta = clamp(
        (ownRank === 1 ? 6 : ownRank !== null && ownRank <= 3 ? 3 : ownRank !== null ? -2 : 0) +
          (bet ? (bet.hit ? 4 : -3) : 0),
        -6, 10,
      );
      const winner = order[0]!;
      const line = retiredNow && horse
        ? `「${horse.name}」跑完十場，榮譽退休啦！${horse.wins + (ownRank === 1 ? 1 : 0)}勝的生涯，辛苦了🐴🏆`
        : ownRank === 1
          ? `冠軍！「${horse?.name}」衝線奪冠，太厲害了🐴🏆`
          : ownRank !== null && ownRank <= 3
            ? `「${horse?.name}」跑進前三名，第${ownRank}名！很棒的表現🐴✨`
            : bet?.hit
              ? `賭中了！「${bet.name}」${bet.type === "win" ? "奪冠" : "跑進前三"}，派彩 ${bet.payout} 金幣🎉`
              : ownRank !== null
                ? `「${horse?.name}」這場第${ownRank}名，下一場再加油！`
                : `冠軍是「${winner.name}」，這次沒賭中，下一場再來！`;
      state = say(
        {
          ...state,
          coins: state.coins - cost,
          horseState: JSON.stringify(hs),
          mood: clamp(state.mood + moodDelta, 0),
          energy: clamp(state.energy + (ownRank === 1 ? 3 : 0), 0),
        },
        { key: "horse", speaker: "喜多郁代", zh: line, ja: "" },
      );
      let coinGain = 0;
      const payoutTotal = prize + betPayout;
      if (payoutTotal > 0) [state, coinGain] = earnCoins(state, payoutTotal);
      state = await save(ctx, state);
      await addLog(ctx, "horse",
        args.kind === "own"
          ? `賽馬出賽 ${card.distance}m${card.surface}（${CONDITION_LABEL[card.condition]}・天氣${weather.label}）：「${horse?.name}」第${ownRank}名${prize > 0 ? `，獎金 +${prize}` : ""}${bet ? `；賭「${bet.name}」${bet.type === "win" ? "獨贏" : "複勝"} ${stake}金幣${bet.hit ? `中獎 +${bet.payout}` : "未中"}` : ""}${retiredNow ? "，跑滿十場榮譽退休" : ""}`
          : `賭馬 ${card.distance}m${card.surface}（${CONDITION_LABEL[card.condition]}・天氣${weather.label}）：賭「${bet?.name}」${bet?.type === "win" ? "獨贏" : "複勝"} ${stake}金幣，冠軍「${winner.name}」${bet?.hit ? `，中獎 +${bet.payout}` : "，未中"}`);
      ctx.invalidateQueries();
      return toRoom(ctx, state, {
        coinGain,
        horseResult: {
          kind: args.kind,
          distance: card.distance,
          surface: card.surface,
          condition: CONDITION_LABEL[card.condition],
          weather: weather.label, weatherId: weather.id,
          order: order.map((f) => ({
            cardIndex: f.cardIndex, name: f.name, coat: f.coat, own: f.own,
            stats: f.stats, score: f.score, weatherPct: f.weatherPct,
            chase: f.chase, chaseTriggered: f.chaseTriggered,
            perf: f.perf, rank: f.rank,
          })),
          ownRank, prize, entryFee, bet, retiredNow, moodDelta, line,
        },
      });
    },
  }),
  startMatch3: defineAction({
    description:
      "消消樂開局（老虎機下一行的「消消樂」按鈕）：8×8棋盤、交換相鄰圖案湊三消連鎖消除，一場50步。伺服器發一組對局編號，開新局會讓上一局未結算的編號失效；打完50步用 finishMatch3 結算，+50金幣（獎勵每30分鐘領一次，冷卻中打完只計分不發幣，棋盤隨時可以玩）。",
    request: z.object({}),
    response: roomResponse,
    async handler(ctx): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      const ms = parseMatch3State(state.match3State);
      const gameId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      state = {
        ...state,
        match3State: JSON.stringify({
          ...ms, activeId: gameId, startedAt: new Date().toISOString(),
        }),
      };
      state = await save(ctx, state);
      ctx.invalidateQueries();
      return toRoom(ctx, state, {
        match3Start: { gameId, moves: MATCH3_MOVES },
      });
    },
  }),
  finishMatch3: defineAction({
    description:
      "消消樂結算：打完50步後回報分數，發50金幣到房間餘額。同一局只能結算一次；獎勵冷卻30分鐘（冷卻中打完只記錄分數與最佳紀錄、不發幣，冷卻結束後下一場再發）；太快打完（30秒內）視為異常不發幣。中途離開未打完不結算、不發幣。",
    request: z.object({
      gameId: z.string().min(1).max(64),
      score: z.number().int().min(0).max(200000),
      moves: z.number().int().min(0).max(100),
    }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      const ms = parseMatch3State(state.match3State);
      const done = finishMatch3Game(ms, args.gameId, args.score, new Date());
      if (!done) throw new Error("這局消消樂已經結束了，重新開一局吧！");
      const line = done.reward > 0
        ? `消消樂打完啦，${args.score.toLocaleString()}分！獎勵 ${MATCH3_REWARD} 金幣入帳✨`
        : done.rewardNote === "cooldown"
          ? `消消樂 ${args.score.toLocaleString()}分！金幣獎勵還在冷卻中，晚點再打一場就有囉。`
          : `消消樂 ${args.score.toLocaleString()}分！打太快了，這場先不發獎勵喔。`;
      state = say(
        {
          ...state,
          match3State: JSON.stringify(done.state),
          mood: clamp(state.mood + (done.reward > 0 ? 3 : 1), 0),
        },
        { key: "match3", speaker: "喜多郁代", zh: line, ja: "" },
      );
      let coinGain = 0;
      if (done.reward > 0) [state, coinGain] = earnCoins(state, done.reward);
      state = bumpTask(state, "match3");
      state = await save(ctx, state);
      await addLog(ctx, "match3",
        `消消樂一場 ${args.score.toLocaleString()}分${done.newBest ? "（新紀錄）" : ""}${done.reward > 0 ? `，+${done.reward} 金幣` : done.rewardNote === "cooldown" ? "，獎勵冷卻中未發幣" : "，太快未發幣"}`);
      ctx.invalidateQueries();
      return toRoom(ctx, state, {
        coinGain,
        match3Result: {
          score: args.score,
          reward: done.reward,
          rewardNote: done.rewardNote,
          bestScore: done.bestScore,
          newBest: done.newBest,
          rewardReadyAt: match3ForRoom(done.state, new Date()).rewardReadyAt,
        },
      });
    },
  }),
  budokaiIntroSeen: defineAction({
    description:
      "異界夢境・武鬥大會首次進入的開場說明看過了（只顯示一次，之後不再跳）。",
    request: z.object({}),
    response: roomResponse,
    async handler(ctx): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      const bs = parseBudokaiState(state.budokaiState);
      state = {
        ...state,
        budokaiState: JSON.stringify(ensureCandidates({ ...bs, introSeen: true })),
      };
      state = await save(ctx, state);
      ctx.invalidateQueries();
      return toRoom(ctx, state);
    },
  }),
  budokaiRefresh: defineAction({
    description:
      "武鬥大會契約頁刷新候選：付 5 鑽石重抽隨機 10 人（300 人新畫風人像池女200/男100、名字配合圖面、系別依圖面武器、無個性、資質每次刷新隨機搭配）。已有護道者時不能刷新。",
    request: z.object({}),
    response: roomResponse,
    async handler(ctx): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      const bs = parseBudokaiState(state.budokaiState);
      if (bs.guardian) throw new Error(`已經和「${bs.guardian.name}」契約了，先培養他打完武鬥大會吧！`);
      if (state.diamonds < REFRESH_COST) {
        throw new Error(`鑽石不夠啦（目前 ${state.diamonds} 顆），刷新候選要 ${REFRESH_COST} 顆鑽石。`);
      }
      state = {
        ...state, diamonds: state.diamonds - REFRESH_COST,
        budokaiState: JSON.stringify({ ...bs, candidates: rollCandidates() }),
      };
      state = await save(ctx, state);
      ctx.invalidateQueries();
      return toRoom(ctx, state);
    },
  }),
  budokaiContract: defineAction({
    description:
      "武鬥大會契約一位護道者：依資質付鑽石（F10/E20/D40/C60/B80/A100/S120/SS140/SSS160），名字配合圖面、圖面手拿物理武器為物理系、法杖/魔導書/水晶球為魔法系。契約後進入 10 回合培養，同時只能持有一位。",
    request: z.object({ charId: z.number().int().min(0).max(299) }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      const bs = ensureCandidates(parseBudokaiState(state.budokaiState));
      if (bs.guardian) throw new Error(`已經和「${bs.guardian.name}」契約了，一次只能培養一位護道者喔！`);
      const cand = bs.candidates.find((c) => c.charId === args.charId);
      if (!cand) throw new Error("這位不在契約名單裡喔，重新打開武鬥大會看看。");
      if (state.diamonds < cand.price) {
        throw new Error(`鑽石不夠啦（目前 ${state.diamonds} 顆），和資質 ${cand.grade} 的「${cand.name}」契約要 ${cand.price} 顆鑽石。`);
      }
      const guardian: Guardian = {
        charId: cand.charId, name: cand.name, gender: cand.gender,
        cls: cand.cls, grade: cand.grade, stats: cand.stats,
        personality: cand.personality,
        trainRound: 0, usedEvents: [], weaponId: null, armorId: null,
        skillIds: [], wins: 0, contractedAt: new Date().toISOString(),
      };
      // 貨架依新護道者系別上架（同系沿用舊貨架、換系免費重抽）
      const next: BudokaiState = ensureShops({
        ...bs, guardian, candidates: [], battle: null,
        // 各資質使用紀錄：契約即使用 +1（2026-12-22）
        gradeUsage: bumpGradeUsage(bs.gradeUsage, cand.grade, { uses: 1 }),
        totalContracts: bs.totalContracts + 1,
      });
      state = say(
        { ...state, diamonds: state.diamonds - cand.price, budokaiState: JSON.stringify(next) },
        { key: "budokai", speaker: "喜多郁代", zh: `和「${cand.name}」契約了！資質 ${cand.grade}、${cand.cls === "magic" ? "魔法系" : "物理系"}，接下來十回合好好培養他吧⚔️`, ja: "" },
      );
      state = await save(ctx, state);
      await addLog(ctx, "budokai", `武鬥大會契約護道者「${cand.name}」（資質${cand.grade}、${cand.cls === "magic" ? "魔法系" : "物理系"}，${cand.price} 鑽石）`);
      ctx.invalidateQueries();
      return toRoom(ctx, state);
    },
  }),
  budokaiTrain: defineAction({
    description:
      "武鬥大會培養一回合：10 點由玩家自己分配到血量/攻擊/防禦/命中/閃避/爆擊（每點血+30、攻+2、防+1.5、命中+1、閃避+1、爆擊+0.8（命中/閃避以10為基準、資質F起始8、C起始10、SSS起始15，下限0不出現負數）），分配完觸發一則劍與魔法事件（400 則不重複、依物理/魔法系抽、單一數值增減）。共 10 回合，養完從入圍賽開始打。",
    request: z.object({
      alloc: z.object({
        hp: z.number().int().min(0).max(10), atk: z.number().int().min(0).max(10),
        def: z.number().int().min(0).max(10), hit: z.number().int().min(0).max(10),
        eva: z.number().int().min(0).max(10), crit: z.number().int().min(0).max(10),
      }),
    }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      const bs = parseBudokaiState(state.budokaiState);
      const g = bs.guardian;
      if (!g) throw new Error("還沒有護道者喔，先去契約頁挑一位吧！");
      if (g.trainRound >= BUDOKAI_TRAIN_ROUNDS) throw new Error(`「${g.name}」已經培養完成了，去武鬥大會打入圍賽吧！`);
      const total = Object.values(args.alloc).reduce((a, b) => a + b, 0);
      if (total !== BUDOKAI_TRAIN_POINTS) {
        throw new Error(`每回合要把 ${BUDOKAI_TRAIN_POINTS} 點全部分配完喔（目前分配了 ${total} 點）。`);
      }
      const { guardian, event } = trainRound(g, args.alloc);
      const done = guardian.trainRound >= BUDOKAI_TRAIN_ROUNDS;
      state = {
        ...state,
        budokaiState: JSON.stringify({ ...bs, guardian }),
      };
      if (done) {
        state = say(state, { key: "budokai", speaker: "喜多郁代", zh: `「${g.name}」培養完成了！可以去挑戰武鬥大會入圍賽了，記得先買裝備和技能喔⚔️`, ja: "" });
      }
      state = await save(ctx, state);
      ctx.invalidateQueries();
      return toRoom(ctx, state, {
        budokaiTrainResult: { round: guardian.trainRound, done, event },
      });
    },
  }),
  budokaiBuyEquipment: defineAction({
    description:
      "武鬥大會裝備屋買裝備：物理/魔法各 200 件（武器 100＋衣裝 100），依弱到強分普通/高級/稀有/史詩/傳奇/神話，貨架一次上架 20 件（武器衣裝各 10、越稀有越少出現，刷新換一批走 budokaiRefreshShop），只能買貨架上護道者同系的。同一角色武器與衣裝各只能買一次、裝備後鎖定無法更換（已裝備的部位不可再買，另一部位未裝仍可買），價格鑽石，加成依敘述對應六數值。",
    request: z.object({ equipmentId: z.string().min(1).max(40) }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      const bs = ensureShops(parseBudokaiState(state.budokaiState));
      const g = bs.guardian;
      if (!g) throw new Error("還沒有護道者喔，先去契約一位再買裝備吧！");
      if (bs.battle) throw new Error("戰鬥進行中不能換裝備喔，打完這一場再來！");
      const item = equipmentById(args.equipmentId);
      if (!item) throw new Error("找不到這件裝備喔。");
      if (!bs.equipStock.includes(item.id)) {
        throw new Error(`「${item.name}」不在目前的貨架上喔，刷新貨架看看會不會出現！`);
      }
      if (item.cls !== g.cls) {
        throw new Error(`「${g.name}」是${g.cls === "magic" ? "魔法系" : "物理系"}，不能裝${item.cls === "magic" ? "魔法系" : "物理系"}的「${item.name}」喔！`);
      }
      const currentId = item.slot === "weapon" ? g.weaponId : g.armorId;
      // 裝備鎖定（2026-12-21 玩家定案）：武器/衣裝各只能買一次，
      // 裝備後無法更換；已裝備的部位直接擋下（舊存檔同樣鎖定）。
      if (currentId) {
        const slotLabel = item.slot === "weapon" ? "武器" : "衣裝";
        throw new Error(currentId === item.id
          ? `「${g.name}」已經裝著「${item.name}」了！`
          : `「${g.name}」的${slotLabel}已經裝備好了，裝備後無法更換喔！`);
      }
      if (state.diamonds < item.price) {
        throw new Error(`鑽石不夠啦（目前 ${state.diamonds} 顆），「${item.name}」要 ${item.price} 顆鑽石。`);
      }
      const guardian: Guardian = item.slot === "weapon"
        ? { ...g, weaponId: item.id }
        : { ...g, armorId: item.id };
      state = {
        ...state, diamonds: state.diamonds - item.price,
        budokaiState: JSON.stringify({ ...bs, guardian }),
      };
      state = await save(ctx, state);
      await addLog(ctx, "budokai", `武鬥大會「${g.name}」裝備${rarityLabel("equipment", item.price)}「${item.name}」（${item.price} 鑽石）`);
      ctx.invalidateQueries();
      return toRoom(ctx, state);
    },
  }),
  budokaiBuySkill: defineAction({
    description:
      "武鬥大會技能屋買技能：物理/魔法各 250 招，依弱到強分普通/高級/稀有/史詩/傳奇/神話，貨架一次上架 20 招（越稀有越少出現，刷新換一批走 budokaiRefreshShop），只能買貨架上護道者同系的，每位最多學 4 招裝上使用，每招有回合冷卻（倍率傷害/連擊/補血/護盾/增益/弱化/持續傷害/斬殺/反擊/暈眩/攻擊後護盾/中毒疊層/攻擊後加爆擊閃避命中/無敵一回合/閃避後小護盾/無視一半閃避/捨身連段自虛弱/降攻防閃避/不死一回合留1血/極低機率即死/被動重生一次等），價格鑽石。",
    request: z.object({ skillId: z.string().min(1).max(40) }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      const bs = ensureShops(parseBudokaiState(state.budokaiState));
      const g = bs.guardian;
      if (!g) throw new Error("還沒有護道者喔，先去契約一位再買技能吧！");
      if (bs.battle) throw new Error("戰鬥進行中不能學技能喔，打完這一場再來！");
      const skill = skillById(args.skillId);
      if (!skill) throw new Error("找不到這招技能喔。");
      if (!bs.skillStock.includes(skill.id)) {
        throw new Error(`「${skill.name}」不在目前的貨架上喔，刷新貨架看看會不會出現！`);
      }
      if (skill.cls !== g.cls) {
        throw new Error(`「${g.name}」是${g.cls === "magic" ? "魔法系" : "物理系"}，不能學${skill.cls === "magic" ? "魔法系" : "物理系"}的「${skill.name}」喔！`);
      }
      if (g.skillIds.includes(skill.id)) throw new Error(`「${g.name}」已經學會「${skill.name}」了！`);
      if (g.skillIds.length >= MAX_SKILLS) {
        throw new Error(`每位護道者最多學 ${MAX_SKILLS} 招，先遺忘一招再學新的吧！`);
      }
      if (state.diamonds < skill.price) {
        throw new Error(`鑽石不夠啦（目前 ${state.diamonds} 顆），「${skill.name}」要 ${skill.price} 顆鑽石。`);
      }
      const guardian: Guardian = { ...g, skillIds: [...g.skillIds, skill.id] };
      state = {
        ...state, diamonds: state.diamonds - skill.price,
        budokaiState: JSON.stringify({ ...bs, guardian }),
      };
      state = await save(ctx, state);
      await addLog(ctx, "budokai", `武鬥大會「${g.name}」學會${rarityLabel("skill", skill.price)}技能「${skill.name}」（${skill.price} 鑽石）`);
      ctx.invalidateQueries();
      return toRoom(ctx, state);
    },
  }),
  budokaiForgetSkill: defineAction({
    description:
      "武鬥大會遺忘一招已學技能（不退款），空出位置學別招；每位護道者最多同時裝 4 招。",
    request: z.object({ skillId: z.string().min(1).max(40) }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      const bs = parseBudokaiState(state.budokaiState);
      const g = bs.guardian;
      if (!g) throw new Error("還沒有護道者喔。");
      if (bs.battle) throw new Error("戰鬥進行中不能遺忘技能喔！");
      if (!g.skillIds.includes(args.skillId)) throw new Error("沒有學這招喔。");
      const guardian: Guardian = {
        ...g, skillIds: g.skillIds.filter((id) => id !== args.skillId),
      };
      state = { ...state, budokaiState: JSON.stringify({ ...bs, guardian }) };
      state = await save(ctx, state);
      ctx.invalidateQueries();
      return toRoom(ctx, state);
    },
  }),
  budokaiRefreshShop: defineAction({
    description:
      "武鬥大會刷新裝備屋/技能屋貨架：付 5 鑽石把該店 20 件換一批（護道者同系、越稀有越少出現、已裝備/已學的不上架）。shop=equipment 刷裝備屋、skills 刷技能屋；第一批貨架免費。",
    request: z.object({ shop: z.enum(["equipment", "skills"]) }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      const bs = ensureShops(parseBudokaiState(state.budokaiState));
      const g = bs.guardian;
      if (!g) throw new Error("還沒有護道者喔，先去契約一位，貨架會依他的系別上架！");
      if (state.diamonds < SHOP_REFRESH_COST) {
        throw new Error(`鑽石不夠啦（目前 ${state.diamonds} 顆），刷新貨架要 ${SHOP_REFRESH_COST} 顆鑽石。`);
      }
      const next: BudokaiState = args.shop === "equipment"
        ? { ...bs, equipStock: rollEquipStock(g) }
        : { ...bs, skillStock: rollSkillStock(g) };
      state = {
        ...state, diamonds: state.diamonds - SHOP_REFRESH_COST,
        budokaiState: JSON.stringify(next),
      };
      state = await save(ctx, state);
      ctx.invalidateQueries();
      return toRoom(ctx, state);
    },
  }),
  budokaiStartBattle: defineAction({
    description:
      "武鬥大會開打下一輪：培養完成的護道者從入圍賽單淘汰往冠軍打（入圍賽/512/256/128/64/32/16/8/4強/決賽共 10 輪），對手隨機產生、資質與裝備技能隨輪次漸強（對手技能入圍賽0~1招階梯上移、決賽4招）。手動戰鬥用 budokaiBattleMove 出招。",
    request: z.object({}),
    response: roomResponse,
    async handler(ctx): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      const bs = parseBudokaiState(state.budokaiState);
      const g = bs.guardian;
      if (!g) throw new Error("還沒有護道者喔，先去契約頁挑一位吧！");
      if (g.trainRound < BUDOKAI_TRAIN_ROUNDS) {
        throw new Error(`「${g.name}」還在培養中（第 ${g.trainRound}/${BUDOKAI_TRAIN_ROUNDS} 回合），養完才能參賽喔！`);
      }
      if (bs.battle) throw new Error("已經有一場戰鬥進行中了，先打完吧！");
      const battle = startBattle(g, g.wins);
      state = { ...state, budokaiState: JSON.stringify({ ...bs, battle }) };
      state = await save(ctx, state);
      ctx.invalidateQueries();
      return toRoom(ctx, state);
    },
  }),
  budokaiBattleMove: defineAction({
    description:
      "武鬥大會手動戰鬥出招一回合：move=attack 普通攻擊、defend 防禦（本回合受傷減半＋回復 1.5% 生命）、或已學技能 id（有冷卻）。對手 AI 隨後行動。防拖局領域效果：第50回合狂暴領域雙方攻擊與爆擊傷害翻倍、第80回合極限領域再翻倍（累計攻擊×4、爆傷×4，防禦/血量/命中/閃避/爆擊率不動），第99回合仍未分勝負依剩餘血量比例強制判定（相同判玩家勝）；自動戰鬥任何回合可開關。每贏一場獎勵只有鑽石（入圍賽無獎勵、512強1鑽、256強5鑽、128強10鑽、64強20鑽、32強40鑽、16強70鑽、8強150鑽、4強250鑽、決賽奪冠500鑽）；輸任一場（含入圍賽）落敗引退、奪冠榮譽引退，之後可再契約新護道者。",
    request: z.object({ move: z.string().min(1).max(40) }),
    response: roomResponse,
    async handler(ctx, args): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      const bs = parseBudokaiState(state.budokaiState);
      const g = bs.guardian;
      const battle = bs.battle;
      if (!g || !battle) throw new Error("目前沒有進行中的戰鬥喔，先按參賽開打吧！");
      if (args.move !== "attack" && args.move !== "defend") {
        if (!g.skillIds.includes(args.move)) throw new Error("這招還沒學喔，只能用已裝上的技能！");
        const cd = battle.player.cooldowns[args.move] ?? 0;
        if (cd > 0) throw new Error(`這招冷卻中，還要 ${cd} 回合才能再用！`);
      }
      const roundLabel = ROUND_LABELS[battle.round] ?? "";
      const result = battleTurn(g, battle, args.move);
      let next: BudokaiState = { ...bs, battle: result.battle };
      let rewardDiamonds = 0;
      let retired: "lose" | "champion" | null = null;
      if (result.finished) {
        // 各資質使用紀錄：每場結算出戰 +1、贏再勝場 +1（2026-12-22）
        const gradeUsage = bumpGradeUsage(
          bs.gradeUsage, g.grade,
          result.won ? { wins: 1, battles: 1 } : { battles: 1 },
        );
        if (result.won) {
          rewardDiamonds = BUDOKAI_REWARDS[battle.round] ?? BUDOKAI_REWARDS[0]!;
          state = { ...state, diamonds: state.diamonds + rewardDiamonds };
          const wins = g.wins + 1;
          if (battle.round >= ROUND_LABELS.length - 1) {
            retired = "champion";
            const record: RetiredRecord = {
              charId: g.charId, name: g.name, cls: g.cls, grade: g.grade,
              result: "榮譽引退", wins, retiredAt: new Date().toISOString(),
            };
            next = {
              ...bs, guardian: null, battle: null,
              candidates: rollCandidates(),
              retired: [record, ...bs.retired].slice(0, 10),
              gradeUsage,
              totalWins: bs.totalWins + 1,
              championships: bs.championships + 1,
            };
            state = say(state, { key: "budokai", speaker: "喜多郁代", zh: `冠軍！「${g.name}」拿下武鬥大會優勝，榮譽引退！獎勵 ${rewardDiamonds} 鑽石🏆`, ja: "" });
            await addLog(ctx, "budokai", `武鬥大會「${g.name}」決賽獲勝奪冠，榮譽引退（+${rewardDiamonds} 鑽石）`);
          } else {
            next = {
              ...bs, battle: null,
              guardian: { ...g, wins },
              gradeUsage,
              totalWins: bs.totalWins + 1,
            };
            state = say(state, { key: "budokai", speaker: "喜多郁代", zh: rewardDiamonds > 0
              ? `${roundLabel}贏了！「${g.name}」晉級${ROUND_LABELS[battle.round + 1]}，獎勵 ${rewardDiamonds} 鑽石⚔️`
              : `${roundLabel}贏了！「${g.name}」晉級${ROUND_LABELS[battle.round + 1]}⚔️`, ja: "" });
            await addLog(ctx, "budokai", `武鬥大會「${g.name}」${roundLabel}獲勝晉級（+${rewardDiamonds} 鑽石）`);
          }
        } else {
          retired = "lose";
          const record: RetiredRecord = {
            charId: g.charId, name: g.name, cls: g.cls, grade: g.grade,
            result: "落敗引退", wins: g.wins, retiredAt: new Date().toISOString(),
          };
          next = {
            ...bs, guardian: null, battle: null,
            candidates: rollCandidates(),
            retired: [record, ...bs.retired].slice(0, 10),
            gradeUsage,
          };
          state = say(state, { key: "budokai", speaker: "喜多郁代", zh: `「${g.name}」在${roundLabel}落敗了……辛苦了，落敗引退。可以再契約新的護道者重新挑戰喔。`, ja: "" });
          await addLog(ctx, "budokai", `武鬥大會「${g.name}」${roundLabel}落敗引退（本屆 ${g.wins} 勝）`);
        }
      }
      state = { ...state, budokaiState: JSON.stringify(next) };
      state = await save(ctx, state);
      ctx.invalidateQueries();
      return toRoom(ctx, state, {
        budokaiBattleResult: {
          entries: result.entries, logLines: result.logLines,
          finished: result.finished, won: result.won,
          rewardDiamonds, retired, roundLabel,
        },
      });
    },
  }),
  budokaiAbandon: defineAction({
    description:
      "武鬥大會解除契約：放棄目前的護道者（培養/裝備/技能投入不退款，記錄進引退名單），之後可重新契約。戰鬥進行中不能解除。",
    request: z.object({}),
    response: roomResponse,
    async handler(ctx): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      const bs = parseBudokaiState(state.budokaiState);
      const g = bs.guardian;
      if (!g) throw new Error("還沒有護道者喔。");
      if (bs.battle) throw new Error("戰鬥進行中不能解除契約喔，先打完這一場！");
      const record: RetiredRecord = {
        charId: g.charId, name: g.name, cls: g.cls, grade: g.grade,
        result: "解除契約", wins: g.wins, retiredAt: new Date().toISOString(),
      };
      const next: BudokaiState = {
        ...bs, guardian: null, battle: null, candidates: rollCandidates(),
        retired: [record, ...bs.retired].slice(0, 10),
      };
      state = { ...state, budokaiState: JSON.stringify(next) };
      state = await save(ctx, state);
      await addLog(ctx, "budokai", `武鬥大會解除與「${g.name}」的契約`);
      ctx.invalidateQueries();
      return toRoom(ctx, state);
    },
  }),
  refreshRoom: defineAction({
    description:
      "刷新房間：輪替今日串門團員、套用時間狀態變化。地區天氣顯示已於 2027-01-02 刪除，force 參數保留相容、不再抓天氣。",
    request: z.object({ force: z.boolean().optional() }),
    response: roomResponse,
    async handler(ctx): Promise<Room> {
      let state = decayed(await ensureState(ctx), new Date());
      state = withTodaysVisitor(state);
      [state] = ensureDaily(state);
      state = await save(ctx, state);
      ctx.invalidateQueries();
      return toRoom(ctx, state);
    },
  }),
} satisfies ActionsModule;
