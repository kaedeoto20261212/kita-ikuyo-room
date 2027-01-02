import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
BatteryCharging, BookOpen,
CalendarCheck, ChefHat, Cherry, Coins,
Crown, Gift, Lock,
Gem, Images, Layers, Shirt,
ShoppingBag, Ticket, Trophy,
CakeSlice,
ChevronDown,
Footprints,
Guitar,
Heart,
MessagesSquare,
Mic,
MoonStar,
Pencil,
Music2,
Shapes,
Spade,
RefreshCw,
Save,
Sparkles,
Star,
Swords,
TrendingDown,
TrendingUp,
Users, Volume2, VolumeX, X
} from "lucide-react";
import { api, type ApiResponse } from "./api";
import { PublicPanel, WelcomeModal } from "./publicUi";
import { startLeisureBgm, stopLeisureBgm } from "./leisureBgm";
import { getPlayerName, hasPlayerName, saveRecoveryNotice, setPlayerName } from "./localSave";
import { OutfitFigure } from "./outfitMotion";
import { consumeInterruptedRhythmRun } from "./rhythmRunLog";
import { primeCardAudio } from "./cardAudio";
import { primeBattleAudio } from "./battleAudio";

// Feature dialogs load on first open (2026-12-17 瘦身， 玩家核准
// 「照這樣瘦身」): the room kept being reclaimed by the phone under
// memory pressure because every feature — 練團室, 主線劇情 full
// text, 日麻館 engine, 老虎機/刮刮樂, 抽卡, 對戰, 塔羅 — executed
// on room entry, building its data tables whether or not it was
// ever opened. True code splitting is rejected by the build
// pipeline (exactly one JS bundle; see client/build.mjs), but Bun
// inlines dynamic import() as a deferred module init, so each
// dialog below does not execute — code or data — until first
// opened; the button that opens it preloads on pointerdown so the
// tap still feels instant. primeCardAudio/primeBattleAudio and
// leisureBgm (老虎機/刮刮樂/日麻館 shared background loop, 2026-12-17)
// stay eager: they must run inside the opening tap's user gesture
// to unlock audio, and their modules are small synth code with no
// data tables.
const TarotDialog = lazy(() =>
  import("./tarotUi").then((m) => ({ default: m.TarotDialog })),
);
const SlotDialog = lazy(() =>
  import("./casinoUi").then((m) => ({ default: m.SlotDialog })),
);
const ScratchDialog = lazy(() =>
  import("./casinoUi").then((m) => ({ default: m.ScratchDialog })),
);
const RhythmDialog = lazy(() =>
  import("./rhythmUi").then((m) => ({ default: m.RhythmDialog })),
);
const StoryDialog = lazy(() =>
  import("./storyUi").then((m) => ({ default: m.StoryDialog })),
);
const MahjongDialog = lazy(() =>
  import("./mahjongUi").then((m) => ({ default: m.MahjongDialog })),
);
const BoardDialog = lazy(() =>
  import("./boardUi").then((m) => ({ default: m.BoardDialog })),
);
const CardCollection = lazy(() =>
  import("./cardUi").then((m) => ({ default: m.CardCollection })),
);
const DrawCardDialog = lazy(() =>
  import("./cardUi").then((m) => ({ default: m.DrawCardDialog })),
);
const BattleOverlay = lazy(() =>
  import("./battleUi").then((m) => ({ default: m.BattleOverlay })),
);

// 賽馬場＋消消樂 (2026-12-20): lazy like the other dialogs so
// neither touches the rhythm game's load or frame budget.
const HorseDialog = lazy(() =>
  import("./horseUi").then((m) => ({ default: m.HorseDialog })),
);
const Match3Dialog = lazy(() =>
  import("./match3Ui").then((m) => ({ default: m.Match3Dialog })),
);
// 黑傑克＋撿紅點 (2027-01-02): lazy like the other dialogs.
const BlackjackDialog = lazy(() =>
  import("./pokerUi").then((m) => ({ default: m.BlackjackDialog })),
);
const RedPointDialog = lazy(() =>
  import("./pokerUi").then((m) => ({ default: m.RedPointDialog })),
);
// 異界・武鬥大會 (2026-12-21): lazy like the other dialogs; the
// 300 portraits + catalogs only load when 異界 is first opened.
const IssekaiDialog = lazy(() =>
  import("./budokaiUi").then((m) => ({ default: m.IssekaiDialog })),
);


// Pointerdown preloads: start executing the feature module the
// moment the finger lands, so by click/render it is ready.
// Fire-and-forget — a failed preload just means Suspense waits on
// the real import, same as without it.
const preloadTarot = () => { void import("./tarotUi").catch(() => undefined); };
const preloadCasino = () => { void import("./casinoUi").catch(() => undefined); };
const preloadRhythm = () => { void import("./rhythmUi").catch(() => undefined); };
const preloadStory = () => { void import("./storyUi").catch(() => undefined); };
const preloadMahjong = () => { void import("./mahjongUi").catch(() => undefined); };
const preloadCards = () => { void import("./cardUi").catch(() => undefined); };
const preloadBattle = () => { void import("./battleUi").catch(() => undefined); };
const preloadBoard = () => { void import("./boardUi").catch(() => undefined); };
const preloadHorse = () => { void import("./horseUi").catch(() => undefined); };
// 賽馬場專屬 BGM preloads on the same pointerdown (module init
// only — playback starts on entry, see openHorse below); the
// loaded stop function is stashed so App can silence the loop
// (voice toggle, 練團室/對戰/抽卡 entry, shared-loop start)
// without ever importing horseBgm eagerly.
let horseBgmStop: (() => void) | null = null;
const preloadHorseBgm = () => {
  void import("./horseBgm")
    .then((m) => { horseBgmStop = m.stopHorseBgm; })
    .catch(() => undefined);
};
const preloadMatch3 = () => { void import("./match3Ui").catch(() => undefined); };
const preloadPoker = () => { void import("./pokerUi").catch(() => undefined); };
const preloadIssekai = () => { void import("./budokaiUi").catch(() => undefined); };
// 武鬥大會戰鬥 BGM (budokaiBgm.ts, 2026-12-21) preloads on the
// same pointerdown as the dialog (module init only — playback
// starts when the 武鬥大會 view is entered, see
// setBudokaiBgmView below); the loaded stop function is stashed
// so App can silence the loop without importing it eagerly.
let budokaiBgmStop: (() => void) | null = null;
const preloadBudokaiBgm = () => {
  void import("./budokaiBgm")
    .then((m) => { budokaiBgmStop = m.stopBudokaiBgm; })
    .catch(() => undefined);
};



// Shown for the brief moment a feature module is still loading
// after its button was tapped (first open only).
function DialogLoading() {
  return (
    <div
      role="status"
      aria-label="載入中"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[2px]"
    >
      <p className="rounded-full bg-[#5b3a2e] px-5 py-2.5 text-sm font-black text-[#ffe9c9] shadow-xl">
        載入中…
      </p>
    </div>
  );
}
import {
initialVoiceEnabled, persistVoiceEnabled, playVoice, stopVoice,
} from "./voice";
import roomImg from "./assets/room-realistic.webp";
import roomTaipeiImg from "./assets/room-taipei.webp";
import roomAlishanImg from "./assets/room-alishan.webp";
import roomHokkaidoImg from "./assets/room-hokkaido.webp";
import roomTokyoImg from "./assets/room-tokyo.webp";
import roomAkihabaraImg from "./assets/room-akihabara.webp";
import roomKaohsiungImg from "./assets/room-kaohsiung.webp";
import roomHualienImg from "./assets/room-hualien.webp";
import roomRainstormImg from "./assets/room-rainstorm.webp";
import roomTyphoonImg from "./assets/room-typhoon.webp";
import roomSnowImg from "./assets/room-snow.webp";
import roomCampingImg from "./assets/room-camping.webp";
import roomKyotoImg from "./assets/room-kyoto.webp";
import roomSeoulImg from "./assets/room-seoul.webp";
import roomParisImg from "./assets/room-paris.webp";
import roomNewYorkImg from "./assets/room-newyork.webp";
import roomVeniceImg from "./assets/room-venice.webp";
import roomOkinawaImg from "./assets/room-okinawa.webp";
import roomKentingImg from "./assets/room-kenting.webp";
import roomYushanImg from "./assets/room-yushan.webp";
import roomJiufenImg from "./assets/room-jiufen.webp";
import roomSunMoonLakeImg from "./assets/room-sunmoonlake.webp";
import roomAquariumImg from "./assets/room-aquarium.webp";
import roomBaliImg from "./assets/room-bali.webp";
import roomBambooImg from "./assets/room-bamboo.webp";
import roomCastleImg from "./assets/room-castle.webp";
import roomFarmImg from "./assets/room-farm.webp";
import roomFujiImg from "./assets/room-fuji.webp";
import roomGreenhouseImg from "./assets/room-greenhouse.webp";
import roomHongkongImg from "./assets/room-hongkong.webp";
import roomLibraryImg from "./assets/room-library.webp";
import roomLondonImg from "./assets/room-london.webp";
import roomObservatoryImg from "./assets/room-observatory.webp";
import roomOsakaImg from "./assets/room-osaka.webp";
import roomPenghuImg from "./assets/room-penghu.webp";
import roomProvenceImg from "./assets/room-provence.webp";
import roomRetrocafeImg from "./assets/room-retrocafe.webp";
import roomSakuraImg from "./assets/room-sakura.webp";
import roomSantoriniImg from "./assets/room-santorini.webp";
import roomSunflowerImg from "./assets/room-sunflower.webp";
import roomTainanImg from "./assets/room-tainan.webp";
import roomTarokoImg from "./assets/room-taroko.webp";
import roomBanffImg from "./assets/room-banff.webp";
import roomBhutanImg from "./assets/room-bhutan.webp";
import roomDolomitesImg from "./assets/room-dolomites.webp";
import roomEverestImg from "./assets/room-everest.webp";
import roomGrandtetonImg from "./assets/room-grandteton.webp";
import roomHallstattImg from "./assets/room-hallstatt.webp";
import roomHuangshanImg from "./assets/room-huangshan.webp";
import roomIcelandImg from "./assets/room-iceland.webp";
import roomKamikochiImg from "./assets/room-kamikochi.webp";
import roomMachupicchuImg from "./assets/room-machupicchu.webp";
import roomMatterhornImg from "./assets/room-matterhorn.webp";
import roomMontblancImg from "./assets/room-montblanc.webp";
import roomNewzealandImg from "./assets/room-newzealand.webp";
import roomNorwayfjordImg from "./assets/room-norwayfjord.webp";
import roomOlympusImg from "./assets/room-olympus.webp";
import roomPatagoniaImg from "./assets/room-patagonia.webp";
import roomPyreneesImg from "./assets/room-pyrenees.webp";
import roomSapaImg from "./assets/room-sapa.webp";
import roomSeoraksanImg from "./assets/room-seoraksan.webp";
import roomZhangjiajieImg from "./assets/room-zhangjiajie.webp";
import roomAltaiImg from "./assets/room-altai.webp";
import roomAmazonImg from "./assets/room-amazon.webp";
import roomBorneoImg from "./assets/room-borneo.webp";
import roomChocoImg from "./assets/room-choco.webp";
import roomDaintreeImg from "./assets/room-daintree.webp";
import roomEcuadorImg from "./assets/room-ecuador.webp";
import roomGeorgiaImg from "./assets/room-georgia.webp";
import roomHyrcanianImg from "./assets/room-hyrcanian.webp";
import roomIrelandImg from "./assets/room-ireland.webp";
import roomKachinImg from "./assets/room-kachin.webp";
import roomKhaosokImg from "./assets/room-khaosok.webp";
import roomMadagascarImg from "./assets/room-madagascar.webp";
import roomMonteverdeImg from "./assets/room-monteverde.webp";
import roomPapuaImg from "./assets/room-papua.webp";
import roomPonticImg from "./assets/room-pontic.webp";
import roomScotlandImg from "./assets/room-scotland.webp";
import roomSierramadreImg from "./assets/room-sierramadre.webp";
import roomSinharajaImg from "./assets/room-sinharaja.webp";
import roomSumatraImg from "./assets/room-sumatra.webp";
import roomWesternghatsImg from "./assets/room-westernghats.webp";
import roomChiayiImg from "./assets/room-chiayi.webp";
import roomChishangImg from "./assets/room-chishang.webp";
import roomCingjingImg from "./assets/room-cingjing.webp";
import roomDaxiImg from "./assets/room-daxi.webp";
import roomGaomeiImg from "./assets/room-gaomei.webp";
import roomGreenislandImg from "./assets/room-greenisland.webp";
import roomHsinchuImg from "./assets/room-hsinchu.webp";
import roomKeelungImg from "./assets/room-keelung.webp";
import roomKinmenImg from "./assets/room-kinmen.webp";
import roomLanyuImg from "./assets/room-lanyu.webp";
import roomLukangImg from "./assets/room-lukang.webp";
import roomMatsuImg from "./assets/room-matsu.webp";
import roomMeinongImg from "./assets/room-meinong.webp";
import roomMiaoliImg from "./assets/room-miaoli.webp";
import roomPingtungImg from "./assets/room-pingtung.webp";
import roomTamsuiImg from "./assets/room-tamsui.webp";
import roomWulaiImg from "./assets/room-wulai.webp";
import roomXiaoliuqiuImg from "./assets/room-xiaoliuqiu.webp";
import roomYilanImg from "./assets/room-yilan.webp";
import roomYunlinImg from "./assets/room-yunlin.webp";
import shopStreetImg from "./assets/shop-street.webp";
import kitaImg from "./assets/kita.webp";
import eventKitaImg from "./assets/event2-kita.webp";
import eventGuitarImg from "./assets/event2-guitar.webp";
import eventSnackImg from "./assets/event2-snack.webp";
import eventGroupImg from "./assets/event2-group.webp";
import eventCozyImg from "./assets/event2-cozy.webp";
import eventConcertImg from "./assets/event2-concert.webp";
import eventShoppingImg from "./assets/event2-shopping.webp";
import eventStreamImg from "./assets/event2-stream.webp";
import eventBocchiImg from "./assets/event2-bocchi.webp";
import eventNijikaImg from "./assets/event2-nijika.webp";
import eventRyoImg from "./assets/event2-ryo.webp";
import eventKitaBocchiImg from "./assets/event2-kita-bocchi.webp";
import eventKitaNijikaImg from "./assets/event2-kita-nijika.webp";
import eventKitaRyoImg from "./assets/event2-kita-ryo.webp";
import eventFestivalImg from "./assets/event2-festival.webp";
import eventWorkImg from "./assets/event2-work.webp";
import twTaipeiImg from "./assets/tw-taipei.webp";
import twTaichungImg from "./assets/tw-taichung.webp";
import twTainanImg from "./assets/tw-tainan.webp";
import twKaohsiungImg from "./assets/tw-kaohsiung.webp";
import twHualienImg from "./assets/tw-hualien.webp";
import twTaitungImg from "./assets/tw-taitung.webp";
import twPingtungImg from "./assets/tw-pingtung.webp";
import twChiayiImg from "./assets/tw-chiayi.webp";
import twFenqihuImg from "./assets/tw-fenqihu.webp";
import twShifenFallsImg from "./assets/tw-shifen-falls.webp";
import twLanyuImg from "./assets/tw-lanyu.webp";
import twLighthouseImg from "./assets/tw-lighthouse.webp";
import twJingtongImg from "./assets/tw-jingtong.webp";
import twLongdongImg from "./assets/tw-longdong.webp";
import twSaltImg from "./assets/tw-salt.webp";
import twSmagusImg from "./assets/tw-smagus.webp";
import jpShimokitazawaImg from "./assets/jp-shimokitazawa.webp";
import jpArashiyamaImg from "./assets/jp-arashiyama.webp";
import jpHokkaidoSnowImg from "./assets/jp-hokkaido-snow.webp";
import jpOkinawaImg from "./assets/jp-okinawa.webp";
import jpOsakaImg from "./assets/jp-osaka.webp";
import jpOnsenHakoneImg from "./assets/jp-onsen-hakone.webp";
import jpOnsenKusatsuImg from "./assets/jp-onsen-kusatsu.webp";
import jpOnsenYufuinImg from "./assets/jp-onsen-yufuin.webp";
import memberBocchiImg from "./assets/member-bocchi.webp";
import memberNijikaImg from "./assets/member-nijika.webp";
import memberRyoImg from "./assets/member-ryo.webp";
import { OUTFIT_IMAGES } from "./outfitImages";

// Room deco （佈置） background art by deco id (catalog in
// server/src/features.ts ROOM_DECOS). Static imports only register
// URLs — the browser fetches a deco image only when it is actually
// rendered (equipped room background or the shop 佈置 shelf), so
// unowned decos never preload and the rhythm game is unaffected.
const DEFAULT_DECO_IMAGE = { src: roomImg, alt: "寫實風少女樂手房間：高樓層落地窗俯瞰臺中市景，電吉他、唱片架與粉色床鋪" };
const DECO_IMAGES: Record<string, { src: string; alt: string }> = {
  default: DEFAULT_DECO_IMAGE,
  taipei: { src: roomTaipeiImg, alt: "寫實風深色樂團房間：落地窗外台北市景與台北101，深藍牆海報牆、霓虹吉他燈、音箱疊牆與效果器板" },
  alishan: { src: roomAlishanImg, alt: "寫實風山間小屋：窗外阿里山雲海日出與神木，暖爐、木桌椅與格紋床鋪" },
  hokkaido: { src: roomHokkaidoImg, alt: "寫實風薰衣草色少女房間：窗外北海道雪原、白樺林與雪山，蕾絲窗簾、白色梳妝台與兔子玩偶" },
  tokyo: { src: roomTokyoImg, alt: "寫實風黑白金時尚更衣室：落地窗外東京市景與東京鐵塔，洋裝衣架、包包鞋架與大理石梳妝台" },
  akihabara: { src: roomAkihabaraImg, alt: "寫實風宅女電競房間：窗外秋葉原電器街與電車，三螢幕電競桌、粉色電競椅與公仔展示櫃" },
  kaohsiung: { src: roomKaohsiungImg, alt: "寫實風深藍海洋房間：落地窗外高雄港、貨櫃船與85大樓，船舵、衝浪板與藤編椅" },
  hualien: { src: roomHualienImg, alt: "寫實風山海房間：窗外太平洋與清水斷崖海岸公路，石紋牆、漂流木層架與藤編吊椅" },
  rainstorm: { src: roomRainstormImg, alt: "寫實風溫暖避雨房間：窗外狂風暴雨雨痕滿玻璃，墨綠沙發、暖黃燈光與熱可可" },
  typhoon: { src: roomTyphoonImg, alt: "寫實風颱風天備糧小窩：窗外颱風吹彎棕櫚樹、玻璃貼膠帶，泡麵罐頭手電筒與棉被堡壘" },
  snow: { src: roomSnowImg, alt: "寫實風冬日暖爐小屋：窗外雪花紛飛、松林與雪村，白磚壁爐、搖椅與厚毛毯" },
  camping: { src: roomCampingImg, alt: "寫實風豪華露營帳篷小屋：窗外山林營地、帳篷與湖畔營火，帆布天花板、油燈與格紋床鋪" },
  kyoto: { src: roomKyotoImg, alt: "寫實風和風房間：窗外京都五重塔、紅楓與町家屋頂，榻榻米、矮桌茶具與藍染被褥" },
  seoul: { src: roomSeoulImg, alt: "寫實風韓系咖啡廳風房間：落地窗外首爾塔、漢江與首爾市景，粉色床鋪、拱形鏡與梳妝台" },
  paris: { src: roomParisImg, alt: "寫實風法式公寓房間：落地窗外巴黎艾菲爾鐵塔，粉色貴妃椅、金框鏡與大理石壁爐" },
  newyork: { src: roomNewYorkImg, alt: "寫實風紅磚 Loft 房間：工業大窗外曼哈頓摩天樓與帝國大廈，皮沙發與黑鐵層架" },
  venice: { src: roomVeniceImg, alt: "寫實風義式公寓房間：拱形窗外威尼斯運河與貢多拉，陶土牆、亞麻沙發與木書櫃" },
  okinawa: { src: roomOkinawaImg, alt: "寫實風海島房間：窗外沖繩翡翠色大海、紅瓦屋頂與石獅子，白與水藍床鋪、三線琴與琉球玻璃" },
  kenting: { src: roomKentingImg, alt: "寫實風南島衝浪旅店房間：窗外墾丁白沙灘、太平洋與燈塔，衝浪板與編織壁飾" },
  yushan: { src: roomYushanImg, alt: "寫實風登山小屋：窗外玉山主峰稜線與雲海，上下舖、攀登繩索與背包牆" },
  jiufen: { src: roomJiufenImg, alt: "寫實風懷舊茶屋房間：木格窗外九份山城、紅燈籠老街與太平洋，木茶桌與陶壺" },
  sunmoonlake: { src: roomSunMoonLakeImg, alt: "寫實風湖畔木屋房間：落地窗外日月潭湖面、拉魯島小塔與青山，木牆與鼠尾草綠床鋪" },
  aquarium: { src: roomAquariumImg, alt: "寫實風房間：窗外海底水族窗" },
  bali: { src: roomBaliImg, alt: "寫實風房間：窗外峇里島藤編房" },
  bamboo: { src: roomBambooImg, alt: "寫實風房間：窗外竹林禪意房" },
  castle: { src: roomCastleImg, alt: "寫實風房間：窗外城堡公主房" },
  farm: { src: roomFarmImg, alt: "寫實風房間：窗外田園農場" },
  fuji: { src: roomFujiImg, alt: "寫實風房間：窗外富士山溫泉旅館" },
  greenhouse: { src: roomGreenhouseImg, alt: "寫實風房間：窗外溫室花房" },
  hongkong: { src: roomHongkongImg, alt: "寫實風房間：窗外香港維港摩登房" },
  library: { src: roomLibraryImg, alt: "寫實風房間：窗外古典圖書館" },
  london: { src: roomLondonImg, alt: "寫實風房間：窗外倫敦英倫圖書房" },
  observatory: { src: roomObservatoryImg, alt: "寫實風房間：窗外星空天文台（夜景）" },
  osaka: { src: roomOsakaImg, alt: "寫實風房間：窗外大阪道頓堀霓虹音樂房" },
  penghu: { src: roomPenghuImg, alt: "寫實風房間：窗外澎湖玄武岩" },
  provence: { src: roomProvenceImg, alt: "寫實風房間：窗外普羅旺斯薰衣草石屋" },
  retrocafe: { src: roomRetrocafeImg, alt: "寫實風房間：窗外復古喫茶店" },
  sakura: { src: roomSakuraImg, alt: "寫實風房間：窗外櫻花河畔粉房" },
  santorini: { src: roomSantoriniImg, alt: "寫實風房間：窗外聖托里尼愛琴海白藍房" },
  sunflower: { src: roomSunflowerImg, alt: "寫實風房間：窗外向日葵鄉村房" },
  tainan: { src: roomTainanImg, alt: "寫實風房間：窗外台南老屋" },
  taroko: { src: roomTarokoImg, alt: "寫實風房間：窗外太魯閣峽谷" },
  banff: { src: roomBanffImg, alt: "寫實風房間：窗外加拿大班夫" },
  bhutan: { src: roomBhutanImg, alt: "寫實風房間：窗外不丹虎穴寺" },
  dolomites: { src: roomDolomitesImg, alt: "寫實風房間：窗外義大利多洛米蒂" },
  everest: { src: roomEverestImg, alt: "寫實風房間：窗外尼泊爾喜馬拉雅" },
  grandteton: { src: roomGrandtetonImg, alt: "寫實風房間：窗外美國大提頓" },
  hallstatt: { src: roomHallstattImg, alt: "寫實風房間：窗外奧地利哈爾施塔特" },
  huangshan: { src: roomHuangshanImg, alt: "寫實風房間：窗外中國黃山" },
  iceland: { src: roomIcelandImg, alt: "寫實風房間：窗外冰島火山" },
  kamikochi: { src: roomKamikochiImg, alt: "寫實風房間：窗外日本上高地" },
  machupicchu: { src: roomMachupicchuImg, alt: "寫實風房間：窗外秘魯馬丘比丘" },
  matterhorn: { src: roomMatterhornImg, alt: "寫實風房間：窗外瑞士馬特洪峰" },
  montblanc: { src: roomMontblancImg, alt: "寫實風房間：窗外法國白朗峰" },
  newzealand: { src: roomNewzealandImg, alt: "寫實風房間：窗外紐西蘭南阿爾卑斯" },
  norwayfjord: { src: roomNorwayfjordImg, alt: "寫實風房間：窗外挪威峽灣" },
  olympus: { src: roomOlympusImg, alt: "寫實風房間：窗外希臘奧林帕斯" },
  patagonia: { src: roomPatagoniaImg, alt: "寫實風房間：窗外智利百內" },
  pyrenees: { src: roomPyreneesImg, alt: "寫實風房間：窗外西班牙庇里牛斯" },
  sapa: { src: roomSapaImg, alt: "寫實風房間：窗外越南沙壩" },
  seoraksan: { src: roomSeoraksanImg, alt: "寫實風房間：窗外韓國雪嶽山" },
  zhangjiajie: { src: roomZhangjiajieImg, alt: "寫實風房間：窗外中國張家界" },
  altai: { src: roomAltaiImg, alt: "寫實風房間：窗外俄羅斯阿爾泰" },
  amazon: { src: roomAmazonImg, alt: "寫實風房間：窗外巴西亞馬遜" },
  borneo: { src: roomBorneoImg, alt: "寫實風房間：窗外馬來西亞婆羅洲" },
  choco: { src: roomChocoImg, alt: "寫實風房間：窗外哥倫比亞喬科" },
  daintree: { src: roomDaintreeImg, alt: "寫實風房間：窗外澳洲丹翠" },
  ecuador: { src: roomEcuadorImg, alt: "寫實風房間：窗外厄瓜多雲霧林" },
  georgia: { src: roomGeorgiaImg, alt: "寫實風房間：窗外喬治亞高加索" },
  hyrcanian: { src: roomHyrcanianImg, alt: "寫實風房間：窗外伊朗赫卡尼亞" },
  ireland: { src: roomIrelandImg, alt: "寫實風房間：窗外愛爾蘭威克洛" },
  kachin: { src: roomKachinImg, alt: "寫實風房間：窗外緬甸克欽" },
  khaosok: { src: roomKhaosokImg, alt: "寫實風房間：窗外泰國考索" },
  madagascar: { src: roomMadagascarImg, alt: "寫實風房間：窗外馬達加斯加" },
  monteverde: { src: roomMonteverdeImg, alt: "寫實風房間：窗外哥斯大黎加雲霧林" },
  papua: { src: roomPapuaImg, alt: "寫實風房間：窗外巴布亞高地" },
  pontic: { src: roomPonticImg, alt: "寫實風房間：窗外土耳其龐蒂克" },
  scotland: { src: roomScotlandImg, alt: "寫實風房間：窗外蘇格蘭高地" },
  sierramadre: { src: roomSierramadreImg, alt: "寫實風房間：窗外菲律賓馬德雷" },
  sinharaja: { src: roomSinharajaImg, alt: "寫實風房間：窗外斯里蘭卡辛哈拉加" },
  sumatra: { src: roomSumatraImg, alt: "寫實風房間：窗外印尼蘇門答臘" },
  westernghats: { src: roomWesternghatsImg, alt: "寫實風房間：窗外印度西高止" },
  chiayi: { src: roomChiayiImg, alt: "寫實風房間：窗外嘉義檜意森活村" },
  chishang: { src: roomChishangImg, alt: "寫實風房間：窗外台東池上" },
  cingjing: { src: roomCingjingImg, alt: "寫實風房間：窗外南投清境" },
  daxi: { src: roomDaxiImg, alt: "寫實風房間：窗外桃園大溪" },
  gaomei: { src: roomGaomeiImg, alt: "寫實風房間：窗外台中高美濕地" },
  greenisland: { src: roomGreenislandImg, alt: "寫實風房間：窗外綠島" },
  hsinchu: { src: roomHsinchuImg, alt: "寫實風房間：窗外新竹南寮" },
  keelung: { src: roomKeelungImg, alt: "寫實風房間：窗外基隆正濱漁港" },
  kinmen: { src: roomKinmenImg, alt: "寫實風房間：窗外金門" },
  lanyu: { src: roomLanyuImg, alt: "寫實風房間：窗外蘭嶼" },
  lukang: { src: roomLukangImg, alt: "寫實風房間：窗外彰化鹿港" },
  matsu: { src: roomMatsuImg, alt: "寫實風房間：窗外馬祖芹壁" },
  meinong: { src: roomMeinongImg, alt: "寫實風房間：窗外高雄美濃" },
  miaoli: { src: roomMiaoliImg, alt: "寫實風房間：窗外苗栗三義龍騰斷橋" },
  pingtung: { src: roomPingtungImg, alt: "寫實風房間：窗外屏東東港" },
  tamsui: { src: roomTamsuiImg, alt: "寫實風房間：窗外新北淡水" },
  wulai: { src: roomWulaiImg, alt: "寫實風房間：窗外新北烏來" },
  xiaoliuqiu: { src: roomXiaoliuqiuImg, alt: "寫實風房間：窗外小琉球" },
  yilan: { src: roomYilanImg, alt: "寫實風房間：窗外宜蘭龜山島" },
  yunlin: { src: roomYunlinImg, alt: "寫實風房間：窗外雲林北港" },
};

