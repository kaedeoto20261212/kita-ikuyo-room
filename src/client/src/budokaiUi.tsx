// 異界夢境・武鬥大會 (2026-12-21 玩家指示，同日「異界」改名
// 「異界夢境」): 賽馬場下一行「異界夢境」→分支「武鬥大會」。
// 灰黑系質感 UI（2026-12-21 玩家指示取代紫色暗色系；黑灰底、
// 銀灰線條、金色點綴）。人物圖背景統一原作畫深灰底（物理/魔法
// 皆同），全身完整放入不裁切；對戰版面（2026-12-21 玩家核准
// 場地圖實裝）為場地圖全幅背景＋左右人物小卡片對峙（同日
// 玩家定案改小卡片式：原深灰底原圖不去背，避免去背破圖）。
// 四分頁：契約（隨機10人挑一位、鑽石契約、10回合培養加點＋
// 事件）/ 武鬥大會（入圍賽起單淘汰手動戰鬥：攻擊/技能/防禦）/
// 裝備屋（物理/魔法各200件、武器衣裝各一件）/ 技能屋（各250招、
// 最多學4招、有冷卻）。裝備技能依弱到強分普通/高級/稀有/史詩/
// 傳奇/神話（只用標籤區分、名稱原色），貨架一次20件、鑽石刷新換一批。
// 伺服器權威結算（server/src/budokai.ts），
// 人像 300 張 assets/budokai/，對戰朝向用 scaleX(-1) 翻轉。

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
Crown, Gem, Minus, Plus, RefreshCw, Shield, Sparkles,
Swords, Trophy, Wand2, X,
} from "lucide-react";
import { api, type ApiResponse } from "./api";
import { BUDOKAI_ARENAS, BUDOKAI_PORTRAITS } from "./budokaiImages";
import { BUDOKAI_EQUIPMENT, BUDOKAI_SKILLS } from "./budokaiData";
import {
  battleHitFx, elementParticleClass, fxParticleCount, hitFxDurations,
  hitVibratePattern, nextBattleSpeed, parseBattleSpeed,
  physicalFormOf, pickAutoMove, skillElementOf,
  skillFxColors, skillTierOf, SKILL_RARITY_CAPS,
  type BattleSpeed, type HitFx, type PhysicalForm, type SkillFxInfo,
} from "./budokaiFx";

type Room = ApiResponse<typeof api, "getRoom">;
type Budokai = Room["budokai"];
type Candidate = Budokai["candidates"][number];
type Guardian = NonNullable<Budokai["guardian"]>;
type Battle = NonNullable<Budokai["battle"]>;
type BattleResult = NonNullable<Room["budokaiBattleResult"]>;
type TrainResult = NonNullable<Room["budokaiTrainResult"]>;
type Stats = Candidate["stats"];
type StatKey = keyof Stats;
type Cls = "physical" | "magic";

const STAT_ROWS: { key: StatKey; label: string; per: string }[] = [
  { key: "hp", label: "血量", per: "+30" },
  { key: "atk", label: "攻擊", per: "+2" },
  { key: "def", label: "防禦", per: "+1.5" },
  { key: "hit", label: "命中", per: "+1" },
  { key: "eva", label: "閃避", per: "+1" },
  { key: "crit", label: "爆擊", per: "+0.8" },
];
// 資質高低（2026-12-22 玩家指示）：契約候選由上往下高資質到
// 低資質（SSS 最上、F 最下）；裝備屋/技能屋同理由上往下高稀有
// 到低稀有（稀有度依價格分階，價格高→低即稀有度高→低）。
const GRADE_RANK: Record<string, number> = {
  F: 0, E: 1, D: 2, C: 3, B: 4, A: 5, S: 6, SS: 7, SSS: 8,
};
const GRADE_STYLE: Record<string, string> = {
  F: "bg-[#4a4458] text-[#cfc8de]", E: "bg-[#3f5a4a] text-[#b8e6cc]",
  D: "bg-[#2f5a6e] text-[#b8e2f2]", C: "bg-[#3a4a8a] text-[#c4d2ff]",
  B: "bg-[#5a3a8a] text-[#ddc8ff]", A: "bg-[#7a2a6e] text-[#ffc4ee]",
  S: "bg-[#8a5a1a] text-[#ffe2a8]", SS: "bg-[#9a3a1a] text-[#ffd0b8]",
  SSS: "bg-gradient-to-r from-[#b8860b] to-[#e8c476] text-[#2a1a00]",
};
const SKILL_TYPE_LABEL: Record<string, string> = {
  damage: "強擊", multiHit: "連擊", heal: "回復", dot: "持續傷害",
  buffCrit: "爆擊增益", buffEva: "閃避增益", buffAtk: "攻擊增益",
  buffDef: "防禦增益", debuffHit: "命中弱化", debuffDef: "破防",
  lifesteal: "吸血", shield: "護盾", execute: "斬殺", counter: "反擊",
  stun: "暈眩",
  // v3 新類型 (2026-12-24)
  shieldStrike: "攻擊護盾", poison: "中毒", empowerStrike: "攻擊增益",
  invincible: "無敵", dodgeShield: "閃避護盾", sureStrike: "必中",
  recklessCombo: "捨身連段", weaken: "弱化", undying: "不死",
  deathStrike: "即死", revive: "重生（被動）",
};