type Room = ApiResponse<typeof api, "getRoom">;
type Kind = "feed" | "guitar" | "rest" | "chat" | "walk" | "visit";
type CooldownKind = "feed" | "guitar" | "rest" | "chat" | "walk" | "visit" | "battle";
type Friend = "後藤一里" | "伊地知虹夏" | "山田涼";

function memberColor(who: string): string {
  if (who === "喜多郁代") return "#e5484d";
  return FRIENDS.find((f) => f.name === who)?.color ?? "#a07a68";
}
const FRIENDS: { name: Friend; short: string; color: string; role: string }[] = [
  { name: "後藤一里", short: "小孤獨", color: "#e58bb1", role: "吉他手" },
  { name: "伊地知虹夏", short: "虹夏", color: "#e8a33d", role: "鼓手" },
  { name: "山田涼", short: "涼", color: "#6f9fd8", role: "貝斯手" },
];

// 2D transition art in the reference anime style (clean lines, bright
// cel shading, normal proportions): Kita solo, each bandmate, pairs,
// the full band, and four-person Taiwan travel scenes. The card shows
// the image full-width on top so characters are never covered by text.
const EVENT_IMAGES: Record<string, { src: string; alt: string }> = {
  kita: { src: eventKitaImg, alt: "喜多郁代在房間裡揮手，紅髮綠眼、水手服與粉紅蝴蝶結" },
  guitar: { src: eventGuitarImg, alt: "喜多郁代在練團室彈紅色電吉他" },
  snack: { src: eventSnackImg, alt: "喜多郁代在咖啡廳捧著草莓蛋糕和聖代" },
  group: { src: eventGroupImg, alt: "結束樂團四人在Live House拿著樂器合照" },
  cozy: { src: eventCozyImg, alt: "喜多郁代抱著星星抱枕靠在窗邊，窗外是夕陽" },
  concert: { src: eventConcertImg, alt: "結束樂團四人在舞台上開演唱會，燈光閃爍" },
  shopping: { src: eventShoppingImg, alt: "喜多郁代提著購物袋走在商店街" },
  live: { src: eventStreamImg, alt: "喜多郁代對著環形燈和手機直播揮手" },
  stream: { src: eventStreamImg, alt: "喜多郁代對著環形燈和手機直播揮手" },
  bocchi: { src: eventBocchiImg, alt: "後藤一里穿粉紅運動外套，害羞地抱著吉他" },
  nijika: { src: eventNijikaImg, alt: "伊地知虹夏拿著鼓棒站在鼓組前開朗笑著" },
  ryo: { src: eventRyoImg, alt: "山田涼抱著藍色貝斯，表情冷淡帥氣" },
  kita_bocchi: { src: eventKitaBocchiImg, alt: "喜多郁代和後藤一里一起練吉他" },
  kita_nijika: { src: eventKitaNijikaImg, alt: "喜多郁代和伊地知虹夏在咖啡廳聊天吃蛋糕" },
  kita_ryo: { src: eventKitaRyoImg, alt: "喜多郁代和山田涼一起吃拉麵" },
  festival: { src: eventFestivalImg, alt: "喜多郁代和後藤一里在文化祭教室舞台表演" },
  work: { src: eventWorkImg, alt: "喜多郁代和伊地知虹夏在Live House櫃檯打工" },
  tw_taipei: { src: twTaipeiImg, alt: "結束樂團四人在臺北101前合照，夜景閃爍" },
  tw_taichung: { src: twTaichungImg, alt: "結束樂團四人在臺中高美濕地木棧道，夕陽與風車" },
  tw_tainan: { src: twTainanImg, alt: "結束樂團四人逛臺南老街，喝珍珠奶茶" },
  tw_kaohsiung: { src: twKaohsiungImg, alt: "結束樂團四人在高雄愛河邊，夜晚燈光倒映河面" },
  tw_hualien: { src: twHualienImg, alt: "結束樂團四人戴安全帽走在花蓮太魯閣峽谷" },
  tw_taitung: { src: twTaitungImg, alt: "結束樂團四人走在臺東三仙台跨海拱橋上" },
  tw_pingtung: { src: twPingtungImg, alt: "結束樂團四人在屏東墾丁沙灘，海水湛藍" },
  tw_chiayi: { src: twChiayiImg, alt: "結束樂團四人搭嘉義阿里山森林小火車" },
  tw_fenqihu: { src: twFenqihuImg, alt: "結束樂團四人在奮起湖老街鐵道旁吃鐵路便當" },
  tw_shifen_falls: { src: twShifenFallsImg, alt: "喜多郁代和後藤一里在十分瀑布前的吊橋" },
  tw_lanyu: { src: twLanyuImg, alt: "結束樂團四人在蘭嶼海邊與拼板舟合照" },
  tw_lighthouse: { src: twLighthouseImg, alt: "伊地知虹夏和山田涼在三貂角燈塔前的海岸草原" },
  tw_jingtong: { src: twJingtongImg, alt: "結束樂團四人在菁桐車站月台，竹筒許願卡隨風搖" },
  tw_longdong: { src: twLongdongImg, alt: "喜多郁代背著吉他站在龍洞岬峭壁海岸" },
  tw_salt: { src: twSaltImg, alt: "結束樂團四人在井仔腳鹽田看夕陽倒映鹽格" },
  tw_smagus: { src: twSmagusImg, alt: "喜多郁代和伊地知虹夏在司馬庫斯巨木森林" },
  jp_shimokitazawa: { src: jpShimokitazawaImg, alt: "結束樂團四人走在東京下北澤古著與Live House街道" },
  jp_arashiyama: { src: jpArashiyamaImg, alt: "喜多郁代和後藤一里在京都嵐山竹林小徑" },
  jp_hokkaido_snow: { src: jpHokkaidoSnowImg, alt: "結束樂團四人穿冬衣在北海道雪原與雪人合照" },
  jp_okinawa: { src: jpOkinawaImg, alt: "伊地知虹夏和山田涼在沖繩白沙灘，海水湛藍" },
  jp_osaka: { src: jpOsakaImg, alt: "喜多郁代、伊地知虹夏和山田涼在大阪道頓堀運河邊吃章魚燒" },
  jp_onsen_hakone: { src: jpOnsenHakoneImg, alt: "結束樂團四人穿正確浴衣、頭上放小毛巾，在箱根溫泉街泡足湯拿溫泉蛋" },
  jp_onsen_kusatsu: { src: jpOnsenKusatsuImg, alt: "喜多郁代和伊地知虹夏穿正確浴衣、頭上放小毛巾，在草津湯畑吃溫泉饅頭" },
  jp_onsen_yufuin: { src: jpOnsenYufuinImg, alt: "後藤一里和山田涼穿正確浴衣、頭上放小毛巾、踩木屐逛由布院溫泉街，背後是由布岳" },
};

// Dedicated event illustrations (eventImages.ts, ~700 image URLs)
// load on first need (2026-12-17 瘦身）: the map used to execute on
// room entry even though most entries show no event art. Until it
// arrives, eventImage falls back to the shared illustrations; App
// triggers the load when an event/dream card or the 圖鑑/回憶 tab
// appears and re-renders when it lands.
let evImages: Record<string, string> | null = null;
let evImagesLoad: Promise<void> | null = null;
function loadEvImages(): Promise<void> {
  if (evImages) return Promise.resolve();
  evImagesLoad ??= import("./eventImages")
    .then((m) => {
      evImages = m.EV_IMAGES;
    })
    .catch(() => {
      evImagesLoad = null;
    });
  return evImagesLoad;
}

// Resolve an event's illustration: dedicated local-scenery / scene art
// from eventImages.ts first, then the original shared illustrations.
function eventImage(key: string, title: string): { src: string; alt: string } {
  const dedicated = evImages?.[key];
  if (dedicated) return { src: dedicated, alt: `${title}的2D插圖` };
  return EVENT_IMAGES[key] ?? EVENT_IMAGES.kita!;
}

const MEMBER_IMAGES: Record<string, { src: string; alt: string }> = {
  後藤一里: { src: memberBocchiImg, alt: "後藤一里穿粉紅運動外套，害羞地抱著吉他" },
  伊地知虹夏: { src: memberNijikaImg, alt: "伊地知虹夏拿著鼓棒站在鼓組前開朗笑著" },
  山田涼: { src: memberRyoImg, alt: "山田涼抱著藍色貝斯，表情冷淡帥氣" },
};

// Fixed daytime scene (2026-12-17): the room always shows the
// original daytime base image at its own brightness and colours —
// no time-of-day tint/dim, and no weather scenery or animated
// weather overlays (rain/snow/lightning/clouds/fog/season
// particles). The weather badge, temperature text and weather
// data refresh in the header are unaffected.

function moodLabel(room: Room): string {
  if (room.hunger < 30) return "肚子餓了";
  if (room.energy < 30) return "有點累了";
  if (room.mood >= 85) return "閃閃發亮";
  if (room.mood >= 65) return "元氣滿滿";
  if (room.mood >= 45) return "心情不錯";
  return "想被陪陪";
}

// Numeric stat chip (the old 精神/心情/肚子 bars are gone; every stat
// is shown as a plain number; the 9,999 ability cap is not shown
// (2026-12-18).
function StatChip({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div
      className="flex items-center gap-1.5 rounded-2xl bg-black/[0.04] px-2.5 py-2 dark:bg-white/[0.07]"
      aria-label={`${label} ${value}`}
    >
      <span
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white"
        style={{ background: color }}
        aria-hidden
      >
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-[11px] font-black leading-none text-[var(--dim)]">
          {label}
        </span>
        <span className="block text-base font-black leading-tight tabular-nums">
          {value.toLocaleString("zh-TW")}
        </span>
      </span>
    </div>
  );
}

// Cooldowns display as remaining whole minutes only (2026-12-12):
// 「剩 83 分」/「冷卻 83 分」; under a minute still reads 1 分.
function formatCountdown(ms: number): string {
  return `${Math.max(1, Math.ceil(ms / 60_000))} 分`;
}

// 聲望／粉絲數 display (2026-12-17 玩家指示）: at or above
// 10,000 show whole 萬 with the remainder dropped (123,456 →
// 「12萬」); below 10,000 show the plain number. Display only —
// the underlying values and rank calculations are unchanged.
function formatWan(value: number, unit: string): string {
  if (value < 10_000) return `${Math.floor(value)}`;
  return `${Math.floor(value / 10_000)}${unit}`;
}

// Daily affection decay settlement line (2026-12-13): all four
// members each dropped a random 1~3 levels on first entry today
// (floored at LV1); already-unlocked outfits are kept.
function affectionDecayText(d: NonNullable<Room["affectionDecay"]>): string {
  return `今日好感度衰減：喜多 LV${d.kita.from}→LV${d.kita.to}（-${d.kita.drop}）、小孤獨 LV${d.bocchi.from}→LV${d.bocchi.to}（-${d.bocchi.drop}）、虹夏 LV${d.nijika.from}→LV${d.nijika.to}（-${d.nijika.drop}）、涼 LV${d.ryo.from}→LV${d.ryo.to}（-${d.ryo.drop}）（已解鎖換裝保留，互動可以補回來）`;
}

const ACTIONS: {
  kind: Exclude<Kind, "visit">;
  label: string;
  icon: React.ReactNode;
  bg: string;
  cooldown?: CooldownKind;
  hint: string;
}[] = [
  { kind: "feed", label: "餵食", icon: <CakeSlice size={22} />, bg: "#e8833a", cooldown: "feed", hint: "每1小時" },
  { kind: "guitar", label: "陪練", icon: <Guitar size={22} />, bg: "#e8833a", cooldown: "guitar", hint: "每1小時" },
  { kind: "rest", label: "休息", icon: <MoonStar size={22} />, bg: "#e8833a", cooldown: "rest", hint: "每1小時" },
  { kind: "chat", label: "聊天", icon: <MessagesSquare size={22} />, bg: "#e8833a", cooldown: "chat", hint: "每1小時" },
  { kind: "walk", label: "散步", icon: <Footprints size={22} />, bg: "#e8833a", cooldown: "walk", hint: "每1小時" },
];

// 轉蛋 / 抽卡 / 對戰 / 商店 / 塔羅 share one button shape: same
// height, title and subtitle type scale, so the five-button row
// reads as a balanced set and still fits phone width (subtitles
// stay short: 10金幣 / 10鑽石 / ×N / N分後更新 / 每日占卜).
const FEATURE_BTN =
  "flex h-[62px] min-w-0 flex-col items-center justify-center gap-1 rounded-3xl px-1 text-white shadow-md transition-transform active:scale-[0.97] disabled:opacity-55";
const FEATURE_BTN_TITLE =
  "flex items-center gap-1 whitespace-nowrap text-[15px] font-black leading-none tracking-[0.04em] sm:gap-1.5 sm:text-base";
const FEATURE_BTN_SUB =
  "whitespace-nowrap text-[10px] font-bold leading-none tabular-nums text-white/85 sm:text-[11px]";
// 即時狀態提示（進行中！/待刮/免費旋轉）絕對定位在按鈕底部
// (2027-01-02 {name}截圖修正)：不進 flex 排版，主標題位置與
// 無提示的按鈕完全對齊、不跑位。按鈕需加 relative。
const FEATURE_BTN_BADGE =
  "pointer-events-none absolute inset-x-0 bottom-[6px] whitespace-nowrap text-center text-[10px] font-bold leading-none tabular-nums text-white/85 sm:text-[11px]";

// Shared shell for event / walk / visit cards: the 2D character image
// sits full-width on top, text below it, so the UI never covers the
// characters (important for four-person travel scenes).
function CardShell({
  chip,
  chipColor,
  title,
  image,
  onClose,
  children,
  footer,
}: {
  chip: string;
  chipColor: string;
  title: string;
  image: { src: string; alt: string };
  onClose: () => void;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-3 pb-safe-offset-4 sm:items-center">
      <button
        type="button"
        aria-label="關閉卡片"
        onClick={onClose}
        className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-label={title}
        className="bubble-in relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-[28px] bg-[var(--surface)] shadow-2xl"
      >
        <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden">
          <img
            src={image.src}
            alt={image.alt}
            className="absolute inset-0 h-full w-full object-cover object-[50%_28%]"
          />
          <span
            className="absolute left-3 top-3 rounded-full px-3 py-1 text-[11px] font-black leading-[1.4] tracking-[0.14em] text-white shadow"
            style={{ background: chipColor }}
          >
            {chip}
          </span>
          <button
            type="button"
            aria-label="先關閉"
            onClick={onClose}
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm"
          >
            <X size={16} aria-hidden />
          </button>
        </div>
        <div className="px-5 pt-4">
          <h2 className="text-[19px] font-black leading-[1.35] tracking-wide">{title}</h2>
          {children}
        </div>
        <div className="px-5 pb-5 pt-4">{footer}</div>
      </div>
    </div>
  );
}


type CardResult = {
  type: "visit";
  friend: string;
  line: string;
  reply: string;
  replyVoiceKey: string;
};