// 稀有度（弱→強，2026-12-21 玩家指示）：依價格分階，技能門檻
// SKILL_RARITY_CAPS 在 budokaiFx（鏡像 server rarityTier）。
const RARITY = [
  { label: "普通", badge: "bg-[#4a4458] text-[#d8d2e4]" },
  { label: "高級", badge: "bg-[#1d4a2e] text-[#8fe6b0]" },
  { label: "稀有", badge: "bg-[#1a3a5e] text-[#9fd6ff]" },
  { label: "史詩", badge: "bg-[#3a1a6e] text-[#d8b8ff]" },
  { label: "傳奇", badge: "bg-[#5e3a10] text-[#ffd09a]" },
  { label: "神話", badge: "bg-gradient-to-r from-[#8a1a3a] to-[#5e1a6e] text-[#ffc4d4]" },
] as const;
const EQUIP_RARITY_CAPS = [12, 28, 52, 80, 103];
function rarityOf(kind: "equipment" | "skill", price: number) {
  const caps = kind === "equipment" ? EQUIP_RARITY_CAPS : SKILL_RARITY_CAPS;
  const tier = caps.findIndex((cap) => price <= cap);
  return RARITY[tier === -1 ? RARITY.length - 1 : tier] ?? RARITY[0];
}
function RarityBadge({ kind, price }: { kind: "equipment" | "skill"; price: number }) {
  const r = rarityOf(kind, price);
  return (
    <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-black ${r.badge}`}>
      {r.label}
    </span>
  );
}

// 命中/閃避以 10 為基準（2026-12-21 玩家更正）：顯示無 + 無 -、
// 不出現負數；所有顯示處（數值格/加成括號/裝備標籤/培養事件
// 增減）統一走這個判斷，增減量本身不變。
const noPlus = (key: string) => key === "hit" || key === "eva";
const fmtStat = (key: StatKey, v: number) =>
  key === "crit" ? `${v.toFixed(1)}` : `${Math.round(v)}`;
const clsLabel = (cls: Cls) => (cls === "magic" ? "魔法系" : "物理系");

function GradeBadge({ grade }: { grade: string }) {
  return (
    <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-black ${GRADE_STYLE[grade] ?? GRADE_STYLE.C}`}>
      {grade}
    </span>
  );
}
function ClsBadge({ cls }: { cls: Cls }) {
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-black ${
      cls === "magic" ? "bg-[#2c3a40] text-[#c8e6ec]" : "bg-[#4a3a2c] text-[#f0dcc4]"}`}>
      {cls === "magic" ? <Wand2 size={11} aria-hidden /> : <Swords size={11} aria-hidden />}
      {clsLabel(cls)}
    </span>
  );
}
// 性別標籤：系別→男/女（2026-12-24 新畫風300人，個性標籤已拿掉；
// 女 200/男 100，名字配合圖面）。
function GenderBadge({ gender }: { gender?: string }) {
  if (!gender) return null;
  return (
    <span className="shrink-0 rounded-md bg-[#2e2e34] px-1.5 py-0.5 text-[11px] font-black text-[#d6d6dc]">
      {gender === "female" ? "女" : "男"}
    </span>
  );
}
function NameBadges({ name, grade, cls, gender, nameClass = "text-base" }: {
  name: string; grade: string; cls: Cls;
  gender?: string; nameClass?: string;
}) {
  return (
    <div>
      <div className="flex h-7 items-center gap-1.5">
        <span className={`truncate font-black ${nameClass}`}>{name}</span>
        <GradeBadge grade={grade} />
      </div>
      <div className="mt-1 flex h-6 items-center gap-1">
        <ClsBadge cls={cls} />
        <GenderBadge gender={gender} />
      </div>
    </div>
  );
}
function StatsGrid({ stats, effective }: { stats: Stats; effective?: Stats }) {
  return (
    <div className="grid grid-cols-3 gap-1">
      {STAT_ROWS.map(({ key, label }) => {
        const bonus = effective ? effective[key] - stats[key] : 0;
        return (
          <div key={key} className="rounded-lg bg-white/[0.05] px-1.5 py-1 text-center">
            <div className="text-[10px] font-bold text-[#9d9da6]">{label}</div>
            <div className="text-[13px] font-black tabular-nums text-[#f2f2f4]">
              {fmtStat(key, effective ? effective[key] : stats[key])}
              {bonus !== 0 && (
                <span className="ml-0.5 text-[10px] text-[#8fe6b0]">
                  ({bonus > 0 && !noPlus(key) ? "+" : ""}{key === "crit" ? bonus.toFixed(1) : Math.round(bonus)})
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

const PANEL = "rounded-2xl border border-[#9c9ca4]/20 bg-white/[0.045] p-3 shadow-[0_8px_24px_rgba(0,0,0,0.35)]";
const GOLD_BTN = "inline-flex items-center justify-center gap-1 rounded-xl bg-gradient-to-b from-[#e8c476] to-[#b8860b] px-3 py-2 text-sm font-black text-[#2a1a00] shadow-[0_4px_14px_rgba(232,196,118,0.35)] transition-transform active:scale-95 disabled:opacity-45";
const PURPLE_BTN = "inline-flex items-center justify-center gap-1 rounded-xl bg-gradient-to-b from-[#55565e] to-[#2e2f34] px-3 py-2 text-sm font-black text-white shadow-[0_4px_14px_rgba(0,0,0,0.4)] transition-transform active:scale-95 disabled:opacity-45";

export function IssekaiDialog({ data, onClose, voiceOn = true, onBudokaiViewChange }: {
  data: Room; onClose: () => void;
  // 大聲音開關：關閉時戰鬥命中/爆擊不震動手機（特效照演）。
  voiceOn?: boolean;
  // 武鬥大會戰鬥 BGM (2026-12-21): App owns the loop (mutual
  // exclusion with the 賽馬場/休閒 loops, master 語音 switch);
  // this dialog only reports whether the 武鬥大會 view (tabs)
  // is showing. Entering starts the music from the user's tap,
  // leaving to the branch page or closing stops it.
  onBudokaiViewChange?: (inBudokai: boolean) => void;
}) {
  const [view, setView] = useState<"branch" | "budokai">("branch");
  useEffect(() => {
    onBudokaiViewChange?.(view === "budokai");
    return () => onBudokaiViewChange?.(false);
    // onBudokaiViewChange is App's stable-by-convention handler;
    // re-running on its identity would restart the loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);
  const bd = data.budokai;
  return (
    <div
      role="dialog" aria-label="異界夢境"
      className="fixed inset-0 z-50 overflow-y-auto bg-gradient-to-b from-[#17181a] via-[#101112] to-[#08090a] text-[#f2f2f4]"
    >
      <div className="mx-auto w-full max-w-2xl px-3 pb-safe pt-3 sm:px-4">
        <div className="flex items-center gap-2">
          <h2 className="flex-1 text-lg font-black tracking-wide">
            {view === "branch" ? (
              <span className="bg-gradient-to-r from-[#e8c476] via-[#d6d6dc] to-[#55565e] bg-clip-text text-transparent">異界夢境</span>
            ) : (
              <span className="bg-gradient-to-r from-[#e8c476] via-[#d6d6dc] to-[#55565e] bg-clip-text text-transparent">武鬥大會</span>
            )}
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#9c9ca4]/30 bg-white/[0.06] px-2.5 py-1 text-sm font-black tabular-nums">
            <Gem size={14} className="text-[#7dd3fc]" aria-hidden /> {data.diamonds}
          </span>
          <button
            type="button" aria-label="關閉異界夢境"
            onClick={view === "budokai" ? () => setView("branch") : onClose}
            className="rounded-full border border-[#9c9ca4]/30 bg-white/[0.06] p-2 transition-transform active:scale-95"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        {view === "branch" ? (
          <div className="mt-4 space-y-3">
            <button
              type="button"
              aria-label="武鬥大會，契約護道者培養後挑戰入圍賽"
              onClick={() => setView("budokai")}
              className="relative block w-full overflow-hidden rounded-3xl border border-[#e8c476]/35 bg-gradient-to-br from-[#26272b] via-[#1e1f22] to-[#101112] p-4 text-left shadow-[0_12px_32px_rgba(0,0,0,0.5)] transition-transform active:scale-[0.99]"
            >
              <div className="pointer-events-none absolute -right-6 -top-8 text-[#55565e]/25">
                <Trophy size={150} aria-hidden />
              </div>
              <div className="relative">
                <div className="flex items-center gap-2 text-2xl font-black">
                  <Swords size={26} className="text-[#e8c476]" aria-hidden /> 武鬥大會
                </div>
                <p className="mt-1.5 text-sm font-bold text-[#c9c9cf]">
                  {bd.guardian
                    ? bd.guardian.ready
                      ? `「${bd.guardian.name}」已 ${bd.guardian.wins} 勝，挑戰${bd.roundLabels[bd.guardian.wins] ?? "決賽"}中`
                      : `「${bd.guardian.name}」培養中 第 ${bd.guardian.trainRound}/${bd.trainRounds} 回合`
                    : "契約護道者並培養之，挑戰成為異界最強者"}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-black text-[#9d9da6]">
                  <span className="rounded-full bg-white/[0.07] px-2 py-1">契約 {bd.totalContracts} 位</span>
                  <span className="rounded-full bg-white/[0.07] px-2 py-1">累計 {bd.totalWins} 勝</span>
                  <span className="rounded-full bg-white/[0.07] px-2 py-1">奪冠 {bd.championships} 次</span>
                </div>
              </div>
            </button>
          </div>
        ) : (
          <BudokaiTabs data={data} voiceOn={voiceOn} />
        )}
      </div>
    </div>
  );
}

function BudokaiTabs({ data, voiceOn }: { data: Room; voiceOn: boolean }) {
  const bd = data.budokai;
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"contract" | "arena" | "equipment" | "skills">(
    bd.battle ? "arena" : "contract",
  );
  const [notice, setNotice] = useState("");
  const [showIntro, setShowIntro] = useState(!bd.introSeen);
  const introSeen = useMutation({
    mutationFn: () => api.budokaiIntroSeen({}),
    onSuccess: (next) => queryClient.setQueryData(["room"], next),
    onError: () => undefined,
  });
  const closeIntro = () => {
    setShowIntro(false);
    if (!bd.introSeen) introSeen.mutate();
  };
  const onError = (e: unknown) =>
    setNotice(e instanceof Error ? e.message : "出了點問題，再試一次吧！");
  const apply = (next: Room) => {
    queryClient.setQueryData(["room"], next);
    setNotice("");
  };

  return (
    <div className="relative mt-3">
      <div className="grid grid-cols-4 gap-1.5" role="tablist" aria-label="武鬥大會分頁">
        {([
          ["contract", "契約"],
          ["arena", "武鬥大會"],
          ["equipment", "裝備屋"],
          ["skills", "技能屋"],
        ] as const).map(([id, label]) => (
          <button
            key={id} type="button" role="tab" aria-selected={tab === id}
            aria-label={`${label}分頁`} onClick={() => setTab(id)}
            className={`rounded-xl px-1 py-2.5 text-sm font-black transition-transform active:scale-95 ${
              tab === id
                ? "bg-gradient-to-b from-[#55565e] to-[#2e2f34] text-white shadow-[0_4px_14px_rgba(0,0,0,0.45)]"
                : "border border-[#9c9ca4]/25 bg-white/[0.05] text-[#c9c9cf]"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {notice && (
        <p role="alert" className="mt-2 rounded-xl border border-[#f0a0b8]/40 bg-[#5a1a2e]/60 px-3 py-2 text-sm font-bold text-[#ffd0dc]">
          {notice}
        </p>
      )}
      <div className="mt-3 pb-6">
        {tab === "contract" && <ContractTab data={data} apply={apply} onError={onError} goArena={() => setTab("arena")} />}
        {tab === "arena" && <ArenaTab data={data} apply={apply} onError={onError} goContract={() => setTab("contract")} voiceOn={voiceOn} />}
        {tab === "equipment" && <EquipmentTab data={data} apply={apply} onError={onError} />}
        {tab === "skills" && <SkillsTab data={data} apply={apply} onError={onError} />}
      </div>

      {showIntro && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-sm rounded-3xl border border-[#e8c476]/40 bg-gradient-to-b from-[#1c1d20] to-[#101112] p-5 shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
            <div className="flex items-center gap-2 text-lg font-black text-[#e8c476]">
              <Sparkles size={20} aria-hidden /> 武鬥大會
            </div>
            <p className="mt-3 text-[15px] font-bold leading-relaxed text-[#f2f2f4]">
              這似乎是我的夢境又像是現實？有個聲音告訴我只要能培養個強大的護道者，陸續打贏比賽就能拿到豐厚的獎勵。不管它是不是場夢，就來試試吧。
            </p>
            <button type="button" aria-label="開始武鬥大會" onClick={closeIntro} className={`${GOLD_BTN} mt-4 w-full py-3`}>
              試試吧
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** 人物半身卡圖（2026-12-24 新畫風，512x640 直式、名字在圖左下，不可鏡像翻轉）。 */
function FighterPortrait({ charId, alt, className, flip, lazy, wrapRef, children }: {
  charId: number; cls: Cls; alt: string; className: string;
  flip?: boolean; lazy?: boolean;
  wrapRef?: RefObject<HTMLDivElement | null>;
  children?: ReactNode;
}) {
  return (
    <div
      ref={wrapRef}
      className={`relative overflow-hidden rounded-xl border border-[#9c9ca4]/40 bg-[#303030] ${className}`}
    >
      <img
        src={BUDOKAI_PORTRAITS[charId]} alt={alt} loading={lazy ? "lazy" : undefined}
        className={`relative h-full w-full object-contain ${flip ? "-scale-x-100" : ""}`}
      />
      {children}
    </div>
  );
}

function GuardianCard({ g, bd }: { g: Guardian; bd: Budokai }) {
  const weapon = BUDOKAI_EQUIPMENT.find((e) => e.id === g.weaponId);
  const armor = BUDOKAI_EQUIPMENT.find((e) => e.id === g.armorId);
  return (
    <div className={PANEL}>
      <div className="flex gap-3">
        <FighterPortrait
          charId={g.charId} cls={g.cls} alt={`護道者${g.name}`}
          className="aspect-[4/5] h-48 w-[9.6rem] shrink-0"
        />
        <div className="min-w-0 flex-1">
          <NameBadges
            name={g.name} grade={g.grade} cls={g.cls}
            gender={g.gender} nameClass="text-lg"
          />
          <p className="mt-1 text-xs font-bold text-[#c9c9cf]">
            {g.ready
              ? `培養完成・${g.wins} 勝，下一戰 ${bd.roundLabels[g.wins] ?? "決賽"}`
              : `培養中 第 ${g.trainRound}/${bd.trainRounds} 回合`}
          </p>
          <div className="mt-2 space-y-1 text-xs font-bold text-[#c9c9cf]">
            <p className="flex flex-wrap items-center gap-1">
              武器：{weapon ? (
                <>
                  <span className="font-black">{weapon.name}</span>
                  <RarityBadge kind="equipment" price={weapon.price} />
                </>
              ) : "未裝備"}
            </p>
            <p className="flex flex-wrap items-center gap-1">
              衣裝：{armor ? (
                <>
                  <span className="font-black">{armor.name}</span>
                  <RarityBadge kind="equipment" price={armor.price} />
                </>
              ) : "未裝備"}
            </p>
            <p>
              技能：{g.skillIds.length === 0 ? "未學習" : g.skillIds.map((id, i) => {
                const skill = BUDOKAI_SKILLS.find((s) => s.id === id);
                return (
                  <span key={id}>
                    {i > 0 && "、"}
                    <span className="font-black">
                      {skill?.name ?? id}
                    </span>
                  </span>
                );
              })}
            </p>
          </div>
        </div>
      </div>
      <div className="mt-2.5">
        <StatsGrid stats={g.stats} effective={g.effective} />
      </div>
    </div>
  );
}

function ContractTab({ data, apply, onError, goArena }: {
  data: Room; apply: (r: Room) => void; onError: (e: unknown) => void; goArena: () => void;
}) {
  const bd = data.budokai;
  const g = bd.guardian;
  const [alloc, setAlloc] = useState<Record<StatKey, number>>({
    hp: 0, atk: 0, def: 0, hit: 0, eva: 0, crit: 0,
  });
  const [trainResult, setTrainResult] = useState<TrainResult | null>(null);
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const allocKey = g ? `${g.charId}:${g.trainRound}` : "none";
  const lastKey = useRef("");
  useEffect(() => {
    if (lastKey.current === allocKey) return;
    lastKey.current = allocKey;
    setAlloc({ hp: 0, atk: 0, def: 0, hit: 0, eva: 0, crit: 0 });
  }, [allocKey]);

  const contract = useMutation({
    mutationFn: (charId: number) => api.budokaiContract({ charId }),
    onSuccess: apply, onError,
  });
  const refresh = useMutation({
    mutationFn: () => api.budokaiRefresh({}),
    onSuccess: apply, onError,
  });
  const train = useMutation({
    mutationFn: () => api.budokaiTrain({ alloc }),
    onSuccess: (next) => {
      apply(next);
      setTrainResult(next.budokaiTrainResult);
    },
    onError,
  });
  const abandon = useMutation({
    mutationFn: () => api.budokaiAbandon({}),
    onSuccess: (next) => { apply(next); setConfirmAbandon(false); },
    onError,
  });
  const spent = Object.values(alloc).reduce((a, b) => a + b, 0);
  const busy = contract.isPending || refresh.isPending || train.isPending || abandon.isPending;
  // 契約候選高資質到低資質（2026-12-22 玩家指示）；同資質維持
  // 原隨機順序（sort 穩定）。契約以 charId 識別，排序不影響結算。
  const sortedCandidates = [...bd.candidates].sort(
    (a, b) => (GRADE_RANK[b.grade] ?? -1) - (GRADE_RANK[a.grade] ?? -1),
  );

  if (!g) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <p className="flex-1 text-sm font-black text-[#c9c9cf]">挑一位護道者契約</p>
          <button
            type="button" disabled={busy || data.diamonds < bd.refreshCost}
            aria-label={`刷新候選，${bd.refreshCost}鑽石`}
            onClick={() => refresh.mutate()} className={PURPLE_BTN}
          >
            <RefreshCw size={15} aria-hidden /> 刷新 <Gem size={14} aria-hidden />{bd.refreshCost}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {sortedCandidates.map((c) => (
            <div key={c.charId} className={`${PANEL} flex h-full flex-col`}>
              <FighterPortrait
                charId={c.charId} cls={c.cls} alt={`候選人${c.name}`} lazy
                className="mx-auto aspect-[4/5] w-full max-w-44 sm:max-w-52"
              />
              <div className="mt-2">
                <NameBadges name={c.name} grade={c.grade} cls={c.cls} gender={c.gender} />
              </div>
              <div className="mb-2.5 mt-2">
                <StatsGrid stats={c.stats} />
              </div>
              <button
                type="button" disabled={busy || data.diamonds < c.price}
                aria-label={`契約${c.name}，資質${c.grade}，${c.price}鑽石`}
                onClick={() => contract.mutate(c.charId)}
                className={`${GOLD_BTN} mt-auto w-full`}
              >
                契約 <Gem size={14} aria-hidden /> {c.price}
              </button>
            </div>
          ))}
        </div>
        {(bd.retired.length > 0 || bd.gradeUsage.some((u) => u.uses > 0)) && <RetiredList bd={bd} />}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <GuardianCard g={g} bd={bd} />
      {trainResult && (
        <div className="rounded-2xl border border-[#e8c476]/35 bg-[#3a2a10]/50 p-3">
          <p className="text-sm font-black text-[#e8c476]">
            第 {trainResult.round} 回合・{trainResult.event.title}
          </p>
          <p className="mt-1 text-sm font-bold leading-relaxed text-[#f2f2f4]">{trainResult.event.text}</p>
          <p className={`mt-1.5 text-sm font-black ${trainResult.event.delta >= 0 ? "text-[#8fe6b0]" : "text-[#ff9db0]"}`}>
            {STAT_ROWS.find((r) => r.key === trainResult.event.stat)?.label}
            {trainResult.event.delta >= 0 && !noPlus(trainResult.event.stat) ? " +" : " "}
            {trainResult.event.stat === "crit"
              ? `${trainResult.event.delta.toFixed(1)}`
              : Math.round(trainResult.event.delta)}
          </p>
        </div>
      )}
      {!g.ready ? (
        <div className={PANEL}>
          <div className="flex items-center gap-2">
            <p className="flex-1 text-sm font-black">
              第 {g.trainRound + 1}/{bd.trainRounds} 回合培養
            </p>
            <span className={`rounded-full px-2.5 py-1 text-xs font-black ${
              spent === bd.trainPoints ? "bg-[#1d4a2e] text-[#8fe6b0]" : "bg-white/[0.08] text-[#e8c476]"}`}>
              剩 {bd.trainPoints - spent} 點
            </span>
          </div>
          <div className="mt-2.5 space-y-1.5">
            {STAT_ROWS.map(({ key, label, per }) => (
              <div key={key} className="flex items-center gap-2 rounded-xl bg-white/[0.04] px-2.5 py-1.5">
                <span className="w-10 text-sm font-black">{label}</span>
                <span className="w-14 text-xs font-bold tabular-nums text-[#9d9da6]">
                  {fmtStat(key, g.stats[key])}
                </span>
                <span className="flex-1 text-[11px] font-bold text-[#7c7c85]">每點 {per}</span>
                <button
                  type="button" aria-label={`${label}減少一點`}
                  disabled={busy || alloc[key] <= 0}
                  onClick={() => setAlloc({ ...alloc, [key]: alloc[key] - 1 })}
                  className="rounded-lg border border-[#9c9ca4]/30 bg-white/[0.06] p-1.5 transition-transform active:scale-90 disabled:opacity-40"
                >
                  <Minus size={15} aria-hidden />
                </button>
                <span className="w-7 text-center text-base font-black tabular-nums text-[#e8c476]">
                  {alloc[key]}
                </span>
                <button
                  type="button" aria-label={`${label}增加一點`}
                  disabled={busy || spent >= bd.trainPoints}
                  onClick={() => setAlloc({ ...alloc, [key]: alloc[key] + 1 })}
                  className="rounded-lg border border-[#9c9ca4]/30 bg-white/[0.06] p-1.5 transition-transform active:scale-90 disabled:opacity-40"
                >
                  <Plus size={15} aria-hidden />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button" disabled={busy || spent !== bd.trainPoints}
            aria-label="完成本回合培養"
            onClick={() => train.mutate()}
            className={`${GOLD_BTN} mt-3 w-full py-3`}
          >
            {spent === bd.trainPoints ? "完成本回合" : `還剩 ${bd.trainPoints - spent} 點未分配`}
          </button>
        </div>
      ) : (
        <button type="button" aria-label="前往武鬥大會參賽" onClick={goArena} className={`${GOLD_BTN} w-full py-3`}>
          <Trophy size={17} aria-hidden /> 前往武鬥大會
        </button>
      )}
      {!bd.battle && (
        confirmAbandon ? (
          <div className="flex gap-2">
            <button
              type="button" disabled={busy} aria-label="確認解除契約"
              onClick={() => abandon.mutate()}
              className="flex-1 rounded-xl bg-gradient-to-b from-[#c22f35] to-[#7a1420] px-3 py-2.5 text-sm font-black text-white transition-transform active:scale-95 disabled:opacity-45"
            >
              確認解除（不退款）
            </button>
            <button
              type="button" aria-label="取消解除契約"
              onClick={() => setConfirmAbandon(false)}
              className="flex-1 rounded-xl border border-[#9c9ca4]/30 bg-white/[0.05] px-3 py-2.5 text-sm font-black transition-transform active:scale-95"
            >
              取消
            </button>
          </div>
        ) : (
          <button
            type="button" aria-label="解除契約"
            onClick={() => setConfirmAbandon(true)}
            className="w-full rounded-xl border border-[#9c9ca4]/20 bg-transparent px-3 py-2 text-xs font-bold text-[#7c7c85] transition-transform active:scale-95"
          >
            解除契約
          </button>
        )
      )}
      {(bd.retired.length > 0 || bd.gradeUsage.some((u) => u.uses > 0)) && <RetiredList bd={bd} />}
    </div>
  );
}

// 引退紀錄（2026-12-22 玩家指示）：角色只顯示名字＋資質
// （物理系/魔法系與性別標籤隱藏），最下面加各資質使用紀錄：
// 使用率=該資質使用次數/總使用次數、勝率=勝場/出戰場次，
// 累計由伺服器 gradeUsage 提供（舊存檔推算補齊）。
const fmtPct = (num: number, den: number): string => {
  if (den <= 0) return "—";
  const v = Math.round((num / den) * 1000) / 10;
  return `${Number.isInteger(v) ? v : v.toFixed(1)}%`;
};

function RetiredList({ bd }: { bd: Budokai }) {
  const totalUses = bd.gradeUsage.reduce((a, u) => a + u.uses, 0);
  return (
    <div className={PANEL}>
      <p className="text-sm font-black text-[#c9c9cf]">引退紀錄</p>
      {bd.retired.length > 0 && (
        <div className="mt-2 space-y-1.5">
          {bd.retired.map((r, i) => (
            <div key={`${r.retiredAt}-${i}`} className="flex items-center gap-2 rounded-xl bg-white/[0.04] px-2.5 py-1.5">
              <FighterPortrait
                charId={r.charId} cls={r.cls} alt={r.name} lazy
                className="aspect-[4/5] h-12 w-[2.4rem] shrink-0 rounded-lg"
              />
              <span className="font-black">{r.name}</span>
              <GradeBadge grade={r.grade} />
              <span className="flex-1 text-right text-xs font-bold text-[#9d9da6]">
                {r.wins} 勝・{r.result}
              </span>
              {r.result === "榮譽引退" && <Crown size={15} className="text-[#e8c476]" aria-hidden />}
            </div>
          ))}
        </div>
      )}
      <p className="mt-3.5 text-sm font-black text-[#c9c9cf]">使用紀錄</p>
      <div className="mt-2 space-y-1.5">
        <div className="grid grid-cols-[2.75rem_1fr_3.25rem_3.25rem] items-center gap-2 px-2.5 text-[11px] font-black text-[#7c7c85]">
          <span>資質</span>
          <span className="text-right">使用率</span>
          <span className="text-right">次數</span>
          <span className="text-right">勝率</span>
        </div>
        {bd.gradeUsage.map((u) => (
          <div
            key={u.grade}
            className={`grid grid-cols-[2.75rem_1fr_3.25rem_3.25rem] items-center gap-2 rounded-xl bg-white/[0.04] px-2.5 py-1.5 ${
              u.uses === 0 ? "opacity-45" : ""}`}
          >
            <span><GradeBadge grade={u.grade} /></span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-black/50">
                <span
                  className="block h-full rounded-full bg-gradient-to-r from-[#8a6a2a] to-[#e8c476]"
                  style={{ width: `${totalUses > 0 ? (u.uses / totalUses) * 100 : 0}%` }}
                />
              </span>
              <span className="w-11 shrink-0 text-right text-xs font-black tabular-nums text-[#f2f2f4]">
                {fmtPct(u.uses, totalUses)}
              </span>
            </span>
            <span className="text-right text-xs font-bold tabular-nums text-[#9d9da6]">
              {u.uses} 次
            </span>
            <span className="text-right text-xs font-black tabular-nums text-[#f2f2f4]">
              {fmtPct(u.wins, u.battles)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function HpBar({ hp, max, shield }: { hp: number; max: number; shield: number }) {
  const pct = Math.max(0, Math.min(100, (hp / Math.max(1, max)) * 100));
  return (
    <div>
      <div className="h-3 overflow-hidden rounded-full bg-black/50">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            pct > 50 ? "bg-gradient-to-r from-[#22a06b] to-[#4ade80]"
            : pct > 25 ? "bg-gradient-to-r from-[#d97706] to-[#fbbf24]"
            : "bg-gradient-to-r from-[#c22f35] to-[#f87171]"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-0.5 text-center text-[11px] font-black tabular-nums text-[#c9c9cf]">
        {hp} / {max}
        {shield > 0 && <span className="ml-1 text-[#7dd3fc]">護盾 {shield}</span>}
      </p>
    </div>
  );
}

const hexToRgba = (hex: string, alpha: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
};
// log「技能名」→ 特效身分（系別/類型/稀有度階級/元素/物理
// 造型），名字全表唯一。元素與造型逐招對照表在 budokaiFx。
const SKILL_FX_BY_NAME = new Map<string, SkillFxInfo>(
  BUDOKAI_SKILLS.map((s) => [s.name, {
    name: s.name,
    cls: s.cls === "magic" ? "magic" : "physical",
    type: s.type,
    tier: skillTierOf(s.price),
    element: skillElementOf(s.id, s.cls === "magic" ? "magic" : "physical"),
    form: s.cls === "physical" ? physicalFormOf(s.id) : undefined,
  }]),
);

/** 物理造型特效 (2026-12-21 玩家指示)：依名稱敘述分突刺直線/
 * 橫斬弧光/交錯斬/迴旋圓斬/連刺多點/重劈裂地/劍氣遠程/
 * 格擋架勢/蓄勢光環/疾走殘影/揚散煙塵，顏色走元素分類
 * （--fx-main 等），道數/粗細隨稀有度階級增加、華麗度不變。
 * --fx-dir 為攻擊方向（打右邊對手 +1、打左邊我方 -1）。 */
function PhysicalFormFx({ form, tier, durMs, sceneDur }: {
  form: PhysicalForm; tier: number; durMs: number; sceneDur: string;
}) {
  const slashDur = `${(durMs * 0.95) / 1000}s`;
  const shock = (width: string, delay = 0) => (
    <div
      className="bdk-sfx-shock"
      style={{ width, animationDuration: `${(durMs * 1.05) / 1000}s`, animationDelay: `${delay}ms` }}
    />
  );
  switch (form) {
    case "thrust": // 突刺：細長直線貫穿＋尖端閃光
      return (
        <>
          {Array.from({ length: [1, 1, 2, 2, 3, 3][tier] ?? 1 }, (_, i) => (
            <div
              key={i} className="bdk-sfx-thrust"
              style={{
                top: `${42 + (i - 1) * 9}%`, height: 3 + tier * 1.1,
                animationDuration: slashDur, animationDelay: `${i * durMs * 0.09}ms`,
              }}
            />
          ))}
          {tier >= 2 && shock("70%")}
        </>
      );
    case "cross": // 交錯斬：雙斜十字
      return (
        <>
          {Array.from({ length: ([1, 1, 2, 2, 3, 3][tier] ?? 1) * 2 }, (_, i) => (
            <div
              key={i} className="bdk-sfx-slash"
              style={{
                top: `${40 + Math.floor(i / 2) * 10}%`, height: 5 + tier * 2,
                animationDuration: slashDur, animationDelay: `${Math.floor(i / 2) * durMs * 0.08}ms`,
                "--ang": `${i % 2 === 0 ? -38 : 38}deg`,
              } as CSSProperties}
            />
          ))}
          {tier >= 2 && shock("92%")}
        </>
      );
    case "spin": // 迴旋圓斬：旋轉圓弧刃圈
      return (
        <>
          {Array.from({ length: tier >= 4 ? 2 : 1 }, (_, i) => (
            <div
              key={i} className="bdk-sfx-spin"
              style={{
                width: `${78 + tier * 7 - i * 26}%`,
                animationDuration: sceneDur, animationDelay: `${i * durMs * 0.12}ms`,
                "--spin": `${(i % 2 === 0 ? 1 : -1) * (240 + tier * 40)}deg`,
              } as CSSProperties}
            />
          ))}
          {tier >= 3 && shock("96%")}
        </>
      );
    case "multi": // 連刺多點：多處短刺閃點
      return (
        <>
          {Array.from({ length: 5 + tier * 2 }, (_, i) => (
            <div
              key={i} className="bdk-sfx-point"
              style={{
                left: `${18 + ((i * 29) % 58)}%`, top: `${22 + ((i * 37) % 52)}%`,
                width: `${22 + tier * 3}%`, height: 3 + tier * 0.9,
                animationDuration: slashDur, animationDelay: `${(i % 5) * durMs * 0.07}ms`,
                "--ang": `${-24 + ((i * 17) % 48)}deg`,
              } as CSSProperties}
            />
          ))}
        </>
      );
    case "heavy": // 重劈：垂直重斬＋衝擊波＋地面裂紋
      return (
        <>
          <div
            className="bdk-sfx-heavy"
            style={{ width: 7 + tier * 2.6, animationDuration: slashDur }}
          />
          {shock(`${84 + tier * 5}%`)}
          {Array.from({ length: 3 + Math.floor(tier / 2) }, (_, i) => (
            <div
              key={i} className="bdk-sfx-crack"
              style={{
                left: `${50 + (i - 1) * 13}%`, width: `${16 + tier * 3}%`,
                animationDuration: sceneDur, animationDelay: `${durMs * 0.18}ms`,
                "--ang": `${(i % 2 === 0 ? -1 : 1) * (14 + i * 7)}deg`,
              } as CSSProperties}
            />
          ))}
        </>
      );
    case "wave": // 劍氣：月牙劍氣飛射
      return (
        <>
          {Array.from({ length: tier >= 3 ? 2 : 1 }, (_, i) => (
            <div
              key={i} className="bdk-sfx-wave"
              style={{
                top: `${34 + i * 18}%`, width: `${46 + tier * 6}%`,
                animationDuration: slashDur, animationDelay: `${i * durMs * 0.14}ms`,
              }}
            />
          ))}
          {tier >= 2 && shock("80%", durMs * 0.2)}
        </>
      );
    case "guard": // 格擋/反擊架勢：前方弧形盾面＋衝擊環
      return (
        <>
          <div
            className="bdk-sfx-guard"
            style={{ width: `${72 + tier * 6}%`, animationDuration: sceneDur }}
          />
          {shock("88%")}
        </>
      );
    case "stance": // 蓄勢/回復：腳下光環＋上升光柱
      return (
        <>
          <div
            className="bdk-sfx-beam"
            style={{ width: `${20 + tier * 5}%`, animationDuration: sceneDur }}
          />
          <div
            className="bdk-sfx-aura"
            style={{ width: `${66 + tier * 6}%`, animationDuration: sceneDur }}
          />
        </>
      );
    case "dash": // 疾走/閃避：水平殘影線
      return (
        <>
          {Array.from({ length: 3 + Math.floor(tier / 2) }, (_, i) => (
            <div
              key={i} className="bdk-sfx-dash"
              style={{
                top: `${30 + i * 13}%`, height: 3 + tier * 0.8,
                animationDuration: slashDur, animationDelay: `${i * durMs * 0.06}ms`,
              }}
            />
          ))}
        </>
      );
    case "scatter": // 揚沙/煙霧：揚散塵霧
      return (
        <>
          <div className="bdk-sfx-cloud" style={{ animationDuration: sceneDur }} />
          {shock("76%")}
        </>
      );
    default: // slash 橫斬弧光（原造型）
      return (
        <>
          {tier >= 2 && shock("92%")}
          {Array.from({ length: [1, 2, 2, 3, 4, 5][tier] ?? 1 }, (_, i) => (
            <div
              key={i} className="bdk-sfx-slash"
              style={{
                top: `${[30, 48, 38, 58, 24][i] ?? 40}%`, height: 5 + tier * 2.2,
                animationDuration: slashDur, animationDelay: `${i * durMs * 0.07}ms`,
                "--ang": `${[-42, -18, 24, -55, 12][i] ?? -30}deg`,
              } as CSSProperties}
            />
          ))}
        </>
      );
  }
}

/** 人物圖上的戰鬥特效覆蓋層：普攻小閃光、爆擊大爆閃；技能依
 * 稀有度六階華麗遞增——物理依名稱造型（突刺/橫斬/迴旋/重劈/
 * 劍氣等，見 PhysicalFormFx）、魔法法陣圓環＋光束，顏色與
 * 粒子造型以元素為主（光金白光柱、暗紫黑漩渦、火紅橙火焰、
 * 冰藍白冰晶、雷黃紫電弧等）、類型為輔，技能名大字隨階級
 * 放大、神話加稀有度標籤。粒子普通約 4 顆→神話約 24 顆
 * （3/4 倍速封頂減量，見 fxParticleCount），只動
 * transform/opacity；動畫長度跟演出間隔（durMs，已含倍速）
 * 等比縮放，傷害數字留最短顯示時間，高倍速不卡也看得見。 */
function BattleFxOverlay({ fx, speed = 1, durMs = 300 }: {
  fx: HitFx; speed?: number; durMs?: number;
}) {
  const skill = fx.skill;
  if (fx.miss) {
    // 技能名改由舞台層 SkillNameBanner 顯示（人物框太窄會裁字）
    return (
      <span aria-hidden className="bdk-fx-dmg bdk-fx-miss text-xl" style={{ animationDuration: `${Math.max(0.45 / speed, 0.16)}s` }}>閃避！</span>
    );
  }
  if (!skill || !fx.full) {
    // 普攻 / 連擊後續擊：小特效（技能後續擊閃光帶元素色）
    const tint = skill ? skillFxColors(skill.cls, skill.type, skill.element) : null;
    return (
      <>
        <div
          aria-hidden
          className={fx.crit ? "bdk-fx-burst" : "bdk-fx-flash"}
          style={{
            animationDuration: `${Math.max(0.3 / speed, 0.1)}s`,
            ...(tint && !fx.crit
              ? { background: `radial-gradient(circle at 50% 42%, rgba(255,255,255,.85) 0%, ${hexToRgba(tint.main, 0.5)} 38%, transparent 68%)` }
              : {}),
          }}
        />
        <span
          aria-hidden
          className={`bdk-fx-dmg ${fx.crit ? "bdk-fx-dmg-crit text-4xl" : "text-2xl"}`}
          style={{ animationDuration: `${Math.max(0.45 / speed, 0.16)}s` }}
        >
          {fx.crit && <span className="block text-center text-lg">爆擊！</span>}
          {fx.dmg > 0 ? `-${fx.dmg}` : "擋下"}
        </span>
      </>
    );
  }

  const tier = skill.tier;
  const colors = skillFxColors(skill.cls, skill.type, skill.element);
  const sceneDur = `${(durMs * 1.25) / 1000}s`;
  const vars = {
    "--fx-main": colors.main,
    "--fx-sub": colors.sub,
    "--fx-deep": colors.deep,
    "--fx-glow": hexToRgba(colors.main, 0.16 + tier * 0.07),
    "--fx-glow-strong": hexToRgba(colors.main, 0.55 + tier * 0.08),
    "--fx-beam": hexToRgba(colors.main, 0.34 + tier * 0.05),
    // 攻擊方向：打右邊對手往右、打左邊我方往左（突刺/劍氣/殘影）
    "--fx-dir": fx.target === "opp" ? 1 : -1,
  } as CSSProperties;
  const particleCount = fxParticleCount(tier, speed);
  const particleShape = elementParticleClass(skill.element, skill.type);
  const particles = Array.from({ length: particleCount }, (_, i) => {
    const angle = (i * 137.5 * Math.PI) / 180;
    const dist = 30 + ((i * 53) % 46) + tier * 4;
    const size = 4 + ((i * 29) % 5) + tier * 0.7 + (particleShape ? 3 : 0);
    return (
      <span
        key={i}
        aria-hidden
        className={`bdk-sfx-particle ${particleShape} ${fx.cast || skill.element === "fire" ? "bdk-sfx-particle-rise" : ""}`}
        style={{
          width: size, height: size,
          background: i % 3 === 0 ? colors.main : colors.sub,
          animationDuration: `${(durMs * 1.15) / 1000}s`,
          animationDelay: `${(i % 6) * durMs * 0.045}ms`,
          "--dx": fx.cast ? `${((i * 41) % 90) - 45}px` : `${Math.cos(angle) * dist * 0.95}px`,
          "--dy": `${Math.sin(angle) * dist * 0.72 - 8}px`,
          "--rot": `${(i * 67) % 360}deg`,
        } as CSSProperties}
      />
    );
  });
  const ringCount = [1, 1, 2, 2, 3, 3][tier] ?? 1;
  return (
    <div aria-hidden className="bdk-sfx" style={vars}>
      <div className="bdk-sfx-glow" style={{ animationDuration: sceneDur }} />
      {skill.cls === "magic" ? (
        <>
          {/* 魔法基礎形狀：法陣圓環＋光束（光元素低階也有光柱） */}
          {(tier >= 2 || skill.element === "light") && (
            <div
              className="bdk-sfx-beam"
              style={{
                width: `${(skill.element === "light" ? 34 : 26) + tier * 7}%`,
                animationDuration: sceneDur,
              }}
            />
          )}
          {Array.from({ length: ringCount }, (_, i) => (
            <div
              key={i}
              className="bdk-sfx-ring"
              style={{
                width: `${[62, 92, 122][i] ?? 122}%`,
                borderStyle: i === 1 ? "dotted" : "dashed",
                borderWidth: 2 + tier * 0.4,
                animationDuration: sceneDur,
                animationDelay: `${i * durMs * 0.08}ms`,
                "--spin": `${(i % 2 === 0 ? 1 : -1) * (110 + tier * 30)}deg`,
              } as CSSProperties}
            />
          ))}
        </>
      ) : (
        <PhysicalFormFx
          form={skill.form ?? "slash"} tier={tier} durMs={durMs} sceneDur={sceneDur}
        />
      )}
      {/* 元素 motif：光柱（物理光招）/暗漩渦/雷電弧，疊在基礎形狀上 */}
      {skill.element === "light" && skill.cls === "physical" && skill.form !== "stance" && (
        <div
          className="bdk-sfx-beam"
          style={{ width: `${30 + tier * 6}%`, animationDuration: sceneDur }}
        />
      )}
      {skill.element === "dark" && tier >= 1 && (
        <div
          className="bdk-sfx-vortex"
          style={{ width: `${72 + tier * 8}%`, animationDuration: sceneDur }}
        />
      )}
      {skill.element === "lightning" && (
        <>
          {Array.from({ length: tier >= 3 ? 3 : 2 }, (_, i) => (
            <div
              key={i}
              className="bdk-sfx-bolt"
              style={{
                left: `${34 + i * 16}%`, height: `${52 + tier * 6}%`,
                animationDuration: `${(durMs * 0.9) / 1000}s`,
                animationDelay: `${i * durMs * 0.1}ms`,
              }}
            />
          ))}
        </>
      )}
      {skill.type === "shield" && (
        <div
          className="bdk-sfx-shock"
          style={{ width: "84%", animationDuration: `${(durMs * 1.05) / 1000}s` }}
        />
      )}
      {particles}
      {/* 技能名大字在舞台層 SkillNameBanner（人物框太窄會裁字） */}
      {fx.cast ? (
        fx.heal !== null && fx.heal !== undefined && fx.heal > 0 && (
          <span
            className="bdk-fx-dmg text-2xl"
            style={{
              top: "50%",
              color: "#bbf7d0",
              textShadow: "0 2px 0 rgba(20,83,45,.9), 0 0 16px rgba(74,222,128,.8)",
              animationDuration: `${(durMs * 1.2) / 1000}s`,
            }}
          >
            +{fx.heal}
          </span>
        )
      ) : (
        <span
          className={`bdk-fx-dmg ${fx.crit ? "bdk-fx-dmg-crit text-4xl" : "text-[26px]"}`}
          style={{ top: "54%", animationDuration: `${(durMs * 1.2) / 1000}s` }}
        >
          {fx.crit && <span className="block text-center text-lg">爆擊！</span>}
          {fx.dmg > 0 ? `-${fx.dmg}` : "擋下"}
        </span>
      )}
    </div>
  );
}

/** 技能名大字橫幅 (2026-12-21 玩家截圖指示)：原本放在人物
 * 特效覆蓋層裡，人物框寬僅約 65px、overflow 裁掉大字兩側。
 * 改放舞台層置中顯示，字級隨稀有度放大（15→29px）但以
 * 舞台寬度封頂（手機舞台約 366px、最長技能名 6 字，29px
 * 約 180px 完整可見），max-width 94% 不溢出舞台；z-index
 * 在人物與粒子之上不被遮，神話稀有度標籤一併置中不裁切。
 * 技能被閃開時小字顯示「技能名」。 */
function SkillNameBanner({ fx, durMs }: { fx: HitFx; durMs: number }) {
  const skill = fx.skill;
  if (!skill || (!fx.full && !fx.miss)) return null;
  const tier = skill.tier;
  const colors = skillFxColors(skill.cls, skill.type, skill.element);
  const nameSize = fx.miss
    ? 15
    : Math.min(
        [19, 21, 23, 26, 29, 32][tier] ?? 19,
        Math.floor(330 / Math.max(1, skill.name.length)),
      );
  return (
    <div
      aria-hidden
      className="bdk-sfx-namewrap bdk-sfx-namewrap-stage"
      style={{
        // 高倍速留最短 180ms，技能名閃得過也看得見、不裁字
        animationDuration: `${Math.max(durMs * 1.45, 180) / 1000}s`,
        "--fx-main": colors.main,
        "--fx-deep": colors.deep,
        "--fx-glow-strong": hexToRgba(colors.main, 0.55 + tier * 0.08),
      } as CSSProperties}
    >
      <span
        className={`bdk-sfx-name ${tier >= 4 && !fx.miss ? "bdk-sfx-name-strong" : ""}`}
        style={{ fontSize: nameSize }}
      >
        {fx.miss ? `「${skill.name}」` : skill.name}
      </span>
      {tier >= 5 && !fx.miss && (
        <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-black ${RARITY[5]?.badge ?? ""}`}>
          {RARITY[5]?.label}
        </span>
      )}
    </div>
  );
}

/** 開打前先載入出戰人像原圖，避免進舞台才閃現。 */
function preloadPortrait(charId: number) {
  const src = BUDOKAI_PORTRAITS[charId];
  if (src) new Image().src = src;
}

/** 場地舞台上的人物小卡片 (2026-12-21 玩家定案小卡片式)：
 * 原深灰底原圖不去背（去背會吃深色衣料破圖），縮至約原對戰
 * 圖 1/3 寬高（舞台高 62%），圓角邊框與契約卡質感統一
 * （rounded-xl＋銀灰邊＋#303030 底），人像 512x640 與卡片
 * 同為 4:5，完整放入不裁切（圖上有名字，不可鏡像翻轉）。，卡片底邊對齊擂台地面線（舞台底 6%）＋卡下
 * 柔影。外層 div 是震動/前衝動畫目標（WAAPI transform，震的
 * 是整張卡片），置中位移放內層避免被動畫 transform 覆蓋跳位；
 * 特效覆蓋層定位在卡片上（children 為卡片的同層、與卡片同
 * 尺寸，傷害數字不被卡片 overflow 裁掉）。 */
function StageFighter({ charId, name, flip, side, wrapRef, pose = "normal", instant = false, children }: {
  charId: number; name: string; flip?: boolean; side: "left" | "right";
  wrapRef: RefObject<HTMLDivElement | null>;
  // 奪冠演出 (2026-12-22 玩家指示)：champion 滑至舞台中央置中
  // 放大（高 62%→86%）、vanished 敗者原地消散消失；instant 為
  // 點按跳過演出時直接跳到最終姿態不跑過渡。
  pose?: "normal" | "champion" | "vanished"; instant?: boolean;
  children?: ReactNode;
}) {
  const poseClass = pose === "champion"
    ? "bottom-[4%] left-1/2 z-10 h-[86%] opacity-100"
    : pose === "vanished"
      ? `bottom-[6%] h-[62%] opacity-0 ${side === "left" ? "left-[23%]" : "left-[77%]"}`
      : `bottom-[6%] h-[62%] opacity-100 ${side === "left" ? "left-[23%]" : "left-[77%]"}`;
  return (
    <div
      ref={wrapRef}
      aria-hidden={pose === "vanished" || undefined}
      className={`absolute aspect-[4/5] ${poseClass} ${pose === "vanished" ? "pointer-events-none" : ""}`}
      style={{
        transition: instant
          ? "none"
          : "left .95s cubic-bezier(.22,1,.36,1), height .95s cubic-bezier(.22,1,.36,1), bottom .95s cubic-bezier(.22,1,.36,1), opacity .65s ease-out, filter .8s ease-out",
        ...(pose === "champion"
          ? { filter: "drop-shadow(0 0 22px rgba(245,197,66,.55))" }
          : pose === "vanished"
            ? { filter: "blur(6px) saturate(.3) brightness(1.6)" }
            : {}),
      }}
    >
      <div className="absolute inset-0 -translate-x-1/2">
        <div
          aria-hidden
          className="absolute -bottom-1 left-1/2 h-3 w-[88%] -translate-x-1/2 rounded-[100%] bg-black/45 blur-[3px]"
        />
        <div className={`relative h-full w-full overflow-hidden rounded-xl border bg-[#303030] ${
          pose === "champion"
            ? "border-[#e8c476]/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_0_0_1px_rgba(232,196,118,.45),0_14px_34px_rgba(0,0,0,0.6),0_0_34px_rgba(245,197,66,.45)]"
            : "border-[#9c9ca4]/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_10px_24px_rgba(0,0,0,0.55)]"}`}>
          <img
            src={BUDOKAI_PORTRAITS[charId]} alt={name} draggable={false}
            className={`relative h-full w-full select-none object-contain ${flip ? "-scale-x-100" : ""}`}
          />
        </div>
        {children}
      </div>
    </div>
  );
}

/** 奪冠皇冠加身演出 (2026-12-22 玩家指示)：決賽獲勝、終局
 * 命中特效演完後啟動，約 5 秒——敗者卡片消散、冠軍滑至舞台
 * 中央置中放大（StageFighter pose），金色光芒旋轉＋上升星屑
 * ＋金箔飄落，皇冠自上方降下加身（約 1.7 秒落定＋閃光衝擊
 * 波＋震動），右側直行「最強者！」逐字浮現。演出結束後冠軍
 * tableau（置中大卡＋皇冠＋直行字＋光芒餘暉）保留到離開，
 * 結算面板按鈕才解鎖；點按舞台可跳過（skipped 時所有動畫
 * 直接跳到最終狀態）。粒子位置以固定公式生成、每次相同，
 * 只動 transform/opacity，手機效能優先；reduced-motion 時
 * 靜態呈現最終 tableau、演出時間縮短（ArenaTab 控制）。 */
const CHAMP_SPARKS = Array.from({ length: 30 }, (_, i) => ({
  left: 6 + ((i * 37) % 88),
  size: 4 + ((i * 29) % 6),
  delay: ((i * 53) % 34) / 10,
  dur: 1.7 + ((i * 31) % 12) / 10,
  dx: ((i * 41) % 61) - 30,
}));
const CHAMP_CONFETTI = Array.from({ length: 20 }, (_, i) => ({
  left: 4 + ((i * 47) % 92),
  w: 5 + ((i * 17) % 5),
  delay: 0.4 + ((i * 43) % 30) / 10,
  dur: 2.3 + ((i * 23) % 12) / 10,
  sway: 14 + ((i * 19) % 26),
  color: ["#f6c453", "#ffe9a8", "#e8a33d", "#fff6d8", "#d97706"][i % 5] ?? "#f6c453",
}));
function ChampionCelebration({ skipped }: { skipped: boolean }) {
  return (
    <div aria-hidden className={skipped ? "bdk-champ-skip" : undefined}>
      {/* 後層：暗角＋旋轉金色光芒＋冠軍背後光暈＋衝擊波（在人物卡之下） */}
      <div className="pointer-events-none absolute inset-0 z-[5]">
        <div className="bdk-champ-vignette" />
        <div className="bdk-champ-rays" />
        <div className="bdk-champ-halo" />
        <div className="bdk-champ-ring" style={{ animationDelay: ".15s" }} />
        <div className="bdk-champ-ring" style={{ animationDelay: "1.62s" }} />
        <div className="bdk-champ-flash" />
      </div>
      {/* 前層：星屑、金箔、皇冠、直行字（在人物卡之上） */}
      <div className="pointer-events-none absolute inset-0 z-20">
        {CHAMP_SPARKS.map((p, i) => (
          <span
            key={`s${i}`} className="bdk-champ-spark"
            style={{
              left: `${p.left}%`, width: p.size, height: p.size,
              animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s`,
              "--dx": `${p.dx}px`,
            } as CSSProperties}
          />
        ))}
        {CHAMP_CONFETTI.map((p, i) => (
          <span
            key={`c${i}`} className="bdk-champ-confetti"
            style={{
              left: `${p.left}%`, width: p.w, height: p.w * 1.7,
              background: p.color,
              animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s`,
              "--sway": `${p.sway}px`,
            } as CSSProperties}
          />
        ))}
        <div className="bdk-champ-crown">
          <div className="bdk-champ-crown-bob">
            <Crown
              size={60} strokeWidth={1.7} aria-hidden
              className="fill-[#f6c453] text-[#92400e]"
            />
          </div>
          <span className="bdk-champ-crown-star" style={{ left: "-16%", top: "6%", animationDelay: "1.7s" }} />
          <span className="bdk-champ-crown-star" style={{ right: "-18%", top: "18%", animationDelay: "1.95s", width: 13, height: 13 }} />
          <span className="bdk-champ-crown-star" style={{ left: "42%", top: "-14%", animationDelay: "2.2s", width: 11, height: 11 }} />
        </div>
        <div className="bdk-champ-side-line" />
        <p className="bdk-champ-vertical">
          {["最", "強", "者", "！"].map((ch, i) => (
            <span key={ch} style={{ animationDelay: `${1.85 + i * 0.32}s` }}>{ch}</span>
          ))}
        </p>
      </div>
    </div>
  );
}

/** 舞台下方固定資訊區：名字/資質、系別/性別、血條、效果
 * 列皆固定高度，左右等高、手機不溢出（效果列空著也占高）。 */
function FighterInfo({ name, grade, cls, gender, hp, max, shield, effects, effectClass, className = "" }: {
  name: string; grade: string; cls: Cls; gender?: string;
  hp: number; max: number; shield: number;
  effects: { label: string; turns: number }[]; effectClass: string;
  className?: string;
}) {
  return (
    <div className={`${PANEL} transition-[opacity,filter] duration-700 ${className}`}>
      <NameBadges name={name} grade={grade} cls={cls} gender={gender} />
      <div className="mt-1.5">
        <HpBar hp={hp} max={max} shield={shield} />
      </div>
      <div className="mt-1 flex h-5 flex-wrap gap-1 overflow-hidden">
        {effects.map((e, i) => (
          <span key={i} className={`h-5 rounded-full px-1.5 py-0.5 text-[10px] font-black leading-4 ${effectClass}`}>
            {e.label}{e.turns > 0 ? ` ${e.turns}` : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

function ArenaTab({ data, apply, onError, goContract, voiceOn }: {
  data: Room; apply: (r: Room) => void; onError: (e: unknown) => void;
  goContract: () => void; voiceOn: boolean;
}) {
  const bd = data.budokai;
  const g = bd.guardian;
  const [lastResult, setLastResult] = useState<BattleResult | null>(null);
  // 戰鬥紀錄 (2026-12-21 玩家指示)：每行動一句總結、整場累積，
  // 紀錄區固定高度內部捲動，新紀錄自動捲到底，指令/技能按鈕
  // 位置不跳。換場（start 成功）清空重來。
  const [battleLog, setBattleLog] = useState<BattleResult["logLines"]>([]);
  const [finishedBattle, setFinishedBattle] = useState<Battle | null>(null);
  const [finishedGuardian, setFinishedGuardian] = useState<Guardian | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  // 戰鬥特效 (2026-12-21 玩家指示)：命中被打方小震動＋小閃光＋
  // 傷害數字，爆擊大震動＋大爆閃＋震屏，手機同步震動（跟大
  // 聲音開關、不另加音效）；技能依稀有度六階追加華麗特效
  // （物理斬擊/魔法法陣、技能名大字，傳奇以上震屏），連擊
  // 只第一擊全套。逐擊演出但總長壓在約 1.6 秒內不拖節奏。
  const [fx, setFx] = useState<(HitFx & { key: number; durMs: number }) | null>(null);
  const [fxBusy, setFxBusy] = useState(false);
  // 奪冠皇冠加身演出 (2026-12-22 玩家指示)：決賽獲勝後先等
  // 終局命中特效演完（championReady 由特效序列結束時點亮），
  // 再播約 5 秒演出（敗者消散、冠軍置中放大、皇冠加身、
  // 直行「最強者！」）；演完或點按舞台跳過（celebrationDone）
  // 後結算按鈕才解鎖，冠軍 tableau 保留。換場/出招時重置。
  const [championReady, setChampionReady] = useState(false);
  const [celebrationDone, setCelebrationDone] = useState(false);
  const [celebrationSkipped, setCelebrationSkipped] = useState(false);
  const resetCelebration = () => {
    setChampionReady(false); setCelebrationDone(false); setCelebrationSkipped(false);
  };
  const voiceOnRef = useRef(voiceOn);
  voiceOnRef.current = voiceOn;
  const championResult = !!lastResult?.finished && lastResult.retired === "champion";
  const celebrationActive = championResult && championReady;
  const celebrationPlaying = celebrationActive && !celebrationDone;
  const skipCelebration = () => { setCelebrationSkipped(true); setCelebrationDone(true); };
  // 演出約 5 秒（reduced-motion 縮為 1.2 秒靜態 tableau）；
  // 皇冠落定（約 1.65 秒）時小震動，跟大聲音開關。
  useEffect(() => {
    if (!celebrationActive || celebrationDone) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const doneTimer = setTimeout(() => setCelebrationDone(true), reduced ? 1200 : 5000);
    const vibTimer = setTimeout(() => {
      if (voiceOnRef.current && "vibrate" in navigator) navigator.vibrate([70, 40, 140]);
    }, reduced ? 0 : 1650);
    return () => { clearTimeout(doneTimer); clearTimeout(vibTimer); };
  }, [celebrationActive, celebrationDone]);
  const [autoBattle, setAutoBattle] = useState<boolean>(() => {
    try { return localStorage.getItem("budokai-auto-battle") === "1"; } catch { return false; }
  });
  const toggleAutoBattle = () => {
    setAutoBattle((prev) => {
      try { localStorage.setItem("budokai-auto-battle", prev ? "0" : "1"); } catch { /* 記不住就算了 */ }
      return !prev;
    });
  };
  // 戰鬥倍速 (2026-12-21 玩家指示，同日由 1/2 倍擴為 1/2/3/4
  // 倍)：點按循環切換、記住選擇下場沿用（舊存的 2 照常讀 2、
  // 任何舊值由 parseBattleSpeed 夾進 1~4）；特效間隔/動畫/
  // 震動/自動出招間隔/紀錄捲動等比縮放，3/4 倍速粒子減量、
  // 震動封頂節流不連震，公式與冷卻回合數不變，BGM 不變調。
  // 可與自動戰鬥同時開，戰鬥中切換即時生效不重開（自動間隔
  // 立刻重排、進行中的特效序列下一擊起套用新倍速）。
  const [battleSpeed, setBattleSpeed] = useState<BattleSpeed>(() => {
    try {
      return parseBattleSpeed(localStorage.getItem("budokai-battle-speed"));
    } catch { return 1; }
  });
  const speedRef = useRef(battleSpeed);
  speedRef.current = battleSpeed;
  const toggleBattleSpeed = () => {
    setBattleSpeed((prev) => {
      const next = nextBattleSpeed(prev);
      try { localStorage.setItem("budokai-battle-speed", String(next)); } catch { /* 記不住就算了 */ }
      return next;
    });
  };
  // 高倍速震動節流：上次震動時刻，3 倍速至少間隔 200ms、
  // 4 倍速 300ms（爆擊可突破），避免連續震。
  const lastVibrateAtRef = useRef(0);
  const playerImgRef = useRef<HTMLDivElement>(null);
  const oppImgRef = useRef<HTMLDivElement>(null);
  // 場地舞台 (2026-12-21 場地圖實裝)：每場隨機抽 1 張（同場
  // 不換、下一場重抽且不與上一場重複），以戰鬥鍵記在
  // localStorage，離開分頁再回來同場還是同一張。震動只震
  // 人物小卡片，爆擊/傳奇以上技能才微震舞台（stageRef）。
  const stageRef = useRef<HTMLDivElement>(null);
  const [arenaIdx, setArenaIdx] = useState(() =>
    Math.floor(Math.random() * BUDOKAI_ARENAS.length));
  const arenaIdxRef = useRef(arenaIdx);
  arenaIdxRef.current = arenaIdx;
  const arenaKeyRef = useRef<string | null>(null);
  const pickArena = (key: string, avoidPrev: boolean) => {
    let idx = Math.floor(Math.random() * BUDOKAI_ARENAS.length);
    if (avoidPrev && BUDOKAI_ARENAS.length > 1) {
      idx = Math.floor(Math.random() * (BUDOKAI_ARENAS.length - 1));
      if (idx >= arenaIdxRef.current) idx += 1;
    }
    arenaKeyRef.current = key;
    setArenaIdx(idx);
    try { localStorage.setItem(`budokai-arena:${key}`, String(idx)); } catch { /* 記不住就算了 */ }
  };

  useEffect(() => {
    if (!lastResult) return;
    const hits = battleHitFx(lastResult.entries, (name) => SKILL_FX_BY_NAME.get(name));
    if (hits.length === 0) { setChampionReady(true); return; }
    const baseDurations = hitFxDurations(hits);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    setFxBusy(true);
    const baseKey = Date.now() * 10;
    // 逐擊鏈式排程：每擊讀當下倍速，戰鬥中切換倍速下一擊
    // 即時生效、不重開序列；下一擊先排好，演出分支 return
    // 不影響排程。
    const step = (i: number) => {
      if (cancelled) return;
      const hit = hits[i];
      if (!hit) {
        timers.push(setTimeout(() => {
          // 終局特效演完：若這場是奪冠，接著播皇冠加身演出
          if (!cancelled) { setFx(null); setFxBusy(false); setChampionReady(true); }
        }, 120 / speedRef.current));
        return;
      }
      const speed = speedRef.current;
      const dur = Math.max(40, Math.round((baseDurations[i] ?? 280) / speed));
      timers.push(setTimeout(() => step(i + 1), dur));
      setFx({ ...hit, key: baseKey + i, durMs: dur });
      const pattern = hitVibratePattern(hit, speed);
      if (pattern !== null && voiceOn && "vibrate" in navigator) {
        const now = Date.now();
        const minGap = speed >= 4 ? 300 : speed === 3 ? 200 : 0;
        if (hit.crit || now - lastVibrateAtRef.current >= minGap) {
          lastVibrateAtRef.current = now;
          navigator.vibrate(pattern);
        }
      }
      if (reduced || hit.miss) return;
      const targetEl = hit.target === "player" ? playerImgRef.current : oppImgRef.current;
      const casterEl = hit.caster === "player" ? playerImgRef.current : oppImgRef.current;
      const tier = hit.skill?.tier ?? 0;
      const fullSkill = !!hit.skill && hit.full;
      const shake = (el: HTMLDivElement | null, amp: number, ms: number) => {
        el?.animate([
          { transform: "translate(0, 0)" },
          { transform: `translate(${-amp}px, ${amp * 0.35}px) rotate(${-amp * 0.16}deg)` },
          { transform: `translate(${amp * 0.8}px, ${-amp * 0.25}px) rotate(${amp * 0.12}deg)` },
          { transform: `translate(${-amp * 0.5}px, ${amp * 0.15}px)` },
          { transform: "translate(0, 0)" },
        ], { duration: ms / speed, easing: "ease-out" });
      };
      // 施放者小前衝（我方在左往右衝、對手在右往左衝）
      const lunge = (dist: number, ms: number) => {
        const dir = hit.caster === "player" ? 1 : -1;
        casterEl?.animate([
          { transform: "translateX(0)" },
          { transform: `translateX(${dir * dist}px)` },
          { transform: "translateX(0)" },
        ], { duration: ms / speed, easing: "ease-out" });
      };
      if (hit.cast && hit.target === hit.caster) {
        // 補血/護盾/增益：施放者上浮，階級越高越明顯
        const hop = 3 + tier * 1.6;
        targetEl?.animate([
          { transform: "translateY(0)" },
          { transform: `translateY(${-hop}px)` },
          { transform: "translateY(0)" },
        ], { duration: (340 + tier * 40) / speed, easing: "ease-out" });
        return;
      }
      if (hit.cast) {
        // 弱化：對手小抖、施放者小前衝
        shake(targetEl, 3 + tier * 1.4, 300 + tier * 30);
        lunge(7 + tier * 1.5, 280);
        return;
      }
      // 被打方抖動：爆擊與高稀有度技能幅度/時間明顯更大
      const amp = fullSkill
        ? Math.max(hit.crit ? 14 : 5, 6 + tier * 2.4 + (hit.crit ? 4 : 0))
        : hit.crit ? 14 : 5;
      shake(targetEl, amp, fullSkill ? 300 + tier * 45 + (hit.crit ? 120 : 0) : hit.crit ? 480 : 260);
      lunge(
        fullSkill ? Math.max(hit.crit ? 16 : 9, 10 + tier * 2) : hit.crit ? 16 : 9,
        hit.crit ? 340 : 240,
      );
      // 震屏：爆擊，或傳奇以上技能全套（階級越高越強）
      if (hit.crit || (fullSkill && tier >= 4)) {
        const px = (hit.crit ? 4 : 0) + (fullSkill && tier >= 4 ? (tier - 3) * 2.6 : 0);
        stageRef.current?.animate([
          { transform: "translate(0, 0)" },
          { transform: `translate(${-px}px, ${px * 0.5}px)` },
          { transform: `translate(${px}px, ${-px * 0.5}px)` },
          { transform: `translate(${-px * 0.5}px, ${px * 0.25}px)` },
          { transform: "translate(0, 0)" },
        ], { duration: 420 / speed, easing: "ease-out" });
      }
    };
    step(0);
    return () => { cancelled = true; timers.forEach(clearTimeout); };
  }, [lastResult, voiceOn]);

  const start = useMutation({
    mutationFn: () => api.budokaiStartBattle({}),
    onSuccess: (next) => {
      apply(next); setLastResult(null); setBattleLog([]); setFinishedBattle(null);
      resetCelebration();
      // 新的一場重抽場地（不與上一場重複）
      const nb = next.budokai.battle;
      const ng = next.budokai.guardian;
      if (nb && ng) {
        pickArena(`${ng.charId}:${nb.opponent.charId}:${nb.roundLabel}`, true);
        preloadPortrait(nb.opponent.charId);
      }
    },
    onError,
  });
  const move = useMutation({
    mutationFn: (m: string) => api.budokaiBattleMove({ move: m }),
    onSuccess: (next) => {
      const result = next.budokaiBattleResult;
      if (result?.finished) {
        setFinishedBattle(bd.battle);
        setFinishedGuardian(g);
      }
      resetCelebration();
      apply(next);
      setLastResult(result);
      if (result?.logLines.length) {
        setBattleLog((prev) => [...prev, ...result.logLines].slice(-80));
      }
    },
    onError,
  });
  // 新紀錄自動捲到底（固定高度紀錄區內部捲動）。
  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: speedRef.current >= 2 ? "auto" : "smooth" });
  }, [battleLog]);

  const battle = bd.battle ?? finishedBattle;
  const fighter = g ?? finishedGuardian;
  const busy = start.isPending || move.isPending || fxBusy || celebrationPlaying;

  // 場地選定：同場固定（localStorage 記戰鬥鍵），換場才重抽；
  // 護道者與對手人像原圖先預載，開打不閃爍。
  const battleKey = battle && fighter
    ? `${fighter.charId}:${battle.opponent.charId}:${battle.roundLabel}` : null;
  useEffect(() => {
    if (g) preloadPortrait(g.charId);
  }, [g]);
  useEffect(() => {
    if (!battleKey || !battle || arenaKeyRef.current === battleKey) return;
    preloadPortrait(battle.opponent.charId);
    try {
      const saved = localStorage.getItem(`budokai-arena:${battleKey}`);
      if (saved !== null) {
        arenaKeyRef.current = battleKey;
        setArenaIdx(Math.abs(Number(saved)) % BUDOKAI_ARENAS.length);
        return;
      }
    } catch { /* 讀不到就重抽 */ }
    pickArena(battleKey, false);
    // pickArena 只用 refs 與 setState，battleKey 變化才需要跑
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [battleKey]);

  // 自動戰鬥 (2026-12-21 玩家指示)：開啟後我方回合自動出招
  // （pickAutoMove），特效演完再下一步，推進到戰鬥結束；任何
  // 回合都可隨時開關切回手動。防拖局由 server 保證戰鬥必在
  // 99 回合內結束（2026-12-22 狂暴/極限領域），不再用自動回合上限保護——
  // 舊上限 160 會在 161 回合強制關閉且打不開（玩家回報 bug）。
  const moveMutateRef = useRef(move.mutate);
  moveMutateRef.current = move.mutate;
  useEffect(() => {
    if (!autoBattle || !bd.battle || !g || busy) return;
    const b = bd.battle;
    const timer = setTimeout(() => {
      moveMutateRef.current(pickAutoMove({
        skillIds: g.skillIds,
        cooldowns: b.cooldowns,
        playerHpPct: b.playerHp / Math.max(1, b.playerMaxHp),
        oppHpPct: b.oppHp / Math.max(1, b.oppMaxHp),
        playerShield: b.playerShield,
        turn: b.turn,
        skillType: (id) => BUDOKAI_SKILLS.find((sk) => sk.id === id)?.type,
        skillPrice: (id) => BUDOKAI_SKILLS.find((sk) => sk.id === id)?.price ?? 0,
      }));
    }, Math.max(150, 650 / battleSpeed));
    return () => clearTimeout(timer);
  }, [autoBattle, bd.battle, g, busy, battleSpeed]);

  if (!battle || !fighter) {
    return (
      <div className="space-y-3">
        <div className={PANEL}>
          <div className="grid grid-cols-5 gap-1.5">
            {bd.roundLabels.map((label, i) => (
              <span key={label} className={`rounded-full px-1 py-1 text-center text-[11px] font-black whitespace-nowrap ${
                g && i < g.wins ? "bg-[#1d4a2e] text-[#8fe6b0]"
                : g && i === g.wins ? "bg-gradient-to-b from-[#e8c476] to-[#b8860b] text-[#2a1a00]"
                : "bg-white/[0.07] text-[#7c7c85]"}`}>
                {label}
              </span>
            ))}
          </div>
          <div className="mt-3 space-y-1">
            {bd.roundLabels.map((label, i) => (
              <p key={label} className="flex justify-between rounded-lg bg-white/[0.04] px-2.5 py-1.5 text-xs font-bold text-[#c9c9cf]">
                <span>{label}勝利獎勵</span>
                {(bd.rewards[i] ?? 0) > 0 ? (
                  <span className="tabular-nums">
                    <Gem size={12} className="mr-0.5 inline text-[#7dd3fc]" aria-hidden />
                    {bd.rewards[i]}
                  </span>
                ) : (
                  <span>無獎勵</span>
                )}
              </p>
            ))}
          </div>
        </div>
        {g ? (
          <>
            <GuardianCard g={g} bd={bd} />
            {g.ready ? (
              <button
                type="button" disabled={busy}
                aria-label={`參賽${bd.roundLabels[g.wins] ?? "決賽"}`}
                onClick={() => start.mutate()}
                className={`${GOLD_BTN} w-full py-3.5 text-base`}
              >
                <Swords size={18} aria-hidden /> 參賽 {bd.roundLabels[g.wins] ?? "決賽"}
              </button>
            ) : (
              <button type="button" aria-label="前往契約頁培養" onClick={goContract} className={`${PURPLE_BTN} w-full py-3`}>
                培養中 第 {g.trainRound}/{bd.trainRounds} 回合，先養完再參賽
              </button>
            )}
          </>
        ) : (
          <button type="button" aria-label="前往契約頁" onClick={goContract} className={`${PURPLE_BTN} w-full py-3`}>
            還沒有護道者，先去契約一位
          </button>
        )}
        {(bd.retired.length > 0 || bd.gradeUsage.some((u) => u.uses > 0)) && <RetiredList bd={bd} />}
      </div>
    );
  }

  const opp = battle.opponent;
  const finished = lastResult?.finished ?? false;
  // 終局血量以結果推估顯示（伺服器已清除戰鬥）：贏家保底、輸家歸零
  const playerHp = bd.battle ? battle.playerHp : lastResult?.won ? Math.max(1, battle.playerHp) : 0;
  const oppHp = bd.battle ? battle.oppHp : lastResult?.won ? 0 : Math.max(1, battle.oppHp);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <p className="flex-1 text-center text-sm font-black text-[#e8c476]">
          {battle.roundLabel}・第 {battle.turn} 回合
          {battle.frenzyMult > 1 && (
            <span className="ml-1.5 inline-block rounded-full bg-gradient-to-b from-[#c22f35] to-[#7a1420] px-2 py-0.5 align-middle text-[11px] font-black text-white shadow-[0_2px_10px_rgba(194,47,53,0.55)]">
              {battle.frenzyMult >= 4 ? "極限領域" : "狂暴領域"}
            </span>
          )}
        </p>
        <button
          type="button" aria-pressed={autoBattle}
          aria-label={autoBattle ? "關閉自動戰鬥" : "開啟自動戰鬥"}
          onClick={toggleAutoBattle}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-black transition-transform active:scale-95 ${
            autoBattle
              ? "border-[#e8c476]/60 bg-gradient-to-b from-[#e8c476] to-[#b8860b] text-[#2a1a00]"
              : "border-[#9c9ca4]/35 bg-white/[0.06] text-[#c9c9cf]"}`}
        >
          <span className={`h-2 w-2 rounded-full ${autoBattle ? "bg-[#2a1a00]" : "bg-[#7c7c85]"}`} aria-hidden />
          自動戰鬥{autoBattle ? "開" : "關"}
        </button>
        <button
          type="button" aria-pressed={battleSpeed > 1}
          aria-label={`戰鬥倍速，目前${battleSpeed}倍速，點按切換為${nextBattleSpeed(battleSpeed)}倍速`}
          onClick={toggleBattleSpeed}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-black tabular-nums transition-transform active:scale-95 ${
            battleSpeed > 1
              ? "border-[#e8c476]/60 bg-gradient-to-b from-[#e8c476] to-[#b8860b] text-[#2a1a00]"
              : "border-[#9c9ca4]/35 bg-white/[0.06] text-[#c9c9cf]"}`}
        >
          {battleSpeed}倍速
        </button>
      </div>
      {/* 場地舞台：隨機場地圖全幅背景，左右人物小卡片對峙於擂台 */}
      <div
        ref={stageRef}
        className="relative h-52 overflow-hidden rounded-3xl border border-[#9c9ca4]/25 shadow-[0_12px_32px_rgba(0,0,0,0.5)] sm:h-72"
      >
        <img
          src={BUDOKAI_ARENAS[arenaIdx]} alt="" aria-hidden draggable={false}
          className="absolute inset-0 h-full w-full select-none object-cover object-[center_62%]"
        />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/35 to-transparent" />
        {/* 奪冠演出：敗者卡片消散、冠軍移至中央置中放大＋皇冠加身 */}
        {celebrationActive && <ChampionCelebration skipped={celebrationSkipped} />}
        <StageFighter
          charId={fighter.charId} name={fighter.name} side="left" wrapRef={playerImgRef}
          pose={celebrationActive ? "champion" : "normal"} instant={celebrationSkipped}
        >
          {fx?.target === "player" && <BattleFxOverlay key={fx.key} fx={fx} speed={battleSpeed} durMs={fx.durMs} />}
        </StageFighter>
        <StageFighter
          charId={opp.charId} name={opp.name} side="right" wrapRef={oppImgRef}
          pose={celebrationActive ? "vanished" : "normal"} instant={celebrationSkipped}
        >
          {fx?.target === "opp" && <BattleFxOverlay key={fx.key} fx={fx} speed={battleSpeed} durMs={fx.durMs} />}
        </StageFighter>
        {fx && <SkillNameBanner key={fx.key} fx={fx} durMs={fx.durMs} />}
        {celebrationPlaying && (
          <button
            type="button" aria-label="跳過奪冠特效" onClick={skipCelebration}
            className="absolute inset-0 z-30 cursor-pointer"
          >
            <span aria-hidden className="absolute bottom-2 right-2.5 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-black text-[#ffe9a8]">
              點按跳過
            </span>
          </button>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <FighterInfo
          name={fighter.name} grade={fighter.grade} cls={fighter.cls}
          gender={fighter.gender}
          hp={playerHp} max={battle.playerMaxHp} shield={battle.playerShield}
          effects={battle.playerEffects} effectClass="bg-[#33343a] text-[#d6d6dc]"
          className={celebrationActive ? "border-[#e8c476]/70 shadow-[0_0_22px_rgba(245,197,66,.35)]" : ""}
        />
        <FighterInfo
          name={opp.name} grade={opp.grade} cls={opp.cls}
          gender={opp.gender}
          hp={oppHp} max={battle.oppMaxHp} shield={battle.oppShield}
          effects={battle.oppEffects} effectClass="bg-[#5a1a2e] text-[#ffb8cc]"
          className={celebrationActive ? "opacity-45 saturate-50" : ""}
        />
      </div>

      {/* 戰鬥紀錄：固定高度（h-24）內部捲動，每行動一句總結
          累積顯示；開打前也占同高，指令/技能按鈕位置不跳。 */}
      <div
        ref={logRef} role="log" aria-label="戰鬥紀錄"
        className="h-24 space-y-1 overflow-y-auto overscroll-contain rounded-2xl border border-[#9c9ca4]/20 bg-black/30 p-2.5"
      >
        {battleLog.length === 0 ? (
          <p className="text-[13px] font-bold leading-snug text-[#9d9da6]">戰鬥開始，選擇指令！</p>
        ) : battleLog.map((e, i) => (
          <p key={i} className={`text-[13px] font-bold leading-snug ${
            e.text.includes("狂暴領域") || e.text.includes("極限領域") || e.text.includes("強制判定")
              ? "font-black text-[#ffd166]"
              : e.side === "player" ? "text-[#ececf0]" : e.side === "opp" ? "text-[#ffc4d4]" : "text-[#9d9da6]"}`}>
            {e.text}
            {e.dmg !== null && e.dmg > 0 && (
              <span className={`ml-1 font-black tabular-nums ${e.crit ? "text-base text-[#ffd166]" : "text-[#ff9db0]"}`}>
                -{e.dmg}{e.crit && !e.text.includes("爆擊") ? " 爆擊！" : ""}
              </span>
            )}
            {e.heal !== null && e.heal > 0 && (
              <span className="ml-1 font-black tabular-nums text-[#8fe6b0]">+{e.heal}</span>
            )}
          </p>
        ))}
      </div>

      {finished && lastResult ? (
        <div className={`rounded-3xl border p-4 text-center ${
          lastResult.won
            ? "border-[#e8c476]/50 bg-gradient-to-b from-[#3a2a10]/70 to-[#17181a]"
            : "border-[#f0a0b8]/40 bg-gradient-to-b from-[#3a1020]/70 to-[#17181a]"}`}>
          <p className="text-xl font-black">
            {lastResult.retired === "champion" ? "🏆 冠軍！榮譽引退"
              : lastResult.won ? `${lastResult.roundLabel}勝利！`
              : `${lastResult.roundLabel}落敗・落敗引退`}
          </p>
          {lastResult.won && (
            <p className="mt-1.5 text-sm font-black text-[#e8c476]">
              獎勵 <Gem size={14} className="inline text-[#7dd3fc]" aria-hidden /> {lastResult.rewardDiamonds} 鑽石
            </p>
          )}
          {lastResult.won && !lastResult.retired && g ? (
            <button
              type="button" disabled={busy}
              aria-label={`繼續參賽${bd.roundLabels[g.wins] ?? "決賽"}`}
              onClick={() => start.mutate()}
              className={`${GOLD_BTN} mt-3 w-full py-3`}
            >
              <Swords size={17} aria-hidden /> 繼續 {bd.roundLabels[g.wins] ?? "決賽"}
            </button>
          ) : (
            <button
              type="button" aria-label="回契約頁"
              disabled={championResult && !celebrationDone}
              onClick={() => { setLastResult(null); setFinishedBattle(null); resetCelebration(); goContract(); }}
              className={`${GOLD_BTN} mt-3 w-full py-3 disabled:opacity-60`}
            >
              {championResult && !celebrationDone
                ? (celebrationActive ? "👑 皇冠加身中…" : "結算中…")
                : "契約新的護道者"}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button" disabled={busy || autoBattle} aria-label="普通攻擊"
            onClick={() => move.mutate("attack")}
            className="rounded-2xl bg-gradient-to-b from-[#c22f35] to-[#7a1420] px-3 py-3.5 text-base font-black text-white shadow-[0_6px_18px_rgba(194,47,53,0.4)] transition-transform active:scale-95 disabled:opacity-45"
          >
            <Swords size={17} className="mr-1 inline" aria-hidden /> 攻擊
          </button>
          <button
            type="button" disabled={busy || autoBattle} aria-label="防禦，本回合受傷減半並回復生命"
            onClick={() => move.mutate("defend")}
            className="rounded-2xl bg-gradient-to-b from-[#2f6e8a] to-[#1a4258] px-3 py-3.5 text-base font-black text-white shadow-[0_6px_18px_rgba(47,110,138,0.4)] transition-transform active:scale-95 disabled:opacity-45"
          >
            <Shield size={17} className="mr-1 inline" aria-hidden /> 防禦
          </button>
          {fighter.skillIds.map((id) => {
            const skill = BUDOKAI_SKILLS.find((s) => s.id === id);
            const cd = battle.cooldowns[id] ?? 0;
            const passive = skill?.type === "revive";
            return (
              <button
                key={id} type="button" disabled={busy || autoBattle || cd > 0 || passive}
                aria-label={passive
                  ? `被動技能${skill?.name ?? id}，${battle.playerReviveUsed ? "本場已重生" : "致命時自動重生一次"}`
                  : `技能${skill?.name ?? id}${cd > 0 ? `，冷卻${cd}回合` : ""}`}
                onClick={() => move.mutate(id)}
                className="rounded-2xl border border-[#e8c476]/40 bg-gradient-to-b from-[#3a3b40] to-[#1c1d20] px-3 py-3 text-sm font-black text-[#f2f2f4] shadow-[0_6px_18px_rgba(0,0,0,0.45)] transition-transform active:scale-95 disabled:opacity-45"
              >
                <span>
                  {skill?.name ?? id}
                </span>
                <span className="block text-[11px] font-bold text-[#d6d6dc]">
                  {passive
                    ? (battle.playerReviveUsed ? "被動・已重生" : "被動・重生一次")
                    : cd > 0 ? `冷卻 ${cd} 回合` : `冷卻 ${skill?.cooldown ?? 0} 回合`}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function statChips(stats: Stats) {
  return STAT_ROWS.filter(({ key }) => stats[key] !== 0).map(({ key, label }) => (
    <span key={key} className={`rounded-md px-1.5 py-0.5 text-[11px] font-black tabular-nums ${
      stats[key] > 0 ? "bg-[#1d4a2e] text-[#8fe6b0]" : "bg-[#5a1a2e] text-[#ff9db0]"}`}>
      {label} {stats[key] > 0 && !noPlus(key) ? "+" : ""}{key === "crit" ? `${stats[key].toFixed(1)}` : Math.round(stats[key])}
    </span>
  ));
}

function ShopHeader({ title, count, refreshCost, diamonds, busy, onRefresh }: {
  title: string; count: number; refreshCost: number; diamonds: number;
  busy: boolean; onRefresh: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <p className="flex-1 text-sm font-black text-[#c9c9cf]">
        {title}貨架 {count} 件
      </p>
      <button
        type="button" disabled={busy || diamonds < refreshCost}
        aria-label={`刷新${title}貨架，${refreshCost}鑽石`}
        onClick={onRefresh} className={PURPLE_BTN}
      >
        <RefreshCw size={15} aria-hidden /> 刷新 <Gem size={14} aria-hidden />{refreshCost}
      </button>
    </div>
  );
}

function EquipmentTab({ data, apply, onError }: {
  data: Room; apply: (r: Room) => void; onError: (e: unknown) => void;
}) {
  const bd = data.budokai;
  const g = bd.guardian;
  const [slot, setSlot] = useState<"all" | "weapon" | "armor">("all");
  // 購買確認（2026-12-21 玩家定案）：武器/衣裝各只能買一次、
  // 裝備後無法更換，確認才扣鑽、取消不扣。
  const [confirmItem, setConfirmItem] = useState<(typeof BUDOKAI_EQUIPMENT)[number] | null>(null);
  const buy = useMutation({
    mutationFn: (equipmentId: string) => api.budokaiBuyEquipment({ equipmentId }),
    onSuccess: apply, onError,
  });
  const refresh = useMutation({
    mutationFn: () => api.budokaiRefreshShop({ shop: "equipment" }),
    onSuccess: apply, onError,
  });
  const items = useMemo(
    () => bd.equipStock
      .map((id) => BUDOKAI_EQUIPMENT.find((e) => e.id === id))
      .filter((e): e is NonNullable<typeof e> => e !== undefined)
      .filter((e) => slot === "all" || e.slot === slot)
      .slice()
      // 高稀有到低稀有（2026-12-22 玩家指示）：稀有度依價格分階，
      // 價格高→低排序；購買以 id 識別，排序不影響結算。
      .sort((a, b) => b.price - a.price),
    [bd.equipStock, slot],
  );
  if (!g) {
    return (
      <p className="rounded-2xl border border-[#9c9ca4]/25 bg-white/[0.04] px-3 py-2.5 text-sm font-bold text-[#c9c9cf]">
        先契約護道者，裝備屋會依他的系別上架 20 件（只能裝同系、武器與衣裝各只能買一次、裝備後無法更換）
      </p>
    );
  }
  const busy = buy.isPending || refresh.isPending;
  return (
    <div className="space-y-2.5">
      <GuardianCard g={g} bd={bd} />
      <ShopHeader
        title="裝備屋" count={bd.equipStock.length}
        refreshCost={bd.shopRefreshCost} diamonds={data.diamonds}
        busy={busy} onRefresh={() => refresh.mutate()}
      />
      <p className="text-xs font-black text-[#9d9da6]">
        武器與衣裝各只能買一次，裝備後無法更換
        {g.weaponId ? "・武器已裝備" : ""}{g.armorId ? "・衣裝已裝備" : ""}
      </p>
      <div className="grid grid-cols-3 gap-1.5">
        {([["all", "全部"], ["weapon", "武器"], ["armor", "衣裝"]] as const).map(([id, label]) => (
          <button
            key={id} type="button" aria-label={`看${label}裝備`} aria-pressed={slot === id}
            onClick={() => setSlot(id)}
            className={`rounded-xl px-2 py-2 text-sm font-black transition-transform active:scale-95 ${
              slot === id ? "bg-white/[0.14] text-white" : "border border-[#9c9ca4]/20 bg-white/[0.04] text-[#9d9da6]"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        {items.map((item) => {
          const equipped = item.slot === "weapon" ? g.weaponId === item.id : g.armorId === item.id;
          // 該部位已裝備 → 整類鎖定不可再買（另一部位未裝仍可買）
          const slotLocked = item.slot === "weapon" ? !!g.weaponId : !!g.armorId;
          return (
            <div key={item.id} className={`${PANEL} [content-visibility:auto]`}>
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-black">{item.name}</span>
                    <RarityBadge kind="equipment" price={item.price} />
                    <span className="rounded-md bg-white/[0.08] px-1.5 py-0.5 text-[11px] font-black text-[#c9c9cf]">
                      {item.slot === "weapon" ? "武器" : "衣裝"}
                    </span>
                    {equipped ? (
                      <span className="rounded-md bg-[#1d4a2e] px-1.5 py-0.5 text-[11px] font-black text-[#8fe6b0]">裝備中</span>
                    ) : slotLocked && (
                      <span className="rounded-md bg-[#3a3a40] px-1.5 py-0.5 text-[11px] font-black text-[#9d9da6]">已裝備不可再買</span>
                    )}
                  </div>
                  <p className="mt-1 text-xs font-bold leading-relaxed text-[#9d9da6]">{item.desc}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1">{statChips(item.stats)}</div>
                </div>
                <button
                  type="button"
                  disabled={slotLocked || busy || data.diamonds < item.price}
                  aria-label={slotLocked
                    ? `${item.name}，${item.slot === "weapon" ? "武器" : "衣裝"}已裝備不可再買`
                    : `購買${item.name}，${rarityOf("equipment", item.price).label}，${item.price}鑽石，裝備後無法更換`}
                  onClick={() => setConfirmItem(item)}
                  className={`${slotLocked ? "inline-flex items-center justify-center gap-1 rounded-xl border border-[#9c9ca4]/25 bg-white/[0.04] px-3 py-2 text-sm font-black text-[#7c7c85]" : GOLD_BTN} shrink-0`}
                >
                  {equipped ? "裝備中" : slotLocked ? "不可再買" : <><Gem size={14} aria-hidden /> {item.price}</>}
                </button>
              </div>
            </div>
          );
        })}
        {items.length === 0 && <p className="py-6 text-center text-sm font-bold text-[#7c7c85]">貨架上沒有這類裝備，刷新看看</p>}
      </div>
      {confirmItem && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-sm rounded-3xl border border-[#e8c476]/40 bg-gradient-to-b from-[#1c1d20] to-[#101112] p-5 shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
            <div className="text-lg font-black text-[#e8c476]">確認購買</div>
            <p className="mt-3 text-[15px] font-bold leading-relaxed text-[#f2f2f4]">
              「{confirmItem.name}」（{confirmItem.slot === "weapon" ? "武器" : "衣裝"}）要 {confirmItem.price} 鑽石。
              {confirmItem.slot === "weapon" ? "武器" : "衣裝"}只能買一次，裝備後無法更換，確定要買嗎？
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button" aria-label="取消購買裝備"
                onClick={() => setConfirmItem(null)}
                className="flex-1 rounded-xl border border-[#9c9ca4]/30 bg-white/[0.05] px-3 py-2.5 text-sm font-black transition-transform active:scale-95"
              >
                取消
              </button>
              <button
                type="button" aria-label={`確認購買${confirmItem.name}，${confirmItem.price}鑽石，裝備後無法更換`}
                disabled={busy}
                onClick={() => { buy.mutate(confirmItem.id); setConfirmItem(null); }}
                className={`${GOLD_BTN} flex-1 py-2.5`}
              >
                <Gem size={14} aria-hidden /> 確認購買
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SkillsTab({ data, apply, onError }: {
  data: Room; apply: (r: Room) => void; onError: (e: unknown) => void;
}) {
  const bd = data.budokai;
  const g = bd.guardian;
  const buy = useMutation({
    mutationFn: (skillId: string) => api.budokaiBuySkill({ skillId }),
    onSuccess: apply, onError,
  });
  const forget = useMutation({
    mutationFn: (skillId: string) => api.budokaiForgetSkill({ skillId }),
    onSuccess: apply, onError,
  });
  const refresh = useMutation({
    mutationFn: () => api.budokaiRefreshShop({ shop: "skills" }),
    onSuccess: apply, onError,
  });
  const items = useMemo(
    () => bd.skillStock
      .map((id) => BUDOKAI_SKILLS.find((s) => s.id === id))
      .filter((s): s is NonNullable<typeof s> => s !== undefined)
      .slice()
      // 高稀有到低稀有（2026-12-22 玩家指示）：稀有度依價格分階，
      // 價格高→低排序；購買以 id 識別，排序不影響結算。
      .sort((a, b) => b.price - a.price),
    [bd.skillStock],
  );
  if (!g) {
    return (
      <p className="rounded-2xl border border-[#9c9ca4]/25 bg-white/[0.04] px-3 py-2.5 text-sm font-bold text-[#c9c9cf]">
        先契約護道者，技能屋會依他的系別上架 20 招（只能學同系、最多 {bd.maxSkills} 招）
      </p>
    );
  }
  const full = g.skillIds.length >= bd.maxSkills;
  const busy = buy.isPending || forget.isPending || refresh.isPending;
  return (
    <div className="space-y-2.5">
      <GuardianCard g={g} bd={bd} />
      <ShopHeader
        title="技能屋" count={bd.skillStock.length}
        refreshCost={bd.shopRefreshCost} diamonds={data.diamonds}
        busy={busy} onRefresh={() => refresh.mutate()}
      />
      <p className="text-xs font-black text-[#9d9da6]">
        已學 {g.skillIds.length}/{bd.maxSkills} 招{full ? "（已滿，遺忘一招可換學）" : ""}
      </p>
      <div className="space-y-2">
        {items.map((skill) => {
          const learned = g.skillIds.includes(skill.id);
          return (
            <div key={skill.id} className={`${PANEL} [content-visibility:auto]`}>
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-black">{skill.name}</span>
                    <RarityBadge kind="skill" price={skill.price} />
                    <span className="rounded-md bg-[#33343a] px-1.5 py-0.5 text-[11px] font-black text-[#d6d6dc]">
                      {SKILL_TYPE_LABEL[skill.type] ?? skill.type}
                    </span>
                    <span className="rounded-md bg-white/[0.08] px-1.5 py-0.5 text-[11px] font-black text-[#c9c9cf]">
                      {skill.type === "revive" ? "被動・每場一次" : `冷卻 ${skill.cooldown} 回合`}
                    </span>
                    {learned && (
                      <span className="rounded-md bg-[#1d4a2e] px-1.5 py-0.5 text-[11px] font-black text-[#8fe6b0]">已學</span>
                    )}
                  </div>
                  <p className="mt-1 text-xs font-bold leading-relaxed text-[#9d9da6]">{skill.desc}</p>
                </div>
                {learned ? (
                  <button
                    type="button" disabled={busy}
                    aria-label={`遺忘${skill.name}`}
                    onClick={() => forget.mutate(skill.id)}
                    className="shrink-0 rounded-xl border border-[#f0a0b8]/40 bg-[#5a1a2e]/50 px-3 py-2 text-sm font-black text-[#ffb8cc] transition-transform active:scale-95 disabled:opacity-45"
                  >
                    遺忘
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={full || busy || data.diamonds < skill.price}
                    aria-label={`購買技能${skill.name}，${rarityOf("skill", skill.price).label}，${skill.price}鑽石`}
                    onClick={() => buy.mutate(skill.id)}
                    className={`${GOLD_BTN} shrink-0`}
                  >
                    <Gem size={14} aria-hidden /> {skill.price}
                  </button>
                )}
              </div>
            </div>
          );
        })}
        {items.length === 0 && <p className="py-6 text-center text-sm font-bold text-[#7c7c85]">貨架空了，刷新看看</p>}
      </div>
    </div>
  );
}