export function App() {
  const queryClient = useQueryClient();
  const [expanded, setExpanded] = useState(false);
  const [anim, setAnim] = useState<"idle" | "jump" | "sway" | "sleep">("idle");
  const [deltas, setDeltas] = useState<{ label: string; value: number }[]>([]);
  const [floatKind, setFloatKind] = useState<Kind | "event" | null>(null);
  const [showWelcome, setShowWelcome] = useState(() => !hasPlayerName());
  const [notice, setNotice] = useState(() => saveRecoveryNotice ?? "");
  const [presentFriend, setPresentFriend] = useState<Friend | null>(null);
  const [eventOpen, setEventOpen] = useState(false);
  const [cardResult, setCardResult] = useState<CardResult | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [tab, setTab] = useState<"album" | "achieve" | "outfit" | "tasks" | "postcard" | "group" | "cards">("tasks");
  // Auto outfit (2026-12-13): when on, Kita changes into a random
  // UNLOCKED outfit once an hour. Locked outfits are never picked —
  // the candidate list is filtered to `unlocked` only, and the
  // server's setOutfit independently rejects locked outfits too.
  // The toggle and the last-change stamp persist in localStorage, so
  // coming back after an hour away triggers one change on entry.
  const [autoOutfitOn, setAutoOutfitOn] = useState<boolean>(() => {
    try {
      return localStorage.getItem("kita-auto-outfit") === "on";
    } catch {
      return false;
    }
  });
  const stampAutoOutfit = () => {
    try {
      localStorage.setItem("kita-auto-outfit-at", String(Date.now()));
    } catch {
      // Storage unavailable; cadence just won't survive a reload.
    }
  };
  const toggleAutoOutfit = () => {
    setAutoOutfitOn((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("kita-auto-outfit", next ? "on" : "off");
      } catch {
        // Storage unavailable; the toggle still applies this session.
      }
      if (next) {
        // Start the hourly clock from now; the effect below picks it
        // up once an hour has passed (enabling doesn't force an
        // immediate change away from a just-chosen outfit).
        stampAutoOutfit();
      }
      return next;
    });
  };
  // Kita's Japanese voice (2026-12-13, irodori-cpu cute voice):
  // on by default, toggle persists in localStorage. Clips only ever
  // start from a user gesture (interaction taps, play buttons, the
  // toggle itself, or tapping the room scene once for the greeting /
  // sign-in line) — never from timers or room entry.
  const [voiceOn, setVoiceOn] = useState<boolean>(initialVoiceEnabled);
  const [, setVoicePlaying] = useState<string | null>(null);
  const greetedRef = useRef(false);
  const pendingSigninVoiceRef = useRef(false);
  const speak = (key: string | null | undefined, category?: string | null) => {
    if (!voiceOn) return;
    greetedRef.current = true;
    const resolved = playVoice(key, {
      category,
      onEnded: () => setVoicePlaying(null),
    });
    if (resolved) setVoicePlaying(resolved);
  };
  const toggleVoice = () => {
    if (voiceOn) {
      setVoiceOn(false);
      persistVoiceEnabled(false);
      stopVoice();
      stopAllBgm();
      setVoicePlaying(null);
    } else {
      setVoiceOn(true);
      persistVoiceEnabled(true);
      // Still inside the 武鬥大會: resume its battle BGM.
      if (budokaiViewRef.current) setBudokaiBgmView(true);
      greetedRef.current = true;
      const resolved = playVoice(data?.voiceKey ?? "signin", {
        onEnded: () => setVoicePlaying(null),
      });
      if (resolved) setVoicePlaying(resolved);
    }
  };
  const [albumCat, setAlbumCat] = useState("all");
  const [outfitCat, setOutfitCat] = useState("all");
  const [outfitOnlyUnlocked, setOutfitOnlyUnlocked] = useState(false);
  const [cookOpen, setCookOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [shopTab, setShopTab] = useState<"items" | "decos">("items");
  // 禮物箱 (2026-12-14): code entry dialog opened from the button
  // right of the 語音 switch. The input/error/success are local
  // in-flight state; the claim history itself comes from the room.
  const [giftOpen, setGiftOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameName, setRenameName] = useState("");
  const [renameError, setRenameError] = useState("");
  const [giftCode, setGiftCode] = useState("");
  const [giftError, setGiftError] = useState("");
  const [giftSuccess, setGiftSuccess] = useState<Room["giftResult"]>(null);
  const [tarotOpen, setTarotOpen] = useState(false);
  const [slotOpen, setSlotOpen] = useState(false);
  const [scratchOpen, setScratchOpen] = useState(false);
  const [rhythmOpen, setRhythmOpen] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);
  const [mahjongOpen, setMahjongOpen] = useState(false);
  const [boardOpen, setBoardOpen] = useState(false);
  const [horseOpen, setHorseOpen] = useState(false);
  const [match3Open, setMatch3Open] = useState(false);
  const [blackjackOpen, setBlackjackOpen] = useState(false);
  const [redpointOpen, setRedpointOpen] = useState(false);
  const [issekaiOpen, setIssekaiOpen] = useState(false);
  // Background-music mutual exclusion (2026-12-20, 武鬥大會戰鬥
  // loop added 2026-12-21): the shared leisure loop （老虎機/
  // 刮刮樂/日麻館/消消樂）, the 賽馬場專屬 loop and the 武鬥大會
  // 戰鬥 loop never overlap — starting any stops the others, and
  // entering 練團室/對戰/抽卡 or flipping the master 語音 switch
  // off stops all. The horse/budokai loops are reached only
  // through their dynamic imports; the generation counters keep
  // a slow import from starting playback after the dialog
  // already closed.
  const horseBgmGenRef = useRef(0);
  const stopHorseBgmLazy = () => {
    horseBgmGenRef.current += 1;
    horseBgmStop?.();
  };
  const budokaiBgmGenRef = useRef(0);
  // Whether the 武鬥大會 view (tabs) is currently showing, so
  // flipping the master 語音 switch back on while still inside
  // resumes the battle loop (no extra switch, 2026-12-21).
  const budokaiViewRef = useRef(false);
  const stopBudokaiBgmLazy = () => {
    budokaiBgmGenRef.current += 1;
    budokaiBgmStop?.();
  };
  const stopAllBgm = () => {
    stopLeisureBgm();
    stopHorseBgmLazy();
    stopBudokaiBgmLazy();
  };
  const startSharedBgm = () => {
    stopHorseBgmLazy();
    stopBudokaiBgmLazy();
    startLeisureBgm();
  };
  // IssekaiDialog reports its view: entering the 武鬥大會 tabs
  // （契約/培養/裝備屋/技能屋/戰鬥） starts the battle loop from
  // the user's tap, leaving back to the 異界夢境 branch page (or
  // unmounting) stops it immediately.
  const setBudokaiBgmView = (inBudokai: boolean) => {
    budokaiViewRef.current = inBudokai;
    if (!inBudokai) {
      stopBudokaiBgmLazy();
      return;
    }
    stopLeisureBgm();
    stopHorseBgmLazy();
    const gen = budokaiBgmGenRef.current + 1;
    budokaiBgmGenRef.current = gen;
    void import("./budokaiBgm")
      .then((m) => {
        budokaiBgmStop = m.stopBudokaiBgm;
        if (budokaiBgmGenRef.current === gen) m.startBudokaiBgm();
      })
      .catch(() => undefined);
  };
  const openHorse = () => {
    stopLeisureBgm();
    stopBudokaiBgmLazy();
    const gen = horseBgmGenRef.current + 1;
    horseBgmGenRef.current = gen;
    setHorseOpen(true);
    void import("./horseBgm")
      .then((m) => {
        horseBgmStop = m.stopHorseBgm;
        if (horseBgmGenRef.current === gen) m.startHorseBgm();
      })
      .catch(() => undefined);
  };
  // 練團室（打歌）／日麻館（打牌）開啟期間不自動觸發隨機事件
  // (2026-12-16 玩家指示): the periodic room refresh pauses, any
  // refetch that still happens (e.g. server invalidate after a
  // settlement) tells getRoom to skip the auto-event roll, the
  // event card stays hidden until the game closes, and the other
  // background room calls (weather, shop shelf, auto outfit) wait
  // until then too. A pending event is never lost — it shows as
  // soon as the game dialog closes.
  const gameOpen = rhythmOpen || mahjongOpen || boardOpen || horseOpen || match3Open || issekaiOpen || blackjackOpen || redpointOpen;
  // 練團室 memory trim (2026-12-17, 音遊玩到一半跳回房間）: while a
  // song is loading or playing, the whole room <main> unmounts so
  // its scene/outfit/tab images release their decoded bitmaps
  // before the song loads — merely covering them with the
  // game kept them resident and the page got reclaimed mid-song.
  // App state (tab, filters, dialog state) survives; only the DOM
  // goes. Scroll position is captured on trim and restored when
  // the room remounts (back to the song list / result / close).
  const [rhythmTrimmed, setRhythmTrimmed] = useState(false);
  const rhythmTrimmedRef = useRef(false);
  const roomScrollRef = useRef(0);
  const handleRhythmTrimChange = useCallback((active: boolean) => {
    if (active && !rhythmTrimmedRef.current) {
      roomScrollRef.current = window.scrollY;
      rhythmTrimmedRef.current = true;
      setRhythmTrimmed(true);
    } else if (!active && rhythmTrimmedRef.current) {
      rhythmTrimmedRef.current = false;
      setRhythmTrimmed(false);
      const y = roomScrollRef.current;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => window.scrollTo(0, y));
      });
    }
  }, []);
  const [toast, setToast] = useState("");
  // Toast auto-dismiss timer, kept in a ref so the ✕ button (and a
  // newer toast) can cancel it — otherwise a dismissed daily
  // prompt's leftover timer could clear the next toast early
  // (2026-12-17 玩家要求每日提示右上加 X 可自己關掉).
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (text: string, ms: number) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(text);
    toastTimer.current = setTimeout(() => setToast(""), ms);
  };
  const dismissToast = () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = null;
    setToast("");
  };
  // Interrupted 練團室 run (2026-12-17 memory fix): if the last
  // run record is still active but was written by a previous page,
  // that page died mid-song (reclaimed / closed / crashed) and
  // this entry is the reload landing back in the room. Say so once
  // instead of silently dropping 玩家 back here; the record itself
  // stays on file in localStorage (kita-rhythm-run-v1). The
  // wording never blames switching to the background: the page
  // going hidden/pagehide/freeze is just as often the system
  // reclaiming it on its own (玩家 reported exactly that), so the
  // cause stays unstated and only the interruption is reported.
  const rhythmDiagnosticCheckedRef = useRef(false);
  useEffect(() => {
    if (rhythmDiagnosticCheckedRef.current) return;
    rhythmDiagnosticCheckedRef.current = true;
    const interrupted = consumeInterruptedRhythmRun();
    if (!interrupted) return;
    const what =
      interrupted.state === "loading" ? "載入到一半中斷了" : "演奏到一半中斷了";
    showToast(`上次練團室「${interrupted.title}」${what}，已記錄下來。`, 8000);
    // Mount-only check; showToast is stable enough for this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [groupData, setGroupData] = useState<Room["groupChat"]>(null);
  const [drawOpen, setDrawOpen] = useState(false);
  const [drawResults, setDrawResults] = useState<Room["cardResults"]>([]);
  const [dreamData, setDreamData] = useState<Room["dream"]>(null);
  const [battleData, setBattleData] = useState<Room["battleResult"]>(null);
  const animTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastEventId = useRef<string | null>(null);

  const room = useQuery({
    queryKey: ["room"],
    queryFn: () => api.getRoom({ suppressAutoEvent: gameOpen }),
    // Periodic refresh: stats drift and a chance for a random
    // event to appear while the room is open. Paused while
    // 練團室／日麻館 is open so no event interrupts 打歌／打牌.
    refetchInterval: gameOpen ? false : 90_000,
  });
  const data = room.data;
  // Dedicated event illustrations load on first need (2026-12-17
  // 瘦身； see loadEvImages): an event/dream card on screen, the
  // shop dialog (its header art), or the 圖鑑/回憶 tab. Re-render
  // once the map lands so cards swap from the shared fallback art
  // to their dedicated illustration.
  const [, setEvImagesTick] = useState(0);
  const needsEvImages =
    Boolean(data?.event) ||
    Boolean(dreamData) ||
    shopOpen ||
    tab === "album" ||
    tab === "postcard";
  useEffect(() => {
    if (!needsEvImages || evImages) return;
    let alive = true;
    void loadEvImages().then(() => {
      if (alive) setEvImagesTick((v) => v + 1);
    });
    return () => {
      alive = false;
    };
  }, [needsEvImages]);

  // Countdown ticker for cooldown buttons. Paused while 練團室／
  // 日麻館 is open (2026-12-17 lag fix): a whole-room re-render
  // every second under the game dropped frames mid-song, and the
  // cooldown labels it feeds are hidden behind the game anyway.
  // Resuming stamps nowMs immediately so labels are fresh on exit.
  useEffect(() => {
    if (gameOpen) return;
    setNowMs(Date.now());
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, [gameOpen]);

  // Shop shelf refreshes every 300 minutes; when the boundary passes while
  // the room is open, refetch once so the new stock shows right away.
  const shopRefreshTried = useRef<string | null>(null);
  useEffect(() => {
    const next = data?.shop.nextRefreshAt;
    if (gameOpen || !next || shopRefreshTried.current === next) return;
    if (nowMs >= new Date(next).getTime()) {
      shopRefreshTried.current = next;
      void room.refetch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nowMs, data?.shop.nextRefreshAt]);


  // Daily settlements on first entry (signin coins, ability
  // weakening, affection decay) share one toast so none overwrites
  // another.
  useEffect(() => {
    const parts: string[] = [];
    if (data && data.signinReward > 0) {
      pendingSigninVoiceRef.current = true;
      parts.push(`每日簽到 +${data.signinReward} 金幣 +${data.signinDiamonds} 鑽石（連續 ${data.signinStreak} 天）`);
    }
    const d = data?.statDecay;
    if (d) {
      parts.push(`今日能力削弱：樂團 -${d.band}（-${d.bandPct}%）、唱功 -${d.vocal}（-${d.vocalPct}%）、吉他 -${d.guitar}（-${d.guitarPct}%）（陪練／演唱會／商店道具可以補回來）`);
    }
    if (data?.affectionDecay) parts.push(affectionDecayText(data.affectionDecay));
    if (parts.length) {
      showToast(parts.join("\n"), parts.length > 1 ? 10000 : 6000);
    }
  }, [data?.statDecay, data?.affectionDecay, data?.signinReward, data?.signinDiamonds, data?.signinStreak]);

  // Open the event card when a new event appears (entry / timer / action).
  useEffect(() => {
    const id = data?.event?.id ?? null;
    if (id && id !== lastEventId.current) {
      lastEventId.current = id;
      setEventOpen(true);
    }
    if (!id) {
      lastEventId.current = null;
      setEventOpen(false);
    }
  }, [data?.event?.id]);

  const showDeltas = (prev: Room | undefined, next: Room) => {
    if (!prev) return;
    setDeltas(
      [
        { label: "精神", value: next.energy - prev.energy },
        { label: "心情", value: next.mood - prev.mood },
        { label: "肚子", value: next.hunger - prev.hunger },
        { label: "樂團", value: next.stats.band - prev.stats.band },
        { label: "唱功", value: next.stats.vocal - prev.stats.vocal },
        { label: "吉他", value: next.stats.guitar - prev.stats.guitar },
      ].filter((d) => d.value !== 0),
    );
  };

  const playAnim = (
    nextAnim: "jump" | "sway" | "sleep",
    kind: Kind | "event",
    ms = 2600,
  ) => {
    setAnim(nextAnim);
    setFloatKind(kind);
    if (animTimer.current) clearTimeout(animTimer.current);
    animTimer.current = setTimeout(() => {
      setAnim("idle");
      setDeltas([]);
      setFloatKind(null);
    }, ms);
  };

  const interact = useMutation({
    mutationFn: (args: { kind: Kind; friend?: Friend; recipeId?: string }) => api.interact(args),
    onSuccess: (next, args) => {
      const prev = queryClient.getQueryData<Room>(["room"]);
      showDeltas(prev, next);
      queryClient.setQueryData(["room"], next);
      setNotice(""); handleExtras(next);
      if (next.visitResult) speak(next.visitResult.replyVoiceKey);
      else if (args.kind === "walk" && next.event) speak(next.event.voiceKey, next.event.category);
      else speak(next.voiceKey);
      setPresentFriend(args.kind === "visit" ? (args.friend ?? null) : null);
      if (args.kind === "walk" && next.event) {
        // Coastal walk: the drawn 散步 event card carries the
        // scenery illustration, impressions and choices.
        setEventOpen(true);
      } else if (next.visitResult) {
        setCardResult({ type: "visit", ...next.visitResult });
      }
      playAnim(
        args.kind === "guitar"
          ? "sway"
          : args.kind === "rest"
            ? "sleep"
            : "jump",
        args.kind,
        args.kind === "rest" ? 6000 : 2600,
      );
    },
    onError: (error) =>
      setNotice(
        error instanceof Error && error.message
          ? error.message
          : "哎呀，剛剛沒傳成功，再點一次試試看？",
      ),
  });

  const triggerEvent = useMutation({
    mutationFn: () => api.spinGacha({}),
    onSuccess: (next) => {
      queryClient.setQueryData(["room"], next);
      setNotice(""); handleExtras(next);
      if (next.event) speak(next.event.voiceKey, next.event.category);
      setEventOpen(true);
    },
    onError: (error) => setNotice(error instanceof Error && error.message ? error.message : "轉蛋機卡住了，再點一次試試看？"),
  });

  const battle = useMutation({
    mutationFn: () => api.battle({}),
    onSuccess: (next) => {
      queryClient.setQueryData(["room"], next);
      setNotice(""); handleExtras(next);
      if (next.battleResult) setBattleData(next.battleResult);
    },
    onError: (error) => setNotice(error instanceof Error && error.message ? error.message : "對戰舞台還沒準備好，再點一次試試看？"),
  });

  const tarot = useMutation({
    mutationFn: () => api.drawTarot({}),
    onSuccess: (next) => {
      queryClient.setQueryData(["room"], next);
      setNotice("");
      if (next.tarotFresh) speak("tarot_generic");
    },
    onError: (error) => setNotice(error instanceof Error && error.message ? error.message : "水晶球霧霧的，再點一次試試看？"),
  });

  const chooseEvent = useMutation({
    mutationFn: (choice: 0 | 1) => api.chooseEvent({ choice }),
    onSuccess: (next, choice) => {
      const prev = queryClient.getQueryData<Room>(["room"]);
      const eventId = prev?.event?.id;
      showDeltas(prev, next);
      queryClient.setQueryData(["room"], next);
      setNotice(""); handleExtras(next);
      speak(next.voiceKey);
      setEventOpen(false);
      playAnim(
        eventId === "sleepy" && choice === 0
          ? "sleep"
          : eventId === "guitar_inspiration" || eventId === "livestream_prep"
            ? "sway"
            : "jump",
        "event",
        eventId === "sleepy" && choice === 0 ? 6000 : 2600,
      );
    },
    onError: (error) =>
      setNotice(
        error instanceof Error && error.message
          ? error.message
          : "哎呀，剛剛沒傳成功，再點一次試試看？",
      ),
  });

  const handleExtras = (next: Room) => {
    // 數值變動提示（+N 金幣、樂團／唱功／吉他 +N）不再跳棕色
    // 提示框（2026-12-17 玩家要求）；數值本身照常入帳、畫面
    // 上的金幣與能力數字照常更新。每日提示（簽到／能力削弱／
    // 好感度衰減）保留，商店使用結果與成就達成也照常提示。
    const notes: string[] = [];
    if (next.signinReward > 0) notes.push(`每日簽到 +${next.signinReward} 金幣 +${next.signinDiamonds} 鑽石（連續 ${next.signinStreak} 天）`);
    if (next.shopResult) notes.push(`使用「${next.shopResult.name}」：${next.shopResult.text}`);
    const d = next.statDecay;
    if (d) notes.push(`今日能力削弱：樂團 -${d.band}（-${d.bandPct}%）、唱功 -${d.vocal}（-${d.vocalPct}%）、吉他 -${d.guitar}（-${d.guitarPct}%）`);
    if (next.affectionDecay) notes.push(affectionDecayText(next.affectionDecay));
    for (const a of next.newAchievements) notes.push(`成就達成：${a}！`);
    if (notes.length) showToast(notes.join("\n"), notes.length > 1 ? 8000 : 5000);
    if (next.dream) setDreamData(next.dream);
  };
  const feature = useMutation({
    mutationFn: async (arg: (() => Promise<Room>) | { fn: () => Promise<Room>; openEvent?: boolean }) =>
      typeof arg === "function" ? arg() : arg.fn(),
    onSuccess: (next, arg) => {
      const prevRoom = queryClient.getQueryData<Room>(["room"]);
      showDeltas(prevRoom, next);
      queryClient.setQueryData(["room"], next);
      setNotice(""); handleExtras(next);
      if (next.event && typeof arg !== "function" && arg.openEvent) {
        speak(next.event.voiceKey, next.event.category);
      } else if (next.voiceKey && next.voiceKey !== prevRoom?.voiceKey) {
        speak(next.voiceKey);
      }
      if (next.groupChat) setGroupData(next.groupChat);
      if (next.event && typeof arg !== "function" && arg.openEvent) setEventOpen(true);
    },
    onError: (error) => setNotice(error instanceof Error && error.message ? error.message : "哎呀，剛剛沒傳成功，再試一次？"),
  });

  // 抽卡 (2026-12-13): 10 diamonds a draw, 100 for 十連抽
  // (2026-12-17); the results drive the reveal in DrawCardDialog
  // (new cards pop out, duplicates show as fragments). Errors
  // (not enough diamonds) surface in the room notice.
  const drawCard = useMutation({
    mutationFn: (count: 1 | 10) => api.drawCard({ count }),
    onSuccess: (next) => {
      const prevRoom = queryClient.getQueryData<Room>(["room"]);
      showDeltas(prevRoom, next);
      queryClient.setQueryData(["room"], next);
      setNotice(""); handleExtras(next);
      setDrawResults(next.cardResults);
      if (next.voiceKey && next.voiceKey !== prevRoom?.voiceKey) {
        speak(next.voiceKey);
      }
    },
    onError: (error) => setNotice(error instanceof Error && error.message ? error.message : "抽卡機卡住了，再點一次試試看？"),
  });

  // 禮物箱序號兌換 (2026-12-14): errors (unknown / already claimed /
  // outside its window) stay inside the dialog next to the input;
  // success shows the claimed reward there and updates the room
  // (balances, dialogue, history) from the same response.
  const redeemGift = useMutation({
    mutationFn: (code: string) => api.redeemGiftCode({ code }),
    onSuccess: (next) => {
      queryClient.setQueryData(["room"], next);
      setNotice("");
      setGiftError("");
      setGiftSuccess(next.giftResult);
      setGiftCode("");
      if (next.newAchievements.length) {
        showToast(next.newAchievements.map((a) => `成就達成：${a}！`).join("\n"), 5000);
      }
    },
    onError: (error) =>
      setGiftError(
        error instanceof Error && error.message
          ? error.message
          : "禮物箱卡住了，再試一次好嗎？",
      ),
  });
  const submitGiftCode = () => {
    const code = giftCode.trim();
    if (!code) {
      setGiftError("先輸入序號喔！");
      return;
    }
    setGiftError("");
    setGiftSuccess(null);
    redeemGift.mutate(code);
  };

  // 改名 (2027-01-02): 100 diamonds, errors stay in the dialog;
  // success closes it, the header badge shows the new name, and
  // the nickname meta (留言板/台詞稱呼) syncs to the same name.
  const renameUser = useMutation({
    mutationFn: (name: string) => api.renameUser({ name }),
    onSuccess: (next) => {
      queryClient.setQueryData(["room"], next);
      void setPlayerName(next.userName);
      setNotice("");
      setRenameError("");
      setRenameOpen(false);
      showToast(`改名成功！現在叫「${next.userName}」喔🎸`, 5000);
    },
    onError: (error) =>
      setRenameError(
        error instanceof Error && error.message
          ? error.message
          : "改名卡住了，再試一次好嗎？",
      ),
  });
  const submitRename = () => {
    const name = renameName.trim();
    if (!name) {
      setRenameError("先輸入新名字喔！");
      return;
    }
    if (data && name === data.userName) {
      setRenameError("這就是現在的名字喔，換一個吧！");
      return;
    }
    setRenameError("");
    renameUser.mutate(name);
  };

  const busy = interact.isPending || triggerEvent.isPending || chooseEvent.isPending || feature.isPending || battle.isPending || tarot.isPending || drawCard.isPending || redeemGift.isPending || renameUser.isPending;

  // Auto outfit hourly change: checked on entry, on each room
  // refetch, and once a minute while the room stays open. Only
  // outfits flagged `unlocked` are candidates (never locked ones),
  // excluding the one already worn. The stamp is written before the
  // request so a failure waits for the next hour instead of looping.
  const autoOutfitMinute = Math.floor(nowMs / 60_000);
  useEffect(() => {
    if (!autoOutfitOn || !data || busy || battleData || gameOpen) return;
    let last = 0;
    try {
      last = Number(localStorage.getItem("kita-auto-outfit-at") ?? 0) || 0;
    } catch {
      last = 0;
    }
    if (last === 0) {
      // Enabled in a previous session but no stamp survived: start
      // the clock now rather than changing immediately.
      stampAutoOutfit();
      return;
    }
    if (Date.now() - last < 60 * 60 * 1000) return;
    const candidates = data.outfits.filter((o) => o.unlocked && o.id !== data.outfit);
    if (candidates.length === 0) {
      // Only one unlocked outfit (the one worn): nothing to change
      // into; re-check next hour in case more unlock meanwhile.
      stampAutoOutfit();
      return;
    }
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    if (!pick) return;
    stampAutoOutfit();
    feature.mutate(() => api.setOutfit({ outfitId: pick.id }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOutfitOn, autoOutfitMinute, data?.outfit, busy, battleData, gameOpen]);

  const cooldownRemaining = (kind: CooldownKind): number => {
    const until = data?.cooldowns[kind];
    if (!until) return 0;
    // All room cooldowns are 1 hour (2026-12-12); cap the display so
    // a stale longer cooldown from before the change reads ≤60 分.
    const maxMs = 3_600_000;
    return Math.min(
      maxMs,
      Math.max(0, new Date(until).getTime() - nowMs),
    );
  };
  const visitCooling = cooldownRemaining("visit");

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* room-paused freezes the room's CSS animations (outfit
          motion, sparkles) while a game covers it — the
          game dialogs render outside <main>, so their own
          animations keep running (2026-12-17 lag fix). While a
          練團室 song loads/plays the room unmounts entirely
          (rhythmTrimmed, 2026-12-17 memory fix) so its images
          release their decoded bitmaps; it remounts on the way
          back to the song list / result. */}
      {!rhythmTrimmed && (
      <main className={`mx-auto w-full max-w-md px-3 pb-safe-offset-4 pt-3 sm:max-w-2xl ${gameOpen ? "room-paused" : ""}`}>
        {/* Header: title, user-name badge, status bars (scene
            fixed to daytime 2026-12-17; the weather badge was
            removed 2027-01-02 and replaced by the player's
            name — tapping it opens the 100-diamond rename
            dialog) */}
        <section className="rounded-[28px] bg-[var(--surface)] p-4 shadow-[0_10px_30px_rgba(180,90,60,0.14)]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="flex items-center gap-1.5 text-xl font-black tracking-wide">
              <Sparkles size={22} className="text-[#e8a33d]" aria-hidden />
              喜多郁代的房間
            </h1>
            {data && (
              <button
                type="button"
                aria-label={`你的名字：${data.userName}，點我花 ${data.renameCost} 鑽石改名`}
                onClick={() => {
                  setRenameName(data.userName);
                  setRenameError("");
                  setRenameOpen(true);
                }}
                className="flex items-center gap-1.5 rounded-full bg-[#f0f0f0] px-3 py-1 text-sm font-black text-[#5f5f5f] transition-transform active:scale-95 dark:bg-[#3d3d3d] dark:text-[#e8e8e8]"
              >
                {data.userName}
                <Pencil size={13} aria-hidden className="opacity-60" />
              </button>
            )}
            {data && (
              <span className="flex items-center gap-1 rounded-full bg-[#fff0c9] px-3 py-1 text-sm font-black tabular-nums text-[#9a6a12] dark:bg-[#57451c] dark:text-[#ffd98a]">
                <Coins size={15} aria-hidden /> {data.coins} 金幣
                <span className="text-xs font-bold opacity-80">今日 +{data.coinsToday}</span>
              </span>
            )}
            {data && (
              <span className="flex items-center gap-1 rounded-full bg-[#e3f2fb] px-3 py-1 text-sm font-black tabular-nums text-[#1d5f8c] dark:bg-[#1d3a52] dark:text-[#bfe6ff]">
                <Gem size={15} aria-hidden /> {data.diamonds} 鑽石
              </span>
            )}
          </div>

          {room.isPending && (
            <p className="py-6 text-center text-sm font-bold text-[var(--dim)]">
              正在打開房門……
            </p>
          )}
          {room.isError && (
            <div className="py-4 text-center">
              <p className="text-sm font-bold">房門好像卡住了，再試一次好嗎？</p>
              <button
                type="button"
                onClick={() => room.refetch()}
                className="mt-2 rounded-full bg-[var(--accent)] px-5 py-2 text-sm font-bold text-white"
              >
                重新打開房間
              </button>
            </div>
          )}

          {data && (
            <>
              <div className="mt-3 flex items-center gap-2">
                <span className="shrink-0 rounded-full bg-[#fff0c9] px-3 py-1.5 text-sm font-black text-[#9a6a12] dark:bg-[#57451c] dark:text-[#ffd98a]">
                  {moodLabel(data)}
                </span>
                <span className="text-xs font-bold text-[var(--dim)]">
                  結束樂團 · 主唱喜多郁代
                </span>
              </div>

              {/* Band rank (left, no next-rank subtitle) + reputation
                  centered in 萬 + fans on the right, also in 萬
                  (2026-12-13). The 1fr/auto/1fr grid keeps 聲望 at
                  the bar's true center. */}
              <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-3xl bg-gradient-to-r from-[#3a1630] to-[#6d214f] px-3.5 py-2.5 text-white shadow-md">
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15" aria-hidden>
                    <Crown size={24} className="text-[#ffd98a]" />
                  </span>
                  <span className="min-w-0">
                    <span className="block whitespace-nowrap text-[11px] font-black tracking-wide text-[#ffb9cc]">
                      樂團等級
                    </span>
                    <span className="block whitespace-nowrap text-2xl font-black leading-none">
                      {data.rank.label}
                    </span>
                  </span>
                </span>
                <span className="text-center">
                  <span className="flex items-center justify-center gap-1 text-[11px] font-black tracking-wide text-[#ffb9cc]">
                    <Star size={12} className="fill-[#ffd98a] text-[#ffd98a]" aria-hidden /> 聲望
                  </span>
                  <span className="block whitespace-nowrap text-xl font-black leading-tight tabular-nums">
                    {formatWan(data.rank.reputation, "萬")}
                  </span>
                </span>
                <span className="justify-self-end text-right">
                  <span className="flex items-center justify-end gap-1 text-[11px] font-black tracking-wide text-[#ffb9cc]">
                    <Users size={12} className="text-[#ffd98a]" aria-hidden /> 粉絲數
                  </span>
                  <span className="block whitespace-nowrap text-xl font-black leading-tight tabular-nums">
                    {formatWan(data.fans, "萬")}
                  </span>
                </span>
              </div>
              {/* Rank-bar subtitle hidden 2026-12-14 at 玩家's request
                  (next-rank exp/rep requirements line removed). */}

              {/* Numeric stats: condition + abilities (cap 9,999) */}
              <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
                <StatChip icon={<BatteryCharging size={15} />} label="精神" value={data.energy} color="#f59e0b" />
                <StatChip icon={<Heart size={15} />} label="心情" value={data.mood} color="#ec4899" />
                <StatChip icon={<CakeSlice size={15} />} label="肚子" value={data.hunger} color="#22a06b" />
                <StatChip icon={<Users size={15} />} label="樂團" value={data.stats.band} color="#7c6bb0" />
                <StatChip icon={<Mic size={15} />} label="唱功" value={data.stats.vocal} color="#e5484d" />
                <StatChip icon={<Guitar size={15} />} label="吉他" value={data.stats.guitar} color="#2e7d8c" />
              </div>

              <div className="mt-3 grid grid-cols-[1.2fr_0.95fr_1fr_0.8fr] items-center gap-1.5">
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setExpanded((v) => !v)}
                  className="flex items-center justify-center gap-1 whitespace-nowrap rounded-full bg-black/5 px-2 py-1.5 text-sm font-bold dark:bg-white/10"
                >
                  {expanded ? "收起資訊" : "展開資訊"}
                  <ChevronDown
                    size={16}
                    className={`transition-transform ${expanded ? "rotate-180" : ""}`}
                    aria-hidden
                  />
                </button>
                <button
                  type="button"
                  aria-pressed={voiceOn}
                  aria-label={voiceOn ? "關閉喜多語音" : "開啟喜多語音"}
                  onClick={toggleVoice}
                  className={`flex items-center justify-center gap-1 whitespace-nowrap rounded-full px-2 py-1.5 text-sm font-black shadow-sm transition-transform active:scale-95 ${
                    voiceOn
                      ? "bg-[#f06a8a] text-white"
                      : "bg-black/[0.06] text-[var(--dim)] dark:bg-white/10"
                  }`}
                >
                  {voiceOn ? <Volume2 size={15} aria-hidden /> : <VolumeX size={15} aria-hidden />}
                  語音{voiceOn ? "開" : "關"}
                </button>
                {/* 禮物箱 (2026-12-14): immediately right of the 語音
                    switch, same pill size; the row's gap-2 gives it
                    exactly the spacing 展開資訊→語音 has on the left. */}
                <button
                  type="button"
                  aria-label="開啟禮物箱，輸入序號領取獎勵"
                  onClick={() => {
                    setGiftError("");
                    setGiftSuccess(null);
                    setGiftOpen(true);
                  }}
                  className="flex items-center justify-center gap-1 whitespace-nowrap rounded-full bg-[#fff0c9] px-2 py-1.5 text-sm font-black text-[#9a6a12] shadow-sm transition-transform active:scale-95 dark:bg-[#57451c] dark:text-[#ffd98a]"
                >
                  <Gift size={15} aria-hidden />
                  禮物箱
                </button>
                <button
                  type="button"
                  aria-label="玩家與存檔設定"
                  onClick={() => {
                    setExpanded(true);
                    setTimeout(() => {
                      document
                        .getElementById("public-panel")
                        ?.scrollIntoView({ behavior: "smooth", block: "center" });
                    }, 80);
                  }}
                  className="flex items-center justify-center gap-1 whitespace-nowrap rounded-full bg-black/[0.06] px-2 py-1.5 text-sm font-black text-[var(--dim)] shadow-sm transition-transform active:scale-95 dark:bg-white/10"
                >
                  <Save size={15} aria-hidden />
                  存檔
                </button>
              </div>

              {expanded && (
                <div className="mt-3 space-y-3 text-sm">
                  <PublicPanel />
                  <div className="grid grid-cols-5 gap-2 text-center sm:grid-cols-10">
                    {(
                      [
                        ["餵食", data.counts.feed],
                        ["陪練", data.counts.guitar],
                        ["休息", data.counts.rest],
                        ["聊天", data.counts.chat],
                        ["散步", data.counts.walk],
                        ["團員串門", data.counts.visit],
                        ["隨機事件", data.counts.event],
                        ["對戰", data.counts.battle],
                        ["對戰勝利", data.counts.battleWins],
                        ["塔羅占卜", data.counts.tarot],
                        ["抽卡", data.counts.cardDraws],
                        ["卡片收藏", data.cards.collectedCount],
                        ["老虎機", data.casino.slot.plays],
                        ["刮刮樂", data.casino.scratch.plays],
                        ["刮刮樂大獎", data.casino.scratch.jackpots],
                        ["練團室", data.rhythm.songs.reduce((sum, s) => sum + s.normal.plays + s.hard.plays, 0)],
                        ["賽馬出賽", data.horse.totalRaces],
                        ["賽馬冠軍", data.horse.totalWins],
                        ["消消樂", data.match3.plays],
                        ["黑傑克", data.poker.blackjack.plays],
                        ["撿紅點", data.poker.redpoint.plays],
                      ] as const
                    ).map(([label, n]) => (
                      <div
                        key={label}
                        className="rounded-2xl bg-black/[0.04] px-1 py-2 dark:bg-white/[0.07]"
                      >
                        <div className="text-lg font-black tabular-nums">{n}</div>
                        <div className="text-xs font-bold text-[var(--dim)]">
                          {label}次數
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="font-medium leading-relaxed text-[var(--dim)]">
                    語音：喜多會用日文可愛語音說話，畫面上的繁體中文就是字幕。進房問候、簽到、餵食／料理、陪練、休息、聊天、團員來訪時喜多的回應、對戰勝敗都是逐句配音；轉蛋與散步的事件卡依分類播放代表語音（四人演唱會特別事件逐句配音），換裝／商店／抽卡／塔羅各有一句代表台詞。所有聲音（語音、對戰與抽卡的音樂音效）統一由展開資訊旁的「語音」大開關控制，預設開啟、設定會保存；點一下房間場景會播問候（或簽到）台詞。團員來訪時只有喜多的回應有語音，團員的台詞以文字呈現。
                  </p>
                  <p className="font-medium leading-relaxed text-[var(--dim)]">
                    餵食／陪練／休息／聊天／散步冷卻統一每1小時（散步走臺中（大甲/大安/外埔/清水/沙鹿/梧棲/龍井/大肚共56個景點111個事件，團員隨機同行，有選項、收圖鑑留回憶），休息精神隨機+50~90（報告顯示實際回復數字）；精神隨時間消耗已放慢為原來的一半，心情與肚子消耗已加快為原來的四倍；精神降到10以下後，精神的持續消耗改由心情與肚子各分攤一半；精神/心情/肚子任兩項低於10、或任一項歸零時，會觸發強制事件「喜多的大爆發：怒吃大喝之夜」——喜多生氣跑去大吃大喝、扣100金幣（金幣不足扣到0為止），吃飽後三項數值回復至安全值）、團員來訪也每1小時；樂團對戰改為每20分鐘累積1次、可累積（離線也累積、無上限），按下對戰一次消耗全部累積次數（不再一次只扣1次），只打一場演出判定勝負，結算成果乘上消耗次數（贏的經驗／聲望／粉絲／金幣／鑽石、輸的扣經驗／聲望（同階勝利獎勵平均的60~100%）、場次／勝場／連勝都×次數，結果顯示單場金額×次數明細；心情／精神／好感／每日任務照一場演出），按鈕只顯示可用次數、不顯示冷卻。演唱會事件會提升樂團／唱功，陪練提升吉他（上限9,999；增幅會隨目前數值比例放大，數值越高一次增加越多）；每天首次進房結算一次：樂團／唱功／吉他三項能力各隨機削弱1%～5%（三項各自抽比例、顯示結算提示，不低於初始保底值，數值越高扣的點數越多），靠陪練、演唱會與商店道具維持；四人好感度也每天首次進房各隨機衰減1～3級（不低於LV1、顯示結算提示，已解鎖的換裝保留不會被鎖回去），靠互動、事件與群聊補回來（團員群聊共200種話題：Live演出、練團製作、SNS宣傳周邊、學校生活、打工金錢、季節節日、出遊美食、團員夢想、健康美容，話題跳躍輪替、200種全部出現前不重複；選完回覆選項會隨機增加該選項對應團員好感度1~5點，結果會顯示實際數字）。對戰對手等級在我方等級-30%～+150%內出現（至少上下各1階，範圍內都遇得到），並依勝率調整匹配：以55%勝率為基準，總勝率與近10場勝率偏離基準越高、對手在範圍內越偏強，低於基準則偏弱（偏離越大偏向越明顯），按鈕下方會顯示勝率、55%基準與匹配說明；勝負由確定性多要素戰力評估決定、不擲骰：等級權重、樂團/唱功/吉他能力、三圍均衡、聲望與粉絲、好感羈絆、精神/心情/肚子與團員到場、換裝造型、圖鑑與成就、近期事件氣勢、對戰戰績、舞台經驗、簽到與每日任務累積、塔羅運勢、曲風相性共14項加權（能力超過999的部分以對數壓縮換算戰力，高等級對手三圍也會成長到數千），對手也有對應的聲望/粉絲/狀態/默契等細項，結果會顯示逐項評估明細與優勢劣勢摘要；贏了增加聲望、對戰經驗與粉絲數，粉絲增量依對手等級等比例放大（對手每高一階約多33%、越級挑戰再加成，輸了粉絲不減少），經驗與聲望兩者達標就升級、粉絲數不列入升級門檻（聲望與右邊粉絲數在樂團等級列內都以萬為單位）（E-到SSS+，越後面越困難；2026-12-18升階曲線重做，同階對手勝率55%、每天打滿72次的期望值約1個月到S-、3個月SS-、1年SSS-、2年SSS、5年SSS+，改版前既有等級保留不降），並額外獲得單場10金幣、連勝每多1場金幣再多10%（1連勝10、2連勝11、3連勝12枚依此類推，一次消耗多次時單場金幣×次數、連勝一次加上消耗次數，結果顯示連勝與加成）；對手共50個原創樂團（不同團名、曲風、標誌、配色與口號）；演出先打五場對位對決——主唱對決（喜多）、吉他手對決（小孤獨）、貝斯手對決（涼）、鼓手對決（虹夏）、支持者對決，對手成員是佩戴樂團標誌的白灰人影剪影，每個樂團各位置強弱固定不同，五場分數由對應能力、團員好感、當日狀態、粉絲數與總戰力差距推導（單場可輸、不改變勝負），接著三首歌熱度決勝，整段7秒可跳過、震動特效加強（每場對位對決與三曲決勝都會震屏，被壓制的一方面板劇烈搖晃），結果附五場對決戰績；對戰演出有合成的背景音樂與音效（原創搖滾循環＋五場對決各有專屬樂器音效、勝利金幣聲），由頂部語音大開關統一控制；輸了連勝重置為0且不扣金幣、改扣單場經驗與聲望再×消耗次數（經驗與聲望兩者都扣，金額為同階勝利獎勵平均的隨機60~100%，平均80%；結果顯示扣減比例與數字，不扣成負數，跌破門檻時等級會下降、但不低於改版前既有等級），對戰後常會接著出現對戰勝利／敗北事件。對戰勝利另外隨機獲得單場1~5顆鑽石×消耗次數，轉蛋右邊的「抽卡」10顆鑽石抽一次、100顆鑽石抽十次（十連抽演出只有新卡會跳出來顯示，抽到舊卡只顯示獲得的碎片數量）收藏卡片：孤獨搖滾7位角色（喜多郁代、後藤一里、伊地知虹夏、山田涼、伊地知星歌、廣井菊里、後藤二里）、MyGO!!!!! 5位角色（高松燈、千早愛音、要樂奈、長崎爽世、椎名立希）、Ave Mujica 5位角色（豐川祥子、三角初華、若葉睦、八幡海鈴、祐天寺若麥）、Girls Band Cry 5位角色（井芹仁菜、河原木桃香、安和昴、海老塚智、魯帕）各20張共440張（2027-01-02新增新年參拜卡，22位角色各稀有度再加一張），R每角色2種卡面、SR3種、SSR4種、UR5種、LR6種，越稀有卡面與卡框越華麗，機率R70%、SR25%、SSR4%、UR0.9%、LR0.1%；抽到重複卡另外獲得保底碎片（基礎R1個、SR2個、SSR10個、UR25個、LR100個；同一張卡持有滿100張後重複碎片以200%結算、滿200張300%，每多100張再+100%，例如R卡持有100張時重複+2個、200張時+3個），集滿1000個下次抽卡必出UR或LR並扣除1000個；卡片純收藏沒有能力效果，在「卡片」分頁觀看（可依作品（孤獨搖滾/MyGO!!!!!/Ave Mujica/Girls Band Cry）/稀有度篩選、未收集剪影、點開大圖）。換裝共165套（2026-12-14 新增33套冒險主題服裝：登山、海邊、百貨、夜店與聯合演出造型，售價520~999金幣或以成就/好感/圖鑑解鎖）。轉蛋10金幣一次，事件共1879個：劇情日常252、台灣旅遊264（含原散步10個景點移入轉蛋的散步回憶）、日本旅遊253、溫泉71、演唱會81（含低機率四人演唱會特別事件）、對戰100、世界旅遊155（38處世界景點各4篇：初訪／再訪／黃昏／美食）、巡迴演唱會152（38座巡迴城市各4場：開場曲／新歌首演／安可／壓軸，巡迴場次也會提升樂團／唱功與聲望）、各國節日56（原18個節日各3篇：台灣端午龍舟與河岸烤肉、中秋烤肉賞月、春節年貨大街、元宵燈會、大甲媽祖遶境、日本櫻花祭／夏日祭典／札幌雪祭、泰國潑水節、印度排燈節、巴西嘉年華、西班牙番茄節、墨西哥亡靈節、德國慕尼黑啤酒節、越南春節花市、美國獨立日、荷蘭鬱金香節、韓國燃燈會，另加泰國水燈節、韓國保寧泥漿節）、特殊活動54（18種活動各3篇：泰國曼谷電音節、高雄大港開唱、富士搖滾、英國草地音樂祭、首爾K-POP音樂祭、台東熱氣球嘉年華、澎湖海上花火、加拿大冰雪節、雪梨燈光節、福隆沙雕、峇里島風箏節、紐約馬拉松應援、黃金海岸衝浪、瑞士滑雪、蒂卡波觀星、印度侯麗節、巴黎時裝週、德島阿波舞，音樂祭活動也會提升樂團／唱功與聲望）、登山健行48（12座世界名山各4篇：富士山、玉山、馬特洪峰、聖母峰基地營、吉力馬札羅、馬丘比丘、優勝美地半圓頂、黃山、庫克山、教會山、漢拏山、白朗峰）、海邊游泳40（10處海灘各4篇：沖繩、墾丁、普吉島、峇里島、邦代、威基基、馬爾地夫、聖托里尼、里約科帕卡巴納、釜山海雲台）、百貨購物32（8處百貨商圈各4篇：台北101、銀座、明洞、海港城、烏節路、巴黎老佛爺、倫敦哈洛德、紐約第五大道）、夜店駐唱32（8間音樂夜店各4篇：下北澤、心齋橋、弘大、信義區、蘭桂坊、考山路、倫敦Soho、布魯克林）、聯合演出48（12場與原創知名樂團的聯合演出各4篇，夜店駐唱與聯合演出也會提升樂團／唱功與聲望）、台灣百岳108（27座台灣百岳各4篇：玉山主峰、雪山主峰、秀姑巒山、南湖大山、玉山東峰、奇萊北峰、合歡主峰、合歡東峰、合歡北峰、石門山、三叉山嘉明湖、向陽山、北大武山、關山、塔關山、庫哈諾辛山、畢祿山、羊頭山、屏風山、白姑大山、品田山、桃山、志佳陽大山、大霸尖山、小霸尖山、奇萊南峰、郡大山，出發／攻頂／補給美食／日出雲海，過場圖是寫實山林背景、角色穿登山裝備）、手作工坊23（滴膠吊飾、香氛蠟燭、手工皂、羊毛氈、皮革敲字、木工板凳、串珠、刺繡、棒針、鉤針、熱縮片、馬賽克、苔蘚微景觀、編繩掛毯、橡皮章、捲紙、摺紙紙鶴、雪花水晶球、簇絨地毯、調香、玻璃吹製、繞線戒指、拼布提袋）、寵物照顧23（柴犬散步、柯基洗澡、長毛貓梳毛、兔籠換牧草、倉鼠跑道、玄鳳鸚鵡、金魚缸換水、陸龜曬背燈、刺蝟滾球、守宮保濕、雪貂隧道、天竺鼠、龍貓沙浴、六角恐龍、鬥魚水草缸、寄居蟹換殼、文鳥手養、蜜袋鼯滑翔、迷你豬泥巴浴、山羊幼崽餵奶、水豚餵食、狐獴站崗、迷你馬梳鬃）、傳統工藝23（藍染、漆器描金、竹編籃、藺草編帽、剪紙窗花、書法扇面、篆刻、捏麵人、糖畫、皮影操偶、燈籠糊紙、摺扇繪畫、織布機、貼金、景泰藍掐絲、木雕面具、青花瓷彩繪、藤編椅面、製墨、手工造紙、錫器敲紋、漆線雕、陀螺彩繪）、科學實驗23（顯微鏡洋蔥細胞、小蘇打火山、明礬結晶、紫甘藍酸鹼變色、串聯電路、磁力線鐵粉、鹽水雞蛋浮沉、單擺、滑輪組、紙橋承重、水火箭、太陽能小車、風力發電小風車、雨量筒、豆苗向光性、蝴蝶羽化、化石挖掘、岩石硬度、音叉聲波、草莓DNA萃取、乾冰泡泡、磁懸浮列車模型、稜鏡分光）、園藝與花草11（玫瑰嫁接、繡球調色、多肉葉插、盆景松整枝、蘭花分株換盆、育苗盤播種、堆肥翻堆、藤蔓棚架、花壇邊界石、昆蟲旅館、壓花書籤）、桌遊與益智10（圍棋、拉密、千片拼圖、數獨、魔術方塊、資源拓荒桌遊、合作解謎卡牌、疊疊樂、記憶翻牌、字母拼字）、天文與宇宙10（天文館穹幕、流星雨野餐、月相記錄、日晷測影、星座盤、火星探測車模型、太空站對接模擬、隕石標本、日食觀測、行星儀）、農場與田園10（插秧、擠牛奶、撿雞蛋、蜂箱採蜜、芒果套袋、曬穀翻穀、茶園採茶、水圳清淤、碾米、稻草人製作）；圖鑑另有散步111個，只由散步抽取，總計1990個。世界旅遊、巡迴演唱會、各國節日、特殊活動、登山健行、海邊游泳、百貨購物、夜店駐唱、聯合演出、台灣百岳、手作工坊、寵物照顧、傳統工藝、科學實驗、園藝與花草、桌遊與益智、天文與宇宙與農場與田園完成後也會留下回憶，收進圖鑑右邊的「回憶」。每日任務每天隨機排10個（從餵食、轉蛋、來訪、聊天、陪練、散步、隨機事件、群聊、抽卡、對戰、休息、老虎機、刮刮樂、商店購物、練團室、消消樂等16種隨機挑）、一次只顯示3個，完成並領取獎勵後下一個才補進來，任務分頁會顯示今日進度（例如3/10），每個任務獎勵隨機10~99金幣、只有顯示中的任務會累積進度。房間標題右邊顯示你的名字，點名字可以花100鑽石改名（1~12個字，留言板與台詞稱呼會同步）。每日簽到首次進房 +100 金幣 +100 鑽石，連續簽到每多 1 天金幣與鑽石各 +3（第 1 天各 100、第 2 天各 103、第 3 天各 106），連續加成上限 +90、連續 30 天起各 190 封頂，斷簽重置為第 1 天。商店每300分鐘上架8種一次性道具（共80種，其中20種是吉他道具、30種是四人好感與團練/唱功道具：喜多/小孤獨/虹夏/涼單人專屬好感各3階、全員好感3階、團練（樂團）7種、唱功8種，價格與增幅依道具敘述由便宜小幅到昂貴大幅；原價18～180金幣、現價每日浮動漲跌33%以內且不設金額上下限，介面顯示原價／現價／漲跌，貨架每300分鐘換一次、介面顯示下次更新倒數），買了立刻使用，小幅提升能力（增幅隨目前數值比例放大、貨架顯示實際增加量，上限9,999）、四人好感（上限LV99）、經驗或聲望。商店標題旁可切換「道具／佈置」：佈置是房間背景圖（左邊窗景、右邊室內），每款固定1000金幣、和道具一樣每300分鐘隨機上架5~7種，買下永久擁有並立刻套用、之後隨時可切換，原本的臺中窗景房間是免費的預設佈置（目前101款：台北窗景樂團房、阿里山雲海山間小屋、北海道雪原少女房、東京窗景時尚女孩房、秋葉原窗景宅女房、高雄港都海洋房、花蓮窗景山海房、暴雨窗景溫暖避雨房、颱風天備糧小窩、下雪天暖爐小屋、山林露營帳篷小屋、京都窗景和風房、首爾窗景韓系房、巴黎窗景法式房、紐約窗景Loft房、威尼斯運河義式房、沖繩海景海島房、墾丁海景南島房、玉山窗景登山小屋、九份窗景老街茶屋、日月潭窗景湖畔木屋、海底水族窗、峇里島藤編房、竹林禪意房、城堡公主房、田園農場、富士山溫泉旅館、溫室花房、香港維港摩登房、古典圖書館、倫敦英倫圖書房、星空天文台（夜景）、大阪道頓堀霓虹音樂房、澎湖玄武岩、普羅旺斯薰衣草石屋、復古喫茶店、櫻花河畔粉房、聖托里尼愛琴海白藍房、向日葵鄉村房、台南老屋、太魯閣峽谷、加拿大班夫、不丹虎穴寺、義大利多洛米蒂、尼泊爾喜馬拉雅、美國大提頓、奧地利哈爾施塔特、中國黃山、冰島火山、日本上高地、秘魯馬丘比丘、瑞士馬特洪峰、法國白朗峰、紐西蘭南阿爾卑斯、挪威峽灣、希臘奧林帕斯、智利百內、西班牙庇里牛斯、越南沙壩、韓國雪嶽山、中國張家界、俄羅斯阿爾泰、巴西亞馬遜、馬來西亞婆羅洲、哥倫比亞喬科、澳洲丹翠、厄瓜多雲霧林、喬治亞高加索、伊朗赫卡尼亞、愛爾蘭威克洛、緬甸克欽、泰國考索、馬達加斯加、哥斯大黎加雲霧林、巴布亞高地、土耳其龐蒂克、蘇格蘭高地、菲律賓馬德雷、斯里蘭卡辛哈拉加、印尼蘇門答臘、印度西高止、嘉義檜意森活村、台東池上、南投清境、桃園大溪、台中高美濕地、綠島、新竹南寮、基隆正濱漁港、金門、蘭嶼、彰化鹿港、馬祖芹壁、高雄美濃、苗栗三義龍騰斷橋、屏東東港、新北淡水、新北烏來、小琉球、宜蘭龜山島、雲林北港）。商店右邊的「塔羅」每天可占卜一次今日運勢：完整78張牌（22張大阿爾克那＋權杖/聖杯/寶劍/錢幣各14張）洗牌抽過去/現在/未來三張牌陣，含正位/逆位，喜多會逐張講解並給出整體、工作/學業、感情、人際、健康與幸運小物的綜合解讀，結果保存、附歷史紀錄（僅供娛樂參考）。所有冷卻倒數都以剩餘分鐘顯示。轉蛋下方兩排小遊戲第一排有「老虎機」、「賽馬場」、「刮刮樂」、「消消樂」，第二排有「黑傑克」、「撿紅點」、「日麻館」、「練團室」（都跟房間金幣連動）：老虎機3轉輪5條賠付線、圖案是四人＋吉他貝斯鼓棒麥克風星星、777與淡紫音符空白格（不賠付），吉他3把進免費旋轉（獎金×2），總勝率約14.8%、還原率約94.5%（2026-12-13 總勝率先加倍到約7.4%再加倍到約14.8%，獎金賠率不變，新增命中主要來自鼓棒/星星小役兩連，還原率不破100%無法刷錢）；刮刮樂每張10金幣，五種票面（結束樂團/演唱會之夜/海線夕陽/奇幻冒險/溫泉旅行）各有不同玩法，買好還沒刮的票會保存、離開再回來繼續刮，中大獎有四人點陣小人跳舞。兩台機器都與房間金幣連動，中獎加喜多的心情與精神；老虎機未中獎、刮刮樂沒中時，一次心情隨機扣1～10（結果會顯示數字），金幣輸光也沒關係、不會負債。語音開關右邊的「禮物箱」可以輸入指定序號，領取該序號設定的特定貨幣或道具獎勵（金幣、鑽石、道具、換裝等依序號而定）；比對不分大小寫、空格與連字號可有可無，每組序號只能領一次（另有註明可重複者除外），領過的紀錄會留在禮物箱裡。第二排的「日麻館」是四個團員打的日本麻將東風戰（四人中選一位操作、其他三人是 AI，依日本麻將一般規則：吃碰槓、立直、振聽、寶牌、役種與符點計算、流局聽牌罰符、連莊本場供託都有；入場100金幣，打完依所選角色名次結算第一名+250金幣、第二名+150金幣、第三名+50金幣、最後一名+1金幣，只發一次，中途離開未打完入場費不退、不發獎勵）；第二排最右邊的「練團室」是音樂節奏遊戲（普通／困難雙難度，標題列右側切換並記住選擇）：四軌落下音符，單點／連點／雙押（沒有長按也沒有滑鍵，開場無倒數、音樂開始前 2 秒無打點，之後隨節奏出音符），判定只有 PERFECT／GOOD／MISS，不計分只看 COMBO、只有 MISS 斷連，全接顯示 FULL COMBO（歌曲清單綠色 FC 徽章）、全 PERFECT 顯示 ALL PERFECT（紅色 AP 徽章），FC／AP 徽章與最佳 COMBO 兩難度分開記錄；目前共 62 首（歌曲清單結束樂團固定最上面、其餘同演唱者放一起），困難每分鐘約 250 打點、普通每分鐘約 100 打點（依歌曲長度、-10%～+20% 內，慢歌困難也約 250），以後新增的歌曲也一次做雙難度，譜面照拍子走、變速段照各段拍子（四分＋八分＋十六分音符、無三十二分，可長連打／雙押／反拍：困難多段長連打、普通有六連小串），打擊音效是清脆的鈴鼓聲，全部歌曲音量已統一。各首困難音符數：青春情結 854 音符、小小海洋 933 音符、吉他,孤獨與藍色星球 954 音符、有什麼不好 946 音符、那個樂團 892 音符、孤身一人的東京 967 音符、若能化為星座 1075 音符、破音!! 850 音符、秘密基地 967 音符、紛亂嘈雜 1104 音符、追憶 1150 音符、唱不出情歌 788 音符、絕不會忘記 929 音符、翻轉岩石,晨光灑落你身 1133 音符、INMU KING 1029 音符、在混亂中迷失 942 音符、蹦蹦跳跳 858 音符、正要清醒 912 音符、讓我聽見 946 音符、昏厥 696 音符、麻木感 775 音符、新界 1117 音符、RATATATA 896 音符、PA PA YA!! 975 音符、狐狸假面 1025 音符、抗爭之路 2108 音符、甩頭狂熱者 1050 音符、失真 771 音符、光與黑暗 996 音符（前七首 BABYMETAL）、如今的我們 1138 音符、甜心黑豹+龍族 1183 音符、精彩衝刺 1225 音符、我們的LIVE 1346 音符、孤獨的天堂 1146 音符、雪色光暈 758 音符（後六首 μ's+Awoki）、怪物 867 音符、祝福 825 音符、群青 1092 音符、三原色 942 音符、勇者 850 音符、或許 1096 音符、亡靈 775 音符、偶像 942 音符、幽靈東京 871 音符、飛天 767 音符（後十首 YOASOBI）、腦漿炸裂女孩 833 音符、太陽系迪斯可 875 音符、砂之惑星 1071 音符、千本櫻 1046 音符、外星人外星人 775 音符、洛基 962 音符（後六首 初音+Re:ply）、夏露露 975 音符、幽靈守則 896 音符、破壞現狀 379 音符、新寶島 1267 音符、unravel 971 音符、前前前世 1179 音符（後六首 Re:ply+翻唱）、幽靈戰船 1146 音符、III 808 音符、寶鐘海賊團 458 音符、美少女無罪 912 音符、Unison 1025 音符（後五首 寶鐘瑪琳）；歌曲清單只顯示歌名＋演唱者，每首歌普通和困難首次過關各獎勵 100 金幣＋100 鑽石、各自只發一次。第二排「黑傑克」是21點：押10/20/50/100金幣、每局新洗一副牌，莊家17點停牌（含軟17），開局黑傑克賠1.5倍，前兩張牌可以雙倍下注（再押同額只補一張），贏回押注兩倍、平手退押注，進行中的一局離開再回來繼續；模擬基本策略還原率約99.5%、亂打約94%，長期投報為負、無穩賺。「撿紅點」是台灣規則，對手每場隨機是結束樂團四人之一（喜多郁代／後藤一里／伊地知虹夏／山田涼）：不押注，雙方各12張手牌、桌面4張、牌堆24張，玩家先出，手牌跟桌面湊成10（A=1…9）或10/J/Q/K配同樣的牌就撿走，湊不到放到桌面，出完翻牌堆一張能配自動撿紅點最高的，然後換對手出牌；紅點計分紅A 20分、紅K/Q/J/10各10分、紅9~2依點數、黑牌0分。紅點比對手多算贏、金幣+50，輸或平手金幣不加不減；每打完一場不管輸贏都加對手好感度5點、贏了加15點，進行中的一局同樣保存續打。黑傑克贏了加喜多心情與精神，輸了心情一次隨機扣1~10；撿紅點贏了加心情與精神，輸或平手心情+1不扣。賽馬場可以自己養馬：先從三隻小馬選一隻領養——弱（成長型）100金幣、起始數值低但成長空間大，中（均衡型）200金幣，強（即戰力）300金幣、起始數值高但成長空間小，每隻名字、毛色、耐力/速度/場地起始值與潛力都不同（潛力總和有S/A/B/C/D資質評級），還有後追（越強的馬越容易觸發，數值有顯示、不帶%符號）；領養後十回合養成，每回合2點分配到耐力/速度/場地/後追（不能超過潛力上限，弱馬後追成長空間最大），分配完會發生隨機事件（好壞各半、共97則：50%好事件如吃到好飼料耐力+2~5、換新蹄鐵速度+、適應泥地場地+、後半程衝刺特訓後追+，50%壞事件如扭傷速度-2~4、吃壞肚子耐力-、怕水坑場地-、後半程提不起勁後追-，事件文字與增減數值對得起來，後追增減不帶%）。養完出賽8匹馬一場（自己1+NPC7），入場15金幣，名次獎金第1名67/第2名27/第3名15/第4名7/第5名4金幣（獎金總和120=入場費×8、獎金池自給自足，不穩賺）；對手與自己的馬接近同級（公平版、勝率接近公平1/8約12.5%，養成專精仍有優勢），勝負由耐力/速度/場地三項加權評估（1200m短距離速度權重高、2400m長距離耐力權重高，馬場稍重/重時場地適應權重上升）乘距離/場地合拍加減、加當日狀態決定，不是純擲骰。每匹馬都有後追（NPC也有）：路程過半時依機率觸發後半程速度翻倍，機率越高越容易觸發，真的進勝負與動畫（過半明顯加速、標示後追！），後追數值在領養/我的馬/訓練/下注名單都看得到、不帶%符號。每匹馬擅長的距離（短/中/長距離）與場地（草地/泥地）領養時隨機、弱中強幅度有別（強馬合拍距離+9%/場地+6%），不合時扣減10~20%（距離差一級10~12%、差兩級16~20%、場地不合10~15%，總扣減封頂20%），NPC馬也一樣；每打完一場就換場地，下一場距離與場地提前顯示（領養當下就公布第一場），配點下注可先看合不合拍。馬圖示是側面全身Q版粗黑邊去背透明圖（乾淨線條、柔和賽璐珞上色），毛色共24種、馬名共300個，同場8隻顏色與名字都不重複，領養/資訊/比賽同一畫風，比賽中只移動位置、不跑動畫幀。比賽動畫由左至右直線跑、速度再加倍（冠軍約6~7秒衝線，可跳過），馬場有看台、跑道線與起終點線，草地/泥地依場地類型呈現不同質感。也可以賭馬（不一定只能賭自己的馬）：自己的馬出賽場與純賭馬場都可以下注獨贏（猜第1名）或複勝（猜前3名），下注10/25/50/100金幣，賠率依每匹馬數值、後追與本場距離、馬場狀態計算（後追觸發期望值有計入），對合拍加成與後追的反映比實際影響保守一點，看準合拍下注長期可到+15%左右（最佳策略不超過約+15%）、亂買長期約虧5%上下（整體投報率約-5%~+15%）；賠率有算進天氣不確定性、不含本場實際天氣增減。每場天氣（晴天/多雲/陰天/小雨/大雨/強風）與每匹馬的天氣影響（隨機-10%~+10%，真的進勝負）下注、進場前都不顯示，開跑後才揭曉。自己的馬跑滿十場固定強制榮譽退休，生涯紀錄（勝場、入賞、獎金、每場名次）留在退休紀錄（只保留最新10筆、按鈕不顯示數量），之後可以再領養新馬；也可以提前退休。消消樂是三消玩法：8×8棋盤交換相鄰圖案（音符/吉他/星星/愛心/鑽石/葉子）湊三個以上消除連鎖，補珠會偏向鄰近同色、更容易湊出高連鎖，一場50步，打完一場+50金幣（獎勵每30分鐘領一次，冷卻中打完只計分不發幣，棋盤隨時可以玩；最佳分數會保存）。主線劇情右邊的「異界夢境」點開有「武鬥大會」：契約頁一次隨機10位候選人（共300人女200/男100新畫風半身卡圖、名字配合圖面左下名字、系別依圖面武器（物理武器物理系/法杖魔法系）、第二行只顯示系別與男/女無個性標籤、資質F到SSS每次刷新隨機搭配），依資質付鑽石契約（F10/E20/D40/C60/B80/A100/S120/SS140/SSS160，刷新候選5鑽石），契約後10回合培養、每回合10點自己分配血量/攻擊/防禦/命中/閃避/爆擊（每點血+30/攻+2/防+1.5/命中+1/閃避+1/爆擊+0.8），每回合觸發一則劍與魔法事件（共400則不重複、物理魔法敘述分開）增減單一數值；培養完在武鬥大會分頁從入圍賽打單淘汰（入圍賽/512/256/128/64/32/16/8/4強/決賽共10輪、對手資質/裝備技能/培養點數隨輪次階梯漸強（前期對手較弱、技能入圍賽0~1招階梯上移至決賽4招，裝備技能只抽該輪上限55%以上的好貨、AI會優先用傷害技能與斬殺收頭、補血不亂放），後段尤其16強以後明顯更強），每場戰鬥隨機抽一張場地圖當背景（共30張、同場不換）、雙方人物小卡片站在擂台左右對峙，手動操作攻擊/技能/防禦（也可開自動戰鬥自動出招、開關會記住，戰鬥畫面可切換1/2/3/4倍速（動畫與回合間隔加速、公式冷卻不變、選擇會記住），防禦本回合受傷減半＋回復1.5%生命，戰鬥第50回合場地發動狂暴領域、雙方攻擊與爆擊傷害翻倍，第80回合發動極限領域再翻倍一次（累計攻擊與爆傷4倍，防禦血量命中閃避爆擊率不動），第99回合仍未分勝負依剩餘血量比例強制判定，不會互相打不死，自動戰鬥任何回合都可開關，傷害=攻擊×100/(100+對方防禦)、命中/閃避以10為基準（資質F起始8、C起始10、SSS起始15，不出現負數）、命中率85+(命中-10)-(閃避-10)夾30~98%、爆擊3倍，命中時被打方小震動小特效、爆擊大震動大特效並震動手機、跟隨語音大開關；技能依稀有度普通到神話有不同程度華麗特效，物理系斬擊衝擊、魔法系法陣光束星屑、依技能類型配色並顯示技能名大字，傳奇以上震屏，連擊只有第一擊全套特效），每贏一場獎勵只有鑽石（入圍賽贏無獎勵、512強1鑽、256強5鑽、128強10鑽、64強20鑽、32強40鑽、16強70鑽、8強150鑽、4強250鑽、奪冠500鑽），輸任一場（含入圍賽）落敗引退、奪冠榮譽引退（紀錄留最新10筆，之後可再契約）；裝備屋物理/魔法各200件（武器/衣裝各100、只能裝同系、同一角色武器與衣裝各只能買一次、購買前會跳確認、裝備後鎖定無法更換、鑽石購買），技能屋各250招（只能學同系、最多4招、可遺忘換學、每招有回合冷卻、鑽石購買，越貴越強、傳奇與神話明顯強於低階；新類型含攻擊後護盾、中毒每回合依最大生命%扣血無視護盾最多疊3層、攻擊後加爆擊/閃避/命中、無敵1回合、閃避後小護盾有觸發上限、無視一半閃避、高連段高傷但自身虛弱、降對方攻/防/閃避、不死1回合留1血、極低機率即死（血量越滿越難、長冷卻）、被動重生每場一次）；裝備與技能依弱到強分普通/高級/稀有/史詩/傳奇/神話（標籤區分、名稱原色），兩間店貨架一次只上架20件（裝備武器衣裝各10件、越稀有越少出現），花5鑽石可刷新換一批；異界夢境開啟期間自動隨機事件不會跳出打斷；武鬥大會裡有專屬的刺激快節奏戰鬥背景音樂（進武鬥大會就播、離開就停、與賽馬場和休閒音樂不疊播、跟隨語音大開關，倍速不影響音樂速度）。賽馬場、消消樂、黑傑克與撿紅點開啟期間自動隨機事件不會跳出打斷；賽馬場有專屬輕快背景音樂，消消樂、黑傑克、撿紅點與老虎機/刮刮樂/日麻館共用同一首休閒音樂，兩首不疊播、都跟隨語音大開關。小遊戲下方一行的「主線劇情」像輕小說一樣看劇情（封面＋章節插圖＋文字，可調字體大小）：第一部《孤獨搖滾 第一季》共十二章——第一章「翻轉孤獨」、第二章「明天見」、第三章「火速增員」、第四章「跳躍女孩們」、第五章「無法飛翔的魚」、第六章「八景」、第七章「前往你家」、第八章「孤獨搖滾」、第九章「江之島電扶梯」、第十章「黑夜之後」、第十一章「十二進位法的黃昏」、第十二章「晨光落在你身上（完結）」（第十二章兩張插圖，一張在閱讀頁上方、修好的定稿圖在內文最下面）。主線劇情下方一行的「留言板」可以留言反應感想或遊戲問題，留言會自動帶上你的取名（沒取名顯示「主人」），最新留言在最上面，作者回覆會掛在該則留言下方。
                  </p>
                  {data.log.length > 0 && (
                    <ul className="space-y-1">
                      {data.log.slice(0, 6).map((entry, i) => (
                        <li
                          key={`${entry.created_at}-${i}`}
                          className="flex justify-between gap-2 font-medium"
                        >
                          <span>{entry.line}</span>
                          <span className="shrink-0 tabular-nums text-[var(--dim)]">
                            {new Date(entry.created_at).toLocaleString("zh-TW", {
                              month: "numeric",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                              timeZone: "Asia/Taipei",
                            })}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </>
          )}
        </section>

        {/* Room scene */}
        <section
          aria-label="喜多郁代的房間場景"
          className="relative mt-3 aspect-[4/5] overflow-hidden rounded-[28px] shadow-[0_14px_36px_rgba(180,90,60,0.2)] sm:aspect-[16/11]"
          onClick={(e) => {
            // First tap on the scene itself (not a button) plays the
            // greeting — or the sign-in line when today just signed
            // in — since entry alone cannot autoplay audio.
            if (greetedRef.current || !voiceOn || !data) return;
            if ((e.target as HTMLElement).closest("button")) return;
            if (pendingSigninVoiceRef.current) {
              pendingSigninVoiceRef.current = false;
              speak("signin");
            } else {
              speak(data.voiceKey);
            }
          }}
        >
          <img
            src={(DECO_IMAGES[data?.roomDeco ?? "default"] ?? DEFAULT_DECO_IMAGE).src}
            alt={(DECO_IMAGES[data?.roomDeco ?? "default"] ?? DEFAULT_DECO_IMAGE).alt}
            className="absolute inset-0 h-full w-full object-cover object-[50%_54%] sm:object-[50%_84%]"
          />
          {/* Speech bubble + friend chips (2026-12-13): the bubble
              spans the full width at the top (long lines wrap into
              fewer rows, capped height scrolls) and the friend
              chips sit in a row directly beneath it inside the same
              flow container, so a long dialogue can never cover
              the 小孤獨/虹夏/涼 buttons again. */}
          <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-col items-start gap-2">
          {data && (
            <div
              key={data.dialogue}
              className="bubble-in pointer-events-auto max-h-56 w-full overflow-y-auto rounded-3xl bg-white/92 px-4 py-3 shadow-lg backdrop-blur-sm sm:max-h-44"
              role="status"
            >
              <p className="text-xs font-black tracking-wide text-[#c2436b]">
                {data.speaker} 說：
              </p>
              <p className="mt-0.5 whitespace-pre-line text-[15px] font-bold leading-snug text-[#5b3a2e]">
                {data.dialogue}
              </p>
            </div>
          )}

          {/* Friend chips: row under the bubble, always reachable */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            {FRIENDS.map((friend) => {
              const isVisitor = data?.visitor === friend.name;
              return (
                <button
                  key={friend.name}
                  type="button"
                  disabled={busy || !data || visitCooling > 0}
                  aria-label={`邀請${friend.name}來串門子`}
                  onClick={() =>
                    interact.mutate({ kind: "visit", friend: friend.name })
                  }
                  className="flex items-center gap-1.5 rounded-full bg-white/92 py-1.5 pl-1.5 pr-3 text-sm font-black text-[#5b3a2e] shadow-md backdrop-blur-sm transition-transform active:scale-95 disabled:opacity-50"
                >
                  <span
                    className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-black text-white"
                    style={{ background: friend.color }}
                    aria-hidden
                  >
                    {friend.short.slice(0, 1)}
                  </span>
                  {friend.short}
                  {isVisitor && (
                    <span className="rounded-full bg-[#f06a8a] px-1.5 py-0.5 text-[10px] font-black text-white">
                      今日
                    </span>
                  )}
                </button>
              );
            })}
            {/* 團員休息中 cooldown pill hidden 2026-12-13 at the
                user's request: the chips' disabled dimming already
                shows they are resting, and they turn white/clickable
                when ready. */}
            {data?.event && !eventOpen && !cardResult && (
              <button
                type="button"
                onClick={() => setEventOpen(true)}
                className="flex animate-pulse items-center gap-1.5 rounded-full bg-[#e5484d] px-3 py-2 text-xs font-black leading-none tracking-[0.04em] text-white shadow-md"
              >
                <Sparkles size={13} aria-hidden />
                事件進行中
              </button>
            )}
          </div>
          </div>

          {/* Kita — animated figure: the worn outfit loops its own
              motion (key remounts on change so the new loop and the
              entrance pop start immediately); interaction animations
              briefly take over, then the outfit motion resumes. */}
          {/* Sized by height (68%/76% of the scene = the school
              uniform's former width-based size) so every outfit's
              character matches the uniform's height. The box sits on
              the scene's bottom edge and the room photo is cropped
              low enough to show the rug, so every outfit's feet land
              on the floor with the contact shadow directly under
              them (2026-12-13). */}
          <div className="absolute bottom-[0.6%] right-[3%] z-10 h-[68%] w-[44%] sm:right-[9%] sm:h-[76%] sm:w-[27%]">
            <div className="relative h-full">
              <OutfitFigure
                key={data?.outfit ?? "school"}
                outfitId={data?.outfit ?? "school"}
                src={OUTFIT_IMAGES[data?.outfit ?? "school"] ?? kitaImg}
                alt={`Q版喜多郁代穿著${data?.outfits.find((o) => o.id === data.outfit)?.name ?? "學校制服"}`}
                variant="room"
                overrideClass={
                  anim === "jump"
                    ? "kita-jump"
                    : anim === "sway"
                      ? "kita-sway"
                      : anim === "sleep"
                        ? "kita-sleep"
                        : null
                }
                imgClassName="h-full w-auto drop-shadow-[0_3px_6px_rgba(90,40,30,0.3)]"
              />
              {anim === "sleep" && (
                <span
                  className="float-up absolute -right-4 top-[4%] text-xl font-black text-[#7c6bb0]"
                  aria-hidden
                >
                  Zzz
                </span>
              )}
              {floatKind === "guitar" && (
                <>
                  <Music2
                    size={22}
                    className="float-up absolute -left-5 top-[10%] text-[#2e7d8c]"
                    aria-hidden
                  />
                  <Music2
                    size={18}
                    className="float-up absolute -right-5 top-[22%] text-[#e5484d]"
                    style={{ animationDelay: "0.35s" }}
                    aria-hidden
                  />
                </>
              )}
              {(floatKind === "visit" || floatKind === "event") && (
                <Heart
                  size={22}
                  className="float-up absolute -right-4 top-[12%] fill-[#ec4899] text-[#ec4899]"
                  aria-hidden
                />
              )}
              {floatKind === "walk" && (
                <Footprints
                  size={22}
                  className="float-up absolute -right-4 top-[12%] text-[#e8833a]"
                  aria-hidden
                />
              )}
            </div>
          </div>

          {/* Visiting friend badge */}
          {presentFriend && (
            <div className="bubble-in absolute bottom-[5%] left-3 z-20 flex items-center gap-2 rounded-full bg-white/92 py-1.5 pl-1.5 pr-3 shadow-md backdrop-blur-sm">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-black text-white"
                style={{
                  background:
                    FRIENDS.find((f) => f.name === presentFriend)?.color ??
                    "#e58bb1",
                }}
                aria-hidden
              >
                {presentFriend.slice(0, 1)}
              </span>
              <span className="text-sm font-black text-[#5b3a2e]">
                {presentFriend}
                <span className="ml-1 text-xs font-bold text-[#a07a68]">
                  {FRIENDS.find((f) => f.name === presentFriend)?.role}
                </span>
              </span>
            </div>
          )}

          {/* Stat deltas */}
          {deltas.length > 0 && (
            <div className="absolute bottom-[70%] right-[6%] z-20 flex max-w-[92%] flex-wrap justify-end gap-1.5 sm:bottom-[80%]" aria-hidden>
              {deltas.map((d) => (
                <span
                  key={d.label}
                  className={`float-up rounded-full px-2.5 py-1 text-xs font-black text-white shadow ${
                    d.value > 0 ? "bg-[#22a06b]" : "bg-[#b0766a]"
                  }`}
                >
                  {d.label} {d.value > 0 ? `+${d.value}` : d.value}
                </span>
              ))}
            </div>
          )}
        </section>

        {notice && (
          <p role="alert" className="mt-2 px-2 text-center text-sm font-bold leading-relaxed text-[#c2436b]">
            {notice}
          </p>
        )}

        {/* Interaction buttons with cooldown countdowns */}
        <section aria-label="房間按鍵" className="mt-3">
          <div className="grid grid-cols-5 gap-2">
            {ACTIONS.map((action) => {
              const cooling = action.cooldown
                ? cooldownRemaining(action.cooldown)
                : 0;
              return (
                <button
                  key={action.kind}
                  type="button"
                  disabled={busy || !data || cooling > 0}
                  aria-label={
                    cooling > 0
                      ? `${action.label}冷卻中，剩 ${formatCountdown(cooling)}`
                      : action.label
                  }
                  onClick={() => action.kind === "feed" ? setCookOpen(true) : interact.mutate({ kind: action.kind })}
                  className="flex min-h-[72px] flex-col items-center justify-center gap-0.5 rounded-3xl px-1 py-2 text-white shadow-md transition-transform active:scale-95 disabled:opacity-55"
                  style={{ background: action.bg }}
                >
                  {action.icon}
                  <span className="text-[13px] font-black leading-none">
                    {action.label}
                  </span>
                  <span className="text-[10px] font-bold tabular-nums leading-none opacity-90">
                    {cooling > 0
                      ? `冷卻 ${formatCountdown(cooling)}`
                      : action.hint}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-2 grid grid-cols-5 gap-1.5 sm:gap-2">
            <button
              type="button"
              disabled={busy || !data}
              aria-label={data?.event ? "查看進行中的隨機事件" : `轉蛋，花費${data?.gachaCost ?? 10}金幣抽隨機事件`}
              onClick={() => {
                if (data?.event) {
                  setEventOpen(true);
                } else {
                  triggerEvent.mutate();
                }
              }}
              className={`${FEATURE_BTN} bg-gradient-to-b from-[#c2436b] to-[#7a1f3d]`}
            >
              <span className={FEATURE_BTN_TITLE}>
                <Sparkles size={16} aria-hidden />
                {data?.event ? "事件中" : "轉蛋"}
              </span>
              <span className={FEATURE_BTN_SUB}>
                {triggerEvent.isPending
                  ? "轉蛋中…"
                  : data?.event
                    ? "點我查看"
                    : `${data?.gachaCost ?? 10}金幣`}
              </span>
            </button>
            <button
              type="button"
              disabled={busy || !data}
              aria-label={
                data?.cards.pityReady
                  ? `抽卡，保底碎片已集滿，下次必出 UR 或 LR，花費 ${data.cards.drawCost} 顆鑽石，目前 ${data.diamonds} 顆`
                  : `抽卡，花費 ${data?.cards.drawCost ?? 10} 顆鑽石抽收藏卡片，目前 ${data?.diamonds ?? 0} 顆，收藏 ${data?.cards.collectedCount ?? 0}/${data?.cards.total ?? 440}`
              }
              onPointerDown={preloadCards}
              onClick={() => { stopAllBgm(); primeCardAudio(); setDrawResults([]); setDrawOpen(true); }}
              className={`${FEATURE_BTN} bg-gradient-to-b from-[#c2436b] to-[#7a1f3d]`}
            >
              <span className={FEATURE_BTN_TITLE}>
                <Gem size={16} aria-hidden /> 抽卡
              </span>
              <span className={FEATURE_BTN_SUB}>
                {data?.cards.pityReady
                  ? "必出UR/LR!"
                  : `${data?.cards.drawCost ?? 10}鑽石`}
              </span>
            </button>
            {(() => {
              // Charges accrue +1 every 20 min (uncapped, offline
              // counts; no cooldown is shown). Tick locally past
              // nextAt so the count stays live between refetches.
              const bc = data?.battleCharges;
              const intervalMs = (bc?.intervalMinutes ?? 20) * 60_000;
              let available = bc?.available ?? 0;
              let nextMs = bc ? new Date(bc.nextAt).getTime() : nowMs + intervalMs;
              if (bc && nowMs >= nextMs) {
                const gained = 1 + Math.floor((nowMs - nextMs) / intervalMs);
                available += gained;
                nextMs += gained * intervalMs;
              }
              return (
                <button
                  type="button"
                  disabled={busy || !data || available <= 0}
                  aria-label={
                    available > 0
                      ? `樂團對戰，與我方等級-30%至+150%內的樂團比拼演唱會，一次消耗全部 ${available} 次，結算成果 ×${available}。${bc?.matchNote ?? ""}`
                      : "樂團對戰次數用完了，累積到次數再來挑戰"
                  }
                  onPointerDown={preloadBattle}
                  onClick={() => { stopAllBgm(); primeBattleAudio(); battle.mutate(); }}
                  className={`${FEATURE_BTN} bg-gradient-to-b from-[#c2436b] to-[#7a1f3d]`}
                >
                  <span className={FEATURE_BTN_TITLE}>
                    <Swords size={16} aria-hidden /> 對戰
                  </span>
                  <span aria-hidden className={FEATURE_BTN_SUB}>
                    ×{available}
                  </span>
                </button>
              );
            })()}
            <button
              type="button"
              disabled={busy || !data}
              aria-label="商店，用金幣買一次性道具立刻使用"
              onClick={() => setShopOpen(true)}
              className={`${FEATURE_BTN} bg-gradient-to-b from-[#c2436b] to-[#7a1f3d]`}
            >
              <span className={FEATURE_BTN_TITLE}>
                <ShoppingBag size={16} aria-hidden /> 商店
              </span>
              <span className={FEATURE_BTN_SUB}>
                {data
                  ? (() => {
                      const remainMs = Math.max(0, new Date(data.shop.nextRefreshAt).getTime() - nowMs);
                      return remainMs <= 0 ? "更新中…" : `${formatCountdown(remainMs)}後更新`;
                    })()
                  : "300分更新"}
              </span>
            </button>
            <button
              type="button"
              disabled={busy || !data}
              aria-label={data?.tarot.today ? "塔羅占卜，查看今日運勢結果" : "塔羅占卜，每天一次占卜今日運勢"}
              onPointerDown={preloadTarot}
              onClick={() => setTarotOpen(true)}
              className={`${FEATURE_BTN} bg-gradient-to-b from-[#c2436b] to-[#7a1f3d]`}
            >
              <span className={FEATURE_BTN_TITLE}>
                <MoonStar size={16} aria-hidden /> 塔羅
              </span>
              <span className={FEATURE_BTN_SUB}>
                {data?.tarot.today ? "今日已占卜" : "每日占卜"}
              </span>
            </button>
          </div>
          {/* 小遊戲兩排四等分 (2027-01-02 玩家指示): 第一排
              老虎機/賽馬場/刮刮樂/消消樂，第二排 黑傑克/
              撿紅點/日麻館/練團室，只主標題無副標（免費
              旋轉/待刮/進行中是即時狀態、不是副標），同一
              FEATURE_BTN 質感與紫漸層。 */}
          <div className="mt-2 grid grid-cols-4 gap-1.5 sm:gap-2">
            <button
              type="button"
              disabled={busy || !data}
              aria-label={data && data.casino.slot.freeSpins > 0
                ? `老虎機，免費旋轉剩 ${data.casino.slot.freeSpins} 次`
                : "老虎機，用房間金幣下注，777 與免費旋轉"}
              onPointerDown={preloadCasino}
              onClick={() => { startSharedBgm(); setSlotOpen(true); }}
              className={`${FEATURE_BTN} relative bg-gradient-to-b from-[#7c3aed] to-[#4c1d95]`}
            >
              <span className={FEATURE_BTN_TITLE}>
                <Cherry size={16} aria-hidden />
                老虎機
              </span>
              {data && data.casino.slot.freeSpins > 0 && (
                <span className={FEATURE_BTN_BADGE}>
                  {`免費旋轉 ×${data.casino.slot.freeSpins}`}
                </span>
              )}
            </button>
            <button
              type="button"
              disabled={busy || !data}
              aria-label={(() => {
                const h = data?.horse.horse;
                if (!h) return "賽馬場，領養小馬養成出賽，也可以賭馬";
                if (h.trainRound < (data?.horse.trainRounds ?? 10))
                  return `賽馬場，「${h.name}」養成中第${h.trainRound}/${data?.horse.trainRounds}回合`;
                return `賽馬場，「${h.name}」可以出賽，已跑${h.races}/${data?.horse.maxRaces}場`;
              })()}
              onPointerDown={() => { preloadHorse(); preloadHorseBgm(); }}
              onClick={openHorse}
              className={`${FEATURE_BTN} bg-gradient-to-b from-[#7c3aed] to-[#4c1d95]`}
            >
              <span className={FEATURE_BTN_TITLE}>
                <svg aria-hidden viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19.6 10.2c.5.7.4 1.7-.2 2.4l-1.6 1.7c-.5.6-1.3.9-2 .7l-1.4-.3c-.9 2.1-1.5 4.3-1.7 6.6 0 .4-.4.7-.8.7H9.6c-.5 0-.8-.4-.7-.9.3-2 .3-4.1 0-6.1-.1-.6-.4-1.1-.8-1.6C6.6 11.9 5.6 9.8 5.7 7.6c0-.4.2-.8.6-.9l.7-.3c.1-1.2.6-2.3 1.4-3.2l-.2-1.3c-.1-.5.5-.9 1-.6l1.7 1c.8-.4 1.7-.5 2.6-.3l1-1.1c.4-.4 1.1-.1 1 .5l-.2 1.6c1.4.8 2.5 2 3.2 3.5l1.1 3Z" />
                  <circle cx="14.6" cy="7.4" r="0.4" fill="currentColor" stroke="none" />
                  <path d="M10.8 3.4c-.9 1.6-1.4 3.4-1.5 5.3" />
                </svg>
                賽馬場
              </span>
            </button>
            <button
              type="button"
              disabled={busy || !data}
              aria-label={data && data.casino.scratch.pending
                ? "刮刮樂，有一張買好還沒刮，點我繼續刮"
                : `刮刮樂，每張 ${data?.casino.scratch.price ?? 10} 金幣，頭獎 ${(data?.casino.scratch.jackpot ?? 2000).toLocaleString()} 金幣`}
              onPointerDown={preloadCasino}
              onClick={() => { startSharedBgm(); setScratchOpen(true); }}
              className={`${FEATURE_BTN} relative bg-gradient-to-b from-[#7c3aed] to-[#4c1d95]`}
            >
              <span className={FEATURE_BTN_TITLE}>
                <Ticket size={16} aria-hidden />
                刮刮樂
              </span>
              {data && data.casino.scratch.pending && (
                <span className={FEATURE_BTN_BADGE}>有一張待刮！</span>
              )}
            </button>
            <button
              type="button"
              disabled={busy || !data}
              aria-label={data && (!data.match3.rewardReadyAt || new Date(data.match3.rewardReadyAt).getTime() <= nowMs)
                ? `消消樂，三消連鎖，打完一場加${data.match3.reward}金幣`
                : "消消樂，三消連鎖，金幣獎勵冷卻中"}
              onPointerDown={preloadMatch3}
              onClick={() => { startSharedBgm(); setMatch3Open(true); }}
              className={`${FEATURE_BTN} bg-gradient-to-b from-[#7c3aed] to-[#4c1d95]`}
            >
              <span className={FEATURE_BTN_TITLE}>
                <Shapes size={16} aria-hidden />
                消消樂
              </span>
            </button>
          </div>
          <div className="mt-2 grid grid-cols-4 gap-1.5 sm:gap-2">
            <button
              type="button"
              disabled={busy || !data}
              aria-label={data?.poker.blackjack.active
                ? "黑傑克，上一局還沒打完，點我繼續"
                : "黑傑克，21點押金幣，莊家17停、黑傑克賠1.5倍"}
              onPointerDown={preloadPoker}
              onClick={() => { startSharedBgm(); setBlackjackOpen(true); }}
              className={`${FEATURE_BTN} relative bg-gradient-to-b from-[#7c3aed] to-[#4c1d95]`}
            >
              <span className={FEATURE_BTN_TITLE}>
                <Spade size={16} aria-hidden />
                黑傑克
              </span>
              {data?.poker.blackjack.active && (
                <span className={FEATURE_BTN_BADGE}>進行中！</span>
              )}
            </button>
            <button
              type="button"
              disabled={busy || !data}
              aria-label={data?.poker.redpoint.active
                ? "撿紅點，上一局還沒打完，點我繼續"
                : "撿紅點，跟結束樂團四人隨機一位對打，贏了金幣加50並加對手好感度"}
              onPointerDown={preloadPoker}
              onClick={() => { startSharedBgm(); setRedpointOpen(true); }}
              className={`${FEATURE_BTN} relative bg-gradient-to-b from-[#7c3aed] to-[#4c1d95]`}
            >
              <span className={FEATURE_BTN_TITLE}>
                <Heart size={16} aria-hidden />
                撿紅點
              </span>
              {data?.poker.redpoint.active && (
                <span className={FEATURE_BTN_BADGE}>進行中！</span>
              )}
            </button>
            <button
              type="button"
              disabled={busy || !data}
              aria-label={"日麻館，四個團員打日本麻將東風戰"}
              onPointerDown={preloadMahjong}
              onClick={() => { startSharedBgm(); setMahjongOpen(true); }}
              className={`${FEATURE_BTN} bg-gradient-to-b from-[#7c3aed] to-[#4c1d95]`}
            >
              <span className={FEATURE_BTN_TITLE}>
                <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="5" y="2.5" width="14" height="19" rx="2.5" />
                  <text x="12" y="16.5" textAnchor="middle" fontSize="11" fontWeight="700" fill="currentColor" stroke="none" fontFamily="serif">中</text>
                </svg>
                日麻館
              </span>
            </button>
            <button
              type="button"
              disabled={busy || !data}
              aria-label={(() => {
                const songs = data?.rhythm.songs ?? [];
                if (songs.length === 0) return "練團室，音樂節奏遊戲";
                const cleared = songs.filter(
                  (s) => s.normal.cleared || s.hard.cleared,
                ).length;
                return `練團室，音樂節奏遊戲：共 ${songs.length} 首，已過關 ${cleared} 首`;
              })()}
              onPointerDown={preloadRhythm}
              onClick={() => { stopAllBgm(); setRhythmOpen(true); }}
              className={`${FEATURE_BTN} bg-gradient-to-b from-[#7c3aed] to-[#4c1d95]`}
            >
              <span className={FEATURE_BTN_TITLE}>
                <Guitar size={16} aria-hidden />
                練團室
              </span>
            </button>
          </div>
          {/* 主線劇情＋異界夢境同排 (2027-01-02 玩家指示):
              異界夢境移到主線劇情右邊，原滿版行拿掉；主線
              綠、異界暗灰不變，同 FEATURE_BTN 質感、無副標。 */}
          <div className="mt-2 grid grid-cols-2 gap-1.5 sm:gap-2">
            <button
              type="button"
              disabled={busy || !data}
              aria-label={"主線劇情，像輕小說一樣看劇情：第一部《孤獨搖滾 第一季》"}
              onPointerDown={preloadStory}
              onClick={() => setStoryOpen(true)}
              className={`${FEATURE_BTN} bg-gradient-to-b from-[#1f9d7a] to-[#0f5f4a]`}
            >
              <span className={FEATURE_BTN_TITLE}>
                <BookOpen size={16} aria-hidden />
                主線劇情
              </span>
            </button>
            <button
              type="button"
              disabled={busy || !data}
              aria-label={(() => {
                const g = data?.budokai.guardian;
                if (!g) return "異界夢境，武鬥大會：契約護道者並培養之，挑戰成為異界最強者";
                if (!g.ready) return `異界夢境，武鬥大會：「${g.name}」培養中第${g.trainRound}/${data?.budokai.trainRounds}回合`;
                return `異界夢境，武鬥大會：「${g.name}」已${g.wins}勝，挑戰${data?.budokai.roundLabels[g.wins] ?? "決賽"}`;
              })()}
              onPointerDown={() => { preloadIssekai(); preloadBudokaiBgm(); }}
              onClick={() => { stopAllBgm(); setIssekaiOpen(true); }}
              className={`${FEATURE_BTN} bg-gradient-to-b from-[#55565e] to-[#2e2f34]`}
            >
              <span className={FEATURE_BTN_TITLE}>
                <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2" />
                  <circle cx="12" cy="12" r="3.2" />
                </svg>
                異界夢境
              </span>
            </button>
          </div>
          {/* 留言板 row below the 主線劇情 row (2026-12-17):
              one full-width brown button, no subtitle, same
              top-light/bottom-dark gradient texture as the
              other rows (wood texture removed, then flat solid
              replaced with gradient 2026-12-17 per {name}）.
              Players post under their chosen nickname; only the
              author replies/deletes (from his own room). */}
          <div className="mt-2">
            <button
              type="button"
              disabled={busy || !data}
              aria-label="留言板，留言反應感想或遊戲問題，作者會回覆"
              onPointerDown={preloadBoard}
              onClick={() => setBoardOpen(true)}
              className={`${FEATURE_BTN} w-full bg-gradient-to-b from-[#a06a38] to-[#5e3c1f]`}
            >
              <span className={FEATURE_BTN_TITLE}>
                <MessagesSquare size={16} aria-hidden /> 留言板
              </span>
            </button>
          </div>
        </section>

        {/* Festival banner */}
        {data?.festival && (
          <button type="button" disabled={busy}
            onClick={() => feature.mutate({ fn: () => api.festivalEvent({}), openEvent: true })}
            className="mt-3 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-3xl px-3 py-2.5 text-[15px] font-black leading-snug text-white shadow-md transition-transform active:scale-[0.98] disabled:opacity-60"
            style={{ background: data.festival.deco }}>
            <Gift size={18} aria-hidden /> {data.festival.name}限定事件進行中，點我參加（免費）
          </button>
        )}

        {/* Feature tabs */}
        {data && (
          <section aria-label="房間功能" className="mt-3 rounded-[28px] bg-[var(--surface)] p-3 shadow-[0_10px_30px_rgba(180,90,60,0.14)]">
            <div className="grid grid-cols-7 gap-1" role="tablist" aria-label="功能分頁">
              {([
                ["tasks", "任務", <CalendarCheck key="i" size={18} />],
                ["album", "圖鑑", <BookOpen key="i" size={18} />],
                ["postcard", "回憶", <Images key="i" size={18} />],
                ["achieve", "成就", <Trophy key="i" size={18} />],
                ["outfit", "換裝", <Shirt key="i" size={18} />],
                ["group", "群聊", <MessagesSquare key="i" size={18} />],
                ["cards", "卡片", <Layers key="i" size={18} />],
              ] as const).map(([id, label, icon]) => (
                <button key={id} type="button" role="tab" aria-selected={tab === id}
                  aria-label={`${label}分頁`} onPointerDown={id === "cards" ? preloadCards : undefined} onClick={() => setTab(id)}
                  className={`flex flex-col items-center gap-0.5 rounded-2xl py-2 text-xs font-black transition-transform active:scale-95 ${tab === id ? "bg-[var(--accent)] text-white" : "bg-black/[0.04] dark:bg-white/[0.07]"}`}>
                  {icon}{label}
                </button>
              ))}
            </div>

            {tab === "tasks" && (
              <div className="mt-3 space-y-2">
                <p className="flex flex-wrap items-baseline gap-x-3 text-sm font-bold">
                  <span>每日簽到：連續 {data.signinStreak} 天</span>
                  <span className="tabular-nums text-[var(--dim)]">
                    今日任務 {data.tasksDone}/{data.tasksTotal}
                  </span>
                </p>
                {data.tasks.length === 0 && (
                  <p className="rounded-2xl bg-[#fff0c9] px-3 py-2.5 text-sm font-black text-[#9a6a12] dark:bg-[#57451c] dark:text-[#ffd98a]">
                    今天的 {data.tasksTotal} 個任務全部完成啦，閃閃發亮！明天再來喔🎸
                  </p>
                )}
                {data.tasks.map((t) => (
                  <div key={t.id} className="flex items-center gap-2 rounded-2xl bg-black/[0.04] px-3 py-2 dark:bg-white/[0.07]">
                    <span className="min-w-0 flex-1 text-sm font-bold">{t.label}
                      <span className="ml-2 tabular-nums text-[var(--dim)]">{t.progress}/{t.target}</span>
                    </span>
                    <span className="flex items-center gap-1 text-sm font-black text-[#9a6a12] dark:text-[#ffd98a]">
                      <Coins size={14} aria-hidden />+{t.reward}
                    </span>
                    <button type="button" disabled={busy || t.claimed || t.progress < t.target}
                      aria-label={`領取任務獎勵：${t.label}`}
                      onClick={() => feature.mutate(() => api.claimTask({ taskId: t.id }))}
                      className="rounded-full bg-[#22a06b] px-3 py-1.5 text-xs font-black text-white disabled:opacity-40">
                      {t.claimed ? "已領取" : "領取"}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {tab === "album" && (
              <div className="mt-3">
                <p className="text-sm font-black">
                  收藏進度 {data.collection.collectedCount}/{data.collection.total}
                  （{Math.round((data.collection.collectedCount / data.collection.total) * 100)}%）
                </p>
                <div className="mt-1 h-3 overflow-hidden rounded-full bg-black/10 dark:bg-white/15">
                  <div className="h-full rounded-full bg-[#e8a33d] transition-all" style={{ width: `${(data.collection.collectedCount / data.collection.total) * 100}%` }} />
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => setAlbumCat("all")} aria-label="圖鑑全部"
                    className={`rounded-full px-3 py-1.5 text-xs font-black ${albumCat === "all" ? "bg-[var(--accent)] text-white" : "bg-black/[0.05] dark:bg-white/10"}`}>全部</button>
                  {data.collection.categories.map((c) => (
                    <button key={c.id} type="button" onClick={() => setAlbumCat(c.id)} aria-label={`圖鑑${c.label}`}
                      className={`rounded-full px-3 py-1.5 text-xs font-black ${albumCat === c.id ? "bg-[var(--accent)] text-white" : "bg-black/[0.05] dark:bg-white/10"}`}>
                      {c.label} {c.collected}/{c.total}
                    </button>
                  ))}
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {data.collection.items.filter((i) => albumCat === "all" || i.category === albumCat).map((i) => (
                    <figure key={i.id} className="overflow-hidden rounded-2xl bg-black/[0.04] dark:bg-white/[0.07]">
                      <img src={eventImage(i.image, i.title).src} alt={`${i.title}插圖`} className="aspect-[16/10] w-full object-cover" loading="lazy" />
                      <figcaption className="px-2 py-1.5 text-[11px] font-bold leading-tight">{i.title}</figcaption>
                    </figure>
                  ))}
                  {Array.from({ length: Math.min(24, (albumCat === "all"
                    ? data.collection.total - data.collection.collectedCount
                    : (data.collection.categories.find((c) => c.id === albumCat)?.total ?? 0) -
                      (data.collection.categories.find((c) => c.id === albumCat)?.collected ?? 0))) }, (_, i) => (
                    <div key={`locked-${i}`} className="flex aspect-[16/10] items-center justify-center rounded-2xl bg-black/[0.06] text-2xl font-black text-[var(--dim)] dark:bg-white/[0.08]" aria-label="未收集事件">?</div>
                  ))}
                </div>
                {data.collection.collectedCount === 0 && (
                  <p className="mt-2 text-sm font-bold text-[var(--dim)]">還沒有收集到事件，轉蛋、等隨機事件出現，或去臺中散步，完成的事件都會收進圖鑑喔！</p>
                )}
              </div>
            )}

            {tab === "achieve" && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {data.achievements.map((a) => (
                  <div key={a.id} className={`rounded-2xl px-3 py-2.5 ${a.unlocked ? "bg-[#fff0c9] dark:bg-[#57451c]" : "bg-black/[0.04] opacity-60 dark:bg-white/[0.07]"}`}>
                    <p className="flex items-center gap-1.5 text-sm font-black">
                      {a.unlocked ? <Trophy size={15} className="text-[#e8a33d]" aria-hidden /> : <Lock size={14} aria-hidden />}
                      {a.name}
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-[var(--dim)]">{a.desc}</p>
                  </div>
                ))}
              </div>
            )}

            {tab === "outfit" && (
              <div className="mt-3">
                <div className="space-y-2">
                  {([
                    ["喜多郁代", data.affection.kita, "#e5484d"],
                    ["後藤一里", data.affection.bocchi, "#e58bb1"],
                    ["伊地知虹夏", data.affection.nijika, "#e8a33d"],
                    ["山田涼", data.affection.ryo, "#6f9fd8"],
                  ] as const).map(([name, aff, color]) => (
                    <div key={name} className="flex items-center gap-2">
                      <span className="w-20 shrink-0 text-sm font-black">{name}</span>
                      <span className="flex shrink-0 items-center gap-1 text-sm font-black tabular-nums">
                        <Heart size={14} className="fill-[#ec4899] text-[#ec4899]" aria-hidden />LV{aff.level}
                      </span>
                      <div className="h-3 min-w-0 flex-1 overflow-hidden rounded-full bg-black/10 dark:bg-white/15" role="progressbar" aria-label={`${name}好感 LV${aff.level}，升級進度 ${aff.into}/${aff.need}`} aria-valuenow={aff.need > 0 ? Math.round((aff.into / aff.need) * 100) : 100} aria-valuemin={0} aria-valuemax={100}>
                        <div className="h-full rounded-full transition-all" style={{ width: `${aff.need > 0 ? Math.min(100, (aff.into / aff.need) * 100) : 100}%`, background: color }} />
                      </div>
                      <span className="shrink-0 text-xs font-bold tabular-nums text-[var(--dim)]">{aff.level >= 99 ? "MAX" : `${aff.into}/${aff.need}`}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-black">
                  <span className="flex items-center gap-1"><Shirt size={15} aria-hidden /> 服裝收集 {data.outfits.filter((o) => o.unlocked).length}/{data.outfits.length} 套</span>
                  <span className="flex items-center gap-1 text-[#b97a1a] dark:text-[#f5b942]"><Coins size={15} aria-hidden /> {data.coins} 金幣</span>
                </p>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/15" role="progressbar" aria-label={`服裝收集進度 ${data.outfits.filter((o) => o.unlocked).length}/${data.outfits.length} 套`} aria-valuenow={data.outfits.filter((o) => o.unlocked).length} aria-valuemin={0} aria-valuemax={data.outfits.length}>
                  <div className="h-full rounded-full bg-gradient-to-r from-[#f06a8a] to-[#e8a33d] transition-all" style={{ width: `${(data.outfits.filter((o) => o.unlocked).length / Math.max(1, data.outfits.length)) * 100}%` }} />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <button
                    type="button"
                    aria-pressed={autoOutfitOn}
                    aria-label={autoOutfitOn ? "關閉自動換裝" : "開啟自動換裝，每小時自動更換已解鎖的服裝"}
                    onClick={toggleAutoOutfit}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-black text-white shadow-sm transition-transform active:scale-95 ${autoOutfitOn ? "bg-[#22a06b]" : "bg-[#a07a68]"}`}
                  >
                    <RefreshCw size={14} aria-hidden />
                    自動換裝：{autoOutfitOn ? "開" : "關"}
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="服裝分類篩選">
                  {([
                    ["all", "全部"],
                    ["daily", "日常四季"],
                    ["world", "世界風情"],
                    ["job", "職業角色"],
                    ["stage", "舞台音樂"],
                    ["sport", "運動武道"],
                    ["fantasy", "奇幻可愛"],
                    ["festival", "節慶限定"],
                  ] as const).map(([cat, label]) => {
                    const inCat = cat === "all" ? data.outfits : data.outfits.filter((o) => o.category === cat);
                    const got = inCat.filter((o) => o.unlocked).length;
                    const active = outfitCat === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        aria-pressed={active}
                        aria-label={`只看${label}服裝，已收集 ${got}/${inCat.length} 套`}
                        onClick={() => setOutfitCat(cat)}
                        className={`rounded-full px-2.5 py-1 text-xs font-black shadow-sm transition-transform active:scale-95 ${active ? "bg-[#f06a8a] text-white" : "bg-black/[0.05] text-[var(--dim)] dark:bg-white/10"}`}
                      >
                        {label} {got}/{inCat.length}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    aria-pressed={outfitOnlyUnlocked}
                    aria-label={outfitOnlyUnlocked ? "顯示全部服裝，包含未解鎖" : "只顯示已解鎖的服裝"}
                    onClick={() => setOutfitOnlyUnlocked((v) => !v)}
                    className={`rounded-full px-2.5 py-1 text-xs font-black shadow-sm transition-transform active:scale-95 ${outfitOnlyUnlocked ? "bg-[#22a06b] text-white" : "bg-black/[0.05] text-[var(--dim)] dark:bg-white/10"}`}
                  >
                    只看已解鎖
                  </button>
                </div>
                {data.outfits.filter((o) => (outfitCat === "all" || o.category === outfitCat) && (!outfitOnlyUnlocked || o.unlocked)).length === 0 && (
                  <p className="mt-3 text-sm font-bold text-[var(--dim)]">這個分類還沒有已解鎖的服裝，關掉「只看已解鎖」就能看到解鎖方式喔！</p>
                )}
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {data.outfits.filter((o) => (outfitCat === "all" || o.category === outfitCat) && (!outfitOnlyUnlocked || o.unlocked)).map((o) => {
                    const wearing = data.outfit === o.id;
                    const canBuy = !o.unlocked && o.price != null;
                    const afford = o.price != null && data.coins >= o.price;
                    return (
                    <div key={o.id} className={`outfit-card flex flex-col rounded-2xl p-2 text-center ${wearing ? "bg-[#ffe9ee] ring-2 ring-[#f06a8a] dark:bg-[#55303e]" : "bg-black/[0.04] dark:bg-white/[0.07]"}`}>
                      <div className="relative">
                        <OutfitFigure
                          outfitId={o.id}
                          src={OUTFIT_IMAGES[o.id] ?? kitaImg}
                          alt={`${o.name}造型`}
                          variant="preview"
                                    locked={!o.unlocked}
                          imgClassName="h-[5.75rem] w-auto object-contain"
                        />
                        {!o.unlocked && (
                          <span className="absolute inset-0 flex items-center justify-center" aria-hidden>
                            <Lock size={22} className="text-[var(--dim)]" />
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs font-black leading-tight">{o.name}</p>
                      <p className="flex-1 text-[11px] font-bold leading-tight text-[var(--dim)]">{o.unlocked ? o.desc : `解鎖：${o.unlock}`}</p>
                      {o.unlocked ? (
                        <button type="button" disabled={busy || wearing}
                          aria-label={`換上${o.name}`}
                          onClick={() => { stampAutoOutfit(); feature.mutate(() => api.setOutfit({ outfitId: o.id })); }}
                          className="mt-1.5 w-full rounded-full bg-[var(--accent)] py-1.5 text-xs font-black text-white disabled:opacity-40">
                          {wearing ? "穿著中" : "換上"}
                        </button>
                      ) : o.claimable ? (
                        <button type="button" disabled={busy}
                          aria-label={`領取節日限定${o.name}`}
                          onClick={() => { stampAutoOutfit(); feature.mutate(() => api.claimOutfit({ outfitId: o.id })); }}
                          className="mt-1.5 w-full rounded-full bg-[#22a06b] py-1.5 text-xs font-black text-white disabled:opacity-40">
                          節日限定領取
                        </button>
                      ) : canBuy ? (
                        <button type="button" disabled={busy || !afford}
                          aria-label={`用 ${o.price} 金幣購買${o.name}`}
                          onClick={() => { stampAutoOutfit(); feature.mutate(() => api.buyOutfit({ outfitId: o.id })); }}
                          className="mt-1.5 flex w-full items-center justify-center gap-1 rounded-full bg-[#e8a33d] py-1.5 text-xs font-black text-white disabled:opacity-40">
                          <Coins size={13} aria-hidden /> {o.price} 購買
                        </button>
                      ) : (
                        <button type="button" disabled
                          aria-label={`${o.name}尚未解鎖：${o.unlock}`}
                          className="mt-1.5 w-full rounded-full bg-[var(--accent)] py-1.5 text-xs font-black text-white opacity-40">
                          未解鎖
                        </button>
                      )}
                      {canBuy && !afford && (
                        <p className="mt-1 text-[11px] font-bold leading-tight text-[var(--dim)]">還差 {(o.price ?? 0) - data.coins} 金幣</p>
                      )}
                    </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === "postcard" && (
              <div className="mt-3">
                {data.postcards.length === 0 ? (
                  <p className="text-sm font-bold text-[var(--dim)]">還沒有回憶。完成台灣／日本／世界旅遊、溫泉、散步、巡迴演唱會、各國節日、特殊活動、登山健行、海邊游泳、百貨購物、夜店駐唱、聯合演出或台灣百岳事件後，就會留下當地的旅遊回憶喔！</p>
                ) : (
                  <>
                  <p className="mb-2 text-sm font-black">旅遊回憶 <span className="tabular-nums text-[var(--dim)]">{data.postcards.length} 段</span></p>
                  <div className="grid grid-cols-2 gap-2">
                    {data.postcards.map((pc) => (
                      <figure key={pc.id} className="overflow-hidden rounded-2xl bg-[#fffaf2] shadow-sm ring-1 ring-black/5 dark:bg-white/[0.07]">
                        <img src={eventImage(pc.image, pc.title).src} alt={`${pc.title}回憶`} className="aspect-[16/10] w-full object-cover" loading="lazy" />
                        <figcaption className="p-2">
                          <p className="text-xs font-black leading-tight">{pc.title}</p>
                          <p className="mt-1 line-clamp-3 text-[11px] font-medium leading-snug text-[var(--dim)]">{pc.text}</p>
                          <p className="mt-1 text-[11px] font-bold tabular-nums text-[var(--dim)]">{pc.date}</p>
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                  </>
                )}
              </div>
            )}

            {tab === "group" && (
              <div className="mt-3">
                {!groupData ? (
                  <div className="text-center">
                    <p className="text-sm font-bold text-[var(--dim)]">結束樂團的群組聊天室，團員們正在聊天……</p>
                    <button type="button" disabled={busy} aria-label="打開團員群組聊天"
                      onClick={() => feature.mutate(() => api.groupChat({}))}
                      className="mt-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-black text-white disabled:opacity-50">
                      打開群組聊天
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-sm font-black">話題：{groupData.topic}</p>
                    {groupData.messages.map((m, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-black text-white"
                          style={{ background: m.who === "喜多郁代" ? "#e5484d" : FRIENDS.find((f) => f.name === m.who)?.color ?? "#a07a68" }} aria-hidden>
                          {m.who.slice(0, 1)}
                        </span>
                        <div className="min-w-0 rounded-2xl rounded-tl-md bg-black/[0.05] px-3 py-2 dark:bg-white/[0.08]">
                          <p className="text-[11px] font-black text-[var(--dim)]">{m.who}</p>
                          <p className="text-sm font-bold leading-snug">{m.text}</p>
                        </div>
                      </div>
                    ))}
                    {groupData.chosen ? (
                      <>
                        <div className="flex justify-end">
                          <p className="max-w-[80%] rounded-2xl rounded-tr-md bg-[#22a06b] px-3 py-2 text-sm font-bold text-white">{getPlayerName()}：{groupData.chosen.label}</p>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-black text-white"
                            style={{ background: memberColor(groupData.chosen.who) }} aria-hidden>{groupData.chosen.who.slice(0, 1)}</span>
                          <div className="min-w-0 rounded-2xl rounded-tl-md bg-black/[0.05] px-3 py-2 dark:bg-white/[0.08]">
                            <p className="text-[11px] font-black text-[var(--dim)]">{groupData.chosen.who}</p>
                            <p className="text-sm font-bold leading-snug">{groupData.chosen.response}</p>
                            <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#ffe9ee] px-2 py-0.5 text-xs font-black text-[#c2436b] dark:bg-[#55303e] dark:text-[#ffb9cc]">
                              <Heart size={12} aria-hidden />{groupData.chosen.who}好感度 +{groupData.chosen.affection}
                            </p>
                          </div>
                        </div>
                        <button type="button" disabled={busy} aria-label="換一個群聊話題"
                          onClick={() => feature.mutate(() => api.groupChat({}))}
                          className="w-full rounded-2xl bg-black/[0.05] py-2.5 text-sm font-black dark:bg-white/10 disabled:opacity-50">
                          換一個話題
                        </button>
                      </>
                    ) : (
                      <div className="space-y-1.5 pt-1">
                        {groupData.replies.map((r, i) => (
                          <button key={r.label} type="button" disabled={busy} aria-label={`回覆：${r.label}`}
                            onClick={() => feature.mutate(() => api.groupChat({ choice: i }))}
                            className="w-full rounded-2xl bg-[#ffe9ee] px-3 py-2.5 text-left text-sm font-black text-[#c2436b] transition-transform active:scale-[0.98] disabled:opacity-50 dark:bg-[#55303e] dark:text-[#ffb9cc]">
                            {getPlayerName()}：{r.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {tab === "cards" && (
              <Suspense fallback={<p role="status" className="py-8 text-center text-sm font-black text-[var(--dim)]">載入中…</p>}>
                <CardCollection
                  data={data}
                  onOpenDraw={() => { stopAllBgm(); primeCardAudio(); setDrawResults([]); setDrawOpen(true); }}
                />
              </Suspense>
            )}
          </section>
        )}
      </main>
      )}

      {/* Concert battle cutscene */}
      {battleData && (
        <Suspense fallback={<DialogLoading />}>
          <BattleOverlay
            result={battleData}
            onClose={() => setBattleData(null)}
            onResultShown={() => speak(data?.voiceKey)}
          />
        </Suspense>
      )}

      {/* Toast: daily settlement / achievements / shop result
          (per-interaction coin & ability gains no longer toast,
          2026-12-17). Rounded rectangle
          (not a pill) with generous padding so the long daily
          first-entry message (signin + ability weakening + affection
          decay) stays inside the frame instead of spilling past the
          curved edges (2026-12-14 user report). Multi-part toasts
          join with newlines and render one part per line. The ✕ at
          the top-right dismisses it right away instead of waiting
          out the auto-dismiss timer (2026-12-17 玩家要求); the extra
          right padding keeps the text clear of it, and only the ✕
          takes pointer events so the rest of the toast still lets
          taps through to the room underneath. */}
      {toast && (
        <div role="status" className="bubble-in pointer-events-none fixed inset-x-0 top-4 z-[60] mx-auto w-fit max-w-[94vw] whitespace-pre-line break-words rounded-[28px] bg-[#5b3a2e] py-4 pl-6 pr-11 text-center text-[15px] font-black leading-relaxed text-[#ffe9c9] shadow-xl sm:max-w-[560px]">
          {toast}
          <button
            type="button"
            aria-label="關閉提示"
            onClick={dismissToast}
            className="pointer-events-auto absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-[#ffe9c9] transition-transform active:scale-95"
          >
            <X size={16} aria-hidden />
          </button>
        </div>
      )}

      {/* Cooking picker */}
      {cookOpen && data && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-3 pb-safe-offset-4 sm:items-center">
          <button type="button" aria-label="關閉料理選單" onClick={() => setCookOpen(false)} className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" />
          <div role="dialog" aria-label="料理選單" className="bubble-in relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-[28px] bg-[var(--surface)] p-4 shadow-2xl">
            <h2 className="flex items-center gap-2 text-lg font-black"><ChefHat size={20} aria-hidden /> 今天做什麼料理給喜多？</h2>
            <p className="mt-1 text-xs font-bold text-[var(--dim)]">選食材組合親手做料理，不同料理效果不同；也可以直接餵隨機點心。</p>
            <div className="mt-3 space-y-2">
              {data.recipes.map((r) => (
                <button key={r.id} type="button" disabled={busy} aria-label={`做${r.name}`}
                  onClick={() => { setCookOpen(false); interact.mutate({ kind: "feed", recipeId: r.id }); }}
                  className="flex w-full items-center justify-between gap-2 rounded-2xl bg-black/[0.04] px-3 py-3 text-left transition-transform active:scale-[0.98] disabled:opacity-50 dark:bg-white/[0.07]">
                  <span className="text-sm font-black">{r.name}</span>
                  <span className="text-xs font-bold text-[var(--dim)]">{r.ingredients}</span>
                </button>
              ))}
              <button type="button" disabled={busy} aria-label="餵隨機點心"
                onClick={() => { setCookOpen(false); interact.mutate({ kind: "feed" }); }}
                className="w-full rounded-2xl bg-[#22a06b] py-3 text-sm font-black text-white disabled:opacity-50">
                隨機點心就好
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shop */}
      {shopOpen && data && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-3 pb-safe-offset-4 sm:items-center">
          <button type="button" aria-label="關閉商店" onClick={() => setShopOpen(false)} className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" />
          <div role="dialog" aria-label="商店" className="bubble-in relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-[28px] bg-[var(--surface)] p-4 shadow-2xl">
            <img src={shopStreetImg} alt="日本商店街白天街景，兩側店鋪有遮雨棚、招牌與暖簾" className="mb-3 aspect-[16/7] w-full rounded-3xl object-cover" />
            <h2 className="flex items-center gap-2 text-lg font-black">
              <ShoppingBag size={20} aria-hidden /> 商店
              <span role="tablist" aria-label="商店分頁" className="ml-1 flex rounded-full bg-black/[0.06] p-0.5 dark:bg-white/10">
                {([["items", "道具"], ["decos", "佈置"]] as const).map(([tab, label]) => (
                  <button key={tab} type="button" role="tab" aria-selected={shopTab === tab}
                    aria-label={`商店${label}分頁`}
                    onClick={() => setShopTab(tab)}
                    className={`rounded-full px-3.5 py-1 text-sm font-black transition-colors ${shopTab === tab ? "bg-[#e8a33d] text-white shadow" : "text-[var(--dim)]"}`}>
                    {label}
                  </button>
                ))}
              </span>
              <span className="ml-auto flex items-center gap-1 text-sm font-black text-[#9a6a12] dark:text-[#ffd98a]">
                <Coins size={16} aria-hidden /> {data.coins} 金幣
              </span>
            </h2>
            <p className="mt-2 flex items-center gap-1.5 rounded-full bg-[#fff3d6] px-3 py-1.5 text-xs font-black text-[#9a6a12] dark:bg-[#4a3a1a] dark:text-[#ffd98a]" aria-live="off">
              <RefreshCw size={13} aria-hidden />
              {(() => {
                const remainMs = Math.max(0, new Date(data.shop.nextRefreshAt).getTime() - nowMs);
                const at = new Date(data.shop.nextRefreshAt).toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Taipei" });
                return remainMs <= 0
                  ? "貨架更新中…"
                  : `下次更新：剩 ${formatCountdown(remainMs)}（${at} 換新貨架）`;
              })()}
            </p>
            {shopTab === "items" ? (
            <div className="mt-3 space-y-2">
              {data.shop.items.map((item) => (
                <div key={item.id} className="flex items-center gap-2 rounded-2xl bg-black/[0.04] px-3 py-2.5 dark:bg-white/[0.07]">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-black leading-tight">{item.name}</p>
                    <p className="mt-0.5 text-xs font-bold leading-snug text-[var(--dim)]">{item.desc}</p>
                    <p className="mt-0.5 text-xs font-black text-[#2e7d8c] dark:text-[#8fd0dd]">{item.effectLabel}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs font-bold tabular-nums text-[var(--dim)]">
                      <span>原價 {item.basePrice}</span>
                      <span aria-hidden>→</span>
                      <span className="font-black text-[var(--text)]">今日 {item.price} 金幣</span>
                      {item.pricePct > 0 ? (
                        <span className="inline-flex items-center gap-0.5 font-black text-[#c0392b] dark:text-[#ff9d8a]">
                          <TrendingUp size={13} aria-hidden /> 漲 {item.pricePct}%
                        </span>
                      ) : item.pricePct < 0 ? (
                        <span className="inline-flex items-center gap-0.5 font-black text-[#1e8449] dark:text-[#7be2a8]">
                          <TrendingDown size={13} aria-hidden /> 跌 {-item.pricePct}%
                        </span>
                      ) : (
                        <span className="font-black">與原價相同</span>
                      )}
                    </p>
                  </div>
                  <button type="button" disabled={busy || data.coins < item.price}
                    aria-label={`購買${item.name}，今日現價${item.price}金幣，原價${item.basePrice}金幣，${item.pricePct > 0 ? `漲${item.pricePct}%` : item.pricePct < 0 ? `跌${-item.pricePct}%` : "與原價相同"}`}
                    onClick={() => feature.mutate(() => api.buyItem({ itemId: item.id }))}
                    className="flex shrink-0 items-center gap-1 rounded-full bg-[#e8a33d] px-3 py-2 text-xs font-black text-white transition-transform active:scale-95 disabled:opacity-40">
                    <Coins size={14} aria-hidden /> {item.price}
                  </button>
                </div>
              ))}
            </div>
            ) : (
            <div>
              {([
                ["本時段上架", data.shop.decos.filter((d) => d.onShelf)],
                ["我的佈置", data.shop.decos.filter((d) => d.owned && !d.onShelf)],
              ] as const).map(([label, decos]) => decos.length > 0 && (
                <div key={label}>
                  <h3 className="mt-3 text-sm font-black text-[var(--dim)]">{label}</h3>
                  <div className="mt-2 space-y-2">
                    {decos.map((deco) => {
                      const img = DECO_IMAGES[deco.id] ?? DEFAULT_DECO_IMAGE;
                      return (
                        <div key={deco.id} className="flex items-center gap-3 rounded-2xl bg-black/[0.04] p-2.5 dark:bg-white/[0.07]">
                          <img src={img.src} alt={img.alt} loading="lazy" className="aspect-[3/4] w-16 shrink-0 rounded-xl object-cover" />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-black leading-tight">{deco.name}</p>
                            <p className="mt-0.5 text-xs font-bold leading-snug text-[var(--dim)]">{deco.desc}</p>
                            <p className="mt-1 text-xs font-black tabular-nums text-[#9a6a12] dark:text-[#ffd98a]">
                              {deco.price > 0 ? `${deco.price.toLocaleString("zh-TW")} 金幣` : "免費"}
                            </p>
                          </div>
                          {deco.equipped ? (
                            <span className="flex shrink-0 items-center gap-1 rounded-full bg-[#2e7d8c] px-3 py-2 text-xs font-black text-white">
                              <Check size={14} aria-hidden /> 使用中
                            </span>
                          ) : deco.owned ? (
                            <button type="button" disabled={busy}
                              aria-label={`套用佈置「${deco.name}」，房間背景立刻更換`}
                              onClick={() => feature.mutate(() => api.setDeco({ decoId: deco.id }))}
                              className="shrink-0 rounded-full bg-[#c2436b] px-3.5 py-2 text-xs font-black text-white transition-transform active:scale-95 disabled:opacity-40">
                              套用
                            </button>
                          ) : (
                            <button type="button" disabled={busy || data.coins < deco.price}
                              aria-label={`購買佈置「${deco.name}」，${deco.price}金幣，買下永久擁有並立刻套用`}
                              onClick={() => feature.mutate(() => api.buyDeco({ decoId: deco.id }))}
                              className="flex shrink-0 items-center gap-1 rounded-full bg-[#e8a33d] px-3 py-2 text-xs font-black text-white transition-transform active:scale-95 disabled:opacity-40">
                              <Coins size={14} aria-hidden /> {deco.price.toLocaleString("zh-TW")}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            )}
            <button type="button" onClick={() => setShopOpen(false)}
              className="mt-3 w-full rounded-2xl bg-black/[0.06] py-3 text-sm font-black dark:bg-white/10">
              關閉商店
            </button>
          </div>
        </div>
      )}

      {/* 改名 (2027-01-02): opened from the header name badge */}
      {renameOpen && data && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-3 pb-safe-offset-4 sm:items-center">
          <button type="button" aria-label="關閉改名" onClick={() => setRenameOpen(false)} className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" />
          <div role="dialog" aria-label="改名" className="bubble-in relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-[28px] bg-[var(--surface)] p-4 shadow-2xl">
            <h2 className="flex items-center gap-2 text-lg font-black">
              <Pencil size={20} className="text-[#e8a33d]" aria-hidden /> 改名
              <span className="ml-auto flex items-center gap-1 text-sm font-black tabular-nums text-[#1d5f8c] dark:text-[#bfe6ff]">
                <Gem size={15} aria-hidden /> {data.diamonds} 鑽石
              </span>
            </h2>
            <p className="mt-1 text-xs font-bold leading-relaxed text-[var(--dim)]">
              現在的名字是「{data.userName}」。改名一次花 {data.renameCost} 鑽石，新名字 1~12 個字。
            </p>
            <form
              className="mt-3"
              onSubmit={(e) => {
                e.preventDefault();
                submitRename();
              }}
            >
              <label htmlFor="rename-input" className="text-sm font-black">
                新名字
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="rename-input"
                  value={renameName}
                  onChange={(e) => {
                    setRenameName(e.target.value);
                    if (renameError) setRenameError("");
                  }}
                  placeholder="輸入新名字"
                  maxLength={12}
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={renameError ? true : undefined}
                  className="min-w-0 flex-1 rounded-2xl bg-black/[0.04] px-3.5 py-3 text-[15px] font-black tracking-wide outline-none ring-[#e8a33d] placeholder:font-bold placeholder:text-[var(--dim)] focus:ring-2 dark:bg-white/[0.07]"
                />
                <button
                  type="submit"
                  disabled={renameUser.isPending}
                  aria-label={`確認改名，花 ${data.renameCost} 鑽石`}
                  className="flex shrink-0 items-center gap-1 rounded-2xl bg-[#e8a33d] px-4 py-3 text-sm font-black text-white shadow-sm transition-transform active:scale-95 disabled:opacity-50"
                >
                  <Gem size={15} aria-hidden />
                  {renameUser.isPending ? "改名中…" : `${data.renameCost} 鑽石改名`}
                </button>
              </div>
              {renameError && (
                <p role="alert" className="mt-2 text-sm font-black text-[#c0392b] dark:text-[#ff9d8a]">
                  {renameError}
                </p>
              )}
            </form>
            <button type="button" onClick={() => setRenameOpen(false)}
              className="mt-3 w-full rounded-2xl bg-black/[0.06] py-3 text-sm font-black dark:bg-white/10">
              先不改了
            </button>
          </div>
        </div>
      )}

      {/* 禮物箱：序號兌換 (2026-12-14) */}
      {giftOpen && data && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-3 pb-safe-offset-4 sm:items-center">
          <button type="button" aria-label="關閉禮物箱" onClick={() => setGiftOpen(false)} className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" />
          <div role="dialog" aria-label="禮物箱" className="bubble-in relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-[28px] bg-[var(--surface)] p-4 shadow-2xl">
            <h2 className="flex items-center gap-2 text-lg font-black">
              <Gift size={20} className="text-[#e8a33d]" aria-hidden /> 禮物箱
              <span className="ml-auto flex items-center gap-2 text-sm font-black tabular-nums">
                <span className="flex items-center gap-1 text-[#9a6a12] dark:text-[#ffd98a]">
                  <Coins size={15} aria-hidden /> {data.coins}
                </span>
                <span className="flex items-center gap-1 text-[#1d5f8c] dark:text-[#bfe6ff]">
                  <Gem size={15} aria-hidden /> {data.diamonds}
                </span>
              </span>
            </h2>
            <p className="mt-1 text-xs font-bold leading-relaxed text-[var(--dim)]">
              輸入序號，領取金幣、鑽石或道具獎勵。每組序號只能領一次（另有註明可重複者除外），大小寫、空格與連字號可有可無。
            </p>
            <form
              className="mt-3"
              onSubmit={(e) => {
                e.preventDefault();
                submitGiftCode();
              }}
            >
              <label htmlFor="gift-code-input" className="text-sm font-black">
                序號
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="gift-code-input"
                  value={giftCode}
                  onChange={(e) => {
                    setGiftCode(e.target.value);
                    if (giftError) setGiftError("");
                  }}
                  placeholder="輸入序號"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  aria-invalid={giftError ? true : undefined}
                  className="min-w-0 flex-1 rounded-2xl bg-black/[0.04] px-3.5 py-3 text-[15px] font-black tracking-wide outline-none ring-[#e8a33d] placeholder:font-bold placeholder:text-[var(--dim)] focus:ring-2 dark:bg-white/[0.07]"
                />
                <button
                  type="submit"
                  disabled={redeemGift.isPending}
                  aria-label="兌換序號獎勵"
                  className="flex shrink-0 items-center gap-1 rounded-2xl bg-[#e8a33d] px-4 py-3 text-sm font-black text-white shadow-sm transition-transform active:scale-95 disabled:opacity-50"
                >
                  <Gift size={15} aria-hidden />
                  {redeemGift.isPending ? "兌換中…" : "兌換"}
                </button>
              </div>
              {giftError && (
                <p role="alert" className="mt-2 text-sm font-black text-[#c0392b] dark:text-[#ff9d8a]">
                  {giftError}
                </p>
              )}
            </form>
            {giftSuccess && (
              <div role="status" className="mt-3 rounded-2xl bg-[#fff0c9] px-3.5 py-3 dark:bg-[#57451c]">
                <p className="text-sm font-black text-[#9a6a12] dark:text-[#ffd98a]">
                  🎁 領到了「{giftSuccess.title}」！
                </p>
                <p className="mt-1 text-sm font-black leading-relaxed">
                  {giftSuccess.rewardText}
                </p>
                <p className="mt-1 text-xs font-bold leading-relaxed text-[var(--dim)]">
                  {giftSuccess.message}
                </p>
              </div>
            )}
            <h3 className="mt-4 text-sm font-black">
              已領取紀錄
              <span className="ml-1.5 text-xs font-bold tabular-nums text-[var(--dim)]">
                共 {data.giftBox.redeemedCount} 組
              </span>
            </h3>
            {data.giftBox.history.length > 0 ? (
              <ul className="mt-2 space-y-2">
                {data.giftBox.history.map((h, i) => (
                  <li
                    key={`${h.code}-${h.at}-${i}`}
                    className="rounded-2xl bg-black/[0.04] px-3 py-2.5 dark:bg-white/[0.07]"
                  >
                    <p className="flex items-baseline justify-between gap-2 text-sm font-black">
                      <span className="min-w-0">{h.title}</span>
                      <span className="shrink-0 text-xs font-bold tabular-nums text-[var(--dim)]">
                        {new Date(h.at).toLocaleString("zh-TW", {
                          month: "numeric",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                          timeZone: "Asia/Taipei",
                        })}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs font-bold leading-relaxed text-[var(--dim)]">
                      {h.rewardText}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 rounded-2xl bg-black/[0.04] px-3 py-2.5 text-xs font-bold text-[var(--dim)] dark:bg-white/[0.07]">
                還沒有領過序號獎勵，領到的禮物會記錄在這裡。
              </p>
            )}
            <button type="button" onClick={() => setGiftOpen(false)}
              className="mt-3 w-full rounded-2xl bg-black/[0.06] py-3 text-sm font-black dark:bg-white/10">
              關閉禮物箱
            </button>
          </div>
        </div>
      )}

      {/* Tarot fortune-telling */}
      {tarotOpen && data && (
        <Suspense fallback={<DialogLoading />}>
          <TarotDialog
            data={data}
            drawing={tarot.isPending}
            onDraw={() => tarot.mutate()}
            onClose={() => setTarotOpen(false)}
          />
        </Suspense>
      )}

      {slotOpen && data && (
        <Suspense fallback={<DialogLoading />}>
          <SlotDialog data={data} onClose={() => { stopAllBgm(); setSlotOpen(false); }} />
        </Suspense>
      )}
      {scratchOpen && data && (
        <Suspense fallback={<DialogLoading />}>
          <ScratchDialog data={data} onClose={() => { stopAllBgm(); setScratchOpen(false); }} />
        </Suspense>
      )}
      {rhythmOpen && data && (
        <Suspense fallback={<DialogLoading />}>
          <RhythmDialog
            data={data}
            onClose={() => setRhythmOpen(false)}
            onTrimChange={handleRhythmTrimChange}
          />
        </Suspense>
      )}
      {storyOpen && (
        <Suspense fallback={<DialogLoading />}>
          <StoryDialog onClose={() => setStoryOpen(false)} />
        </Suspense>
      )}
      {mahjongOpen && data && (
        <Suspense fallback={<DialogLoading />}>
          <MahjongDialog data={data} onClose={() => { stopAllBgm(); setMahjongOpen(false); }} />
        </Suspense>
      )}
      {boardOpen && (
        <Suspense fallback={<DialogLoading />}>
          <BoardDialog onClose={() => setBoardOpen(false)} />
        </Suspense>
      )}
      {horseOpen && data && (
        <Suspense fallback={<DialogLoading />}>
          <HorseDialog data={data} onClose={() => { stopAllBgm(); setHorseOpen(false); }} />
        </Suspense>
      )}
      {match3Open && data && (
        <Suspense fallback={<DialogLoading />}>
          <Match3Dialog data={data} onClose={() => { stopAllBgm(); setMatch3Open(false); }} />
        </Suspense>
      )}
      {blackjackOpen && data && (
        <Suspense fallback={<DialogLoading />}>
          <BlackjackDialog data={data} onClose={() => { stopAllBgm(); setBlackjackOpen(false); }} />
        </Suspense>
      )}
      {redpointOpen && data && (
        <Suspense fallback={<DialogLoading />}>
          <RedPointDialog data={data} onClose={() => { stopAllBgm(); setRedpointOpen(false); }} />
        </Suspense>
      )}
      {issekaiOpen && data && (
        <Suspense fallback={<DialogLoading />}>
          <IssekaiDialog data={data} onClose={() => { stopAllBgm(); setIssekaiOpen(false); }} voiceOn={voiceOn} onBudokaiViewChange={setBudokaiBgmView} />
        </Suspense>
      )}
      {drawOpen && data && (
        <Suspense fallback={<DialogLoading />}>
          <DrawCardDialog
            data={data}
            results={drawResults}
            drawing={drawCard.isPending}
            onDraw={(count) => drawCard.mutate(count)}
            onClose={() => setDrawOpen(false)}
            onOpenCollection={() => { setDrawOpen(false); setTab("cards"); }}
          />
        </Suspense>
      )}

      {/* Dream card */}
      {dreamData && (
        <CardShell chip="夢境事件" chipColor="#7c6bb0" title={dreamData.title}
          image={eventImage(dreamData.image, dreamData.title)}
          onClose={() => setDreamData(null)}
          footer={<button type="button" onClick={() => setDreamData(null)} className="flex min-h-[52px] w-full items-center justify-center rounded-2xl px-3 bg-[#7c6bb0] py-2.5 text-[15px] leading-snug font-black text-white">醒來了，早安！</button>}>
          <p className="mt-2.5 whitespace-pre-line text-[15px] font-medium leading-[1.75]">{dreamData.text}</p>
        </CardShell>
      )}

      {/* Random event card (never over 練團室／日麻館: a pending
          event waits and appears once the game dialog closes) */}
      {data?.event && eventOpen && !gameOpen && !showWelcome && !cardResult && !battleData && !drawOpen && (
        <CardShell
          chip={
            data.event.id.startsWith("forced:")
              ? "強制事件"
              : data.event.special
                ? "特別事件"
              : data.event.id.startsWith("coast_")
                ? "散步"
                : data.event.id.startsWith("walkold_")
                  ? "散步回憶"
                  : "隨機事件"
          }
          chipColor={
            data.event.id.startsWith("forced:")
              ? "#8f1d1d"
              : data.event.special
                ? "#b8860b"
              : data.event.id.startsWith("coast_")
                ? "#e8833a"
                : data.event.id.startsWith("walkold_")
                  ? "#2e7d8c"
                  : "#e5484d"
          }
          title={data.event.title}
          image={eventImage(data.event.image, data.event.title)}
          onClose={() => setEventOpen(false)}
          footer={
            <div className="grid grid-cols-2 gap-2.5">
              {data.event.choices.map((choice, i) => (
                <button
                  key={choice.label}
                  type="button"
                  disabled={busy}
                  aria-label={choice.label}
                  onClick={() => chooseEvent.mutate(i as 0 | 1)}
                  className="flex min-h-[52px] items-center justify-center rounded-2xl px-3 py-2.5 text-center text-[15px] font-black leading-snug text-white shadow-sm transition-transform active:scale-[0.97] disabled:opacity-60"
                  style={{ background: i === 0 ? "#e5484d" : "#2e7d8c" }}
                >
                  {choice.label}
                </button>
              ))}
            </div>
          }
        >
          <p className="mt-3 text-[13px] font-black leading-none tracking-[0.06em] text-[#c2436b]">
            {data.event.id.startsWith("coast_")
              ? "散步的感想："
              : `${data.event.speaker} 說：`}
          </p>
          <p className="mt-2 whitespace-pre-line text-[15px] font-medium leading-[1.75]">
            {data.event.dialogue}
          </p>
        </CardShell>
      )}

      {/* Bandmate visit card */}
      {cardResult?.type === "visit" && (
        <CardShell
          chip="團員串門子"
          chipColor={
            FRIENDS.find((f) => f.name === cardResult.friend)?.color ?? "#e58bb1"
          }
          title={`${cardResult.friend}來了！`}
          image={MEMBER_IMAGES[cardResult.friend] ?? EVENT_IMAGES.group!}
          onClose={() => setCardResult(null)}
          footer={
            <button
              type="button"
              onClick={() => setCardResult(null)}
              className="flex min-h-[52px] w-full items-center justify-center rounded-2xl px-3 bg-[#e5484d] py-2.5 text-[15px] leading-snug font-black text-white shadow-sm transition-transform active:scale-[0.98]"
            >
              好喔！
            </button>
          }
        >
          <p className="mt-3 text-[13px] font-black leading-none tracking-[0.06em] text-[#c2436b]">
            {cardResult.friend} 說：
          </p>
          <p className="mt-2 whitespace-pre-line text-[15px] font-medium leading-[1.75]">
            {cardResult.line}
          </p>
          <p className="mt-4 text-[13px] font-black leading-none tracking-[0.06em] text-[#c2436b]">
            喜多郁代 回應：
          </p>
          <p className="mt-2 whitespace-pre-line text-[15px] font-medium leading-[1.75]">
            {cardResult.reply}
          </p>
        </CardShell>
      )}
      {showWelcome && <WelcomeModal onDone={() => setShowWelcome(false)} />}
    </div>
  );
}
