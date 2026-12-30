// 練團室 rhythm game (2026-12-15): four-lane falling-note game,
// two difficulties per song since 2026-12-18 （普通／困難， see
// below), 22 songs （青春情結 plus the 13
// 結束樂團 songs 玩家 supplied one by one later the same day,
// then INMU KING / AI that night, then four Las Vegas songs:
// 在混亂中迷失、蹦蹦跳跳、正要清醒、讓我聽見， then three
// 聯合公園 songs: 昏厥、麻木感、新界）. The Las Vegas
// charts change tempo mid-song; their beat lines are drawn per
// tempo segment (chart.beatSegments, see rhythmChart.ts). 單點 / 連點 (same-lane
// repeats) / 雙押 (double notes) only; 滑鍵 and 長按 (hold
// notes) stay out. 長按 was removed 2026-12-15 （手感怪怪的）,
// brought back 2026-12-17 with all 22 charts rewritten to the
// then-baseline of 200 notes per minute ±10% (set 2026-12-15,
// halved from 400 because the dense charts lagged) with holds
// woven in (~5-6%), and its tail judgement was made tap-like
// the same day — but the feel still bothered 玩家 （尾判還是難以
// 形容）, so later that day 長按 was removed for good, the
// baseline raised to 250 notes per minute ±10%, and all 22
// charts rewritten again. Charts were quarter+eighth only
// (zero 16ths) from 2026-12-19; since 2026-12-21 every chart
// is back on quarter+eighth+16th notes (no 32nds, frequent
// long streams; 普通 ~100/minute, 困難 ~250/minute within
// -10%~+20%) and future songs follow that rule — see
// rhythmChart.ts.
// The song list
// shows title + band only (no BPM / note count / duration). There is no opening 3-2-1
// countdown either （玩家 asked for it gone): notes start
// falling the moment the playfield opens and the music kicks in
// after a short lead-in so the first note gets its fall time
// instead of landing instantly. No lyrics anywhere (2026-12-15,
// 玩家: 歌詞會影響打點快慢； the 聽歌 listening mode that briefly
// held them was removed the same night at his request).
// Combo and
// judgement sit at the top right at half their original size.
// Judgement is only PERFECT / GOOD / MISS, no score — combo is the
// whole game, and only a MISS breaks it. Full combo shows FULL
// COMBO, all perfect shows ALL PERFECT; the song list carries FC
// (green) / AP (red) badges. First clear pays 100 coins + 100
// diamonds once, and every FC/AP settlement adds 吉他 (FC 5~20,
// AP 15~30, never stacked) — both server-side, see
// server/src/rhythm.ts. The result screen shows the actual 吉他
// gained and nothing else about the rule (玩家： no explanatory
// small print on screen).
//
// Difficulties (2026-12-18, 玩家): 困難 ~250/minute and 普通
// ~100/minute for every song (future songs get both, on the
// quarter+eighth+16th grid since 2026-12-21 — see
// rhythmChart.ts). The 普通／困難
// switch sits in the title row's right-hand blank space where
// 玩家 circled it, the list's badges / best combo / first-clear
// reward line follow the selected difficulty, and the choice is
// remembered on-device (default 困難, the original feel). Records
// and the first-clear reward are per difficulty server-side;
// judgement windows, fall speed and 60fps pacing are identical on
// both.
//
// Timing (reworked 2026-12-15 after 玩家 said the accuracy felt
// off, then again the same night after the opening lagged ~1s
// and the notes visibly slid backwards): the chart itself sits
// on the recording's beat grid, so the fix is in the clock. The
// first version played an <audio> element that only started
// loading when the game opened (4.8MB fetch + decode competing
// with the first frames) and kept re-anchoring a
// performance.now() clock to audio.currentTime — which lags real
// playback while the pipeline fills and updates coarsely, so the
// drift correction snapped the clock backwards and the notes
// retreated up the lanes. The song is fetched after 演奏 is
// tapped (the list itself loads no audio; downloads stream with
// a percent on the button and persist on-device — see
// rhythmSongLoader.ts) and fully prepared before the playfield
// opens, so playback never competes with loading. (It used to
// decode into an AudioBuffer and play through WebAudio; the
// streaming fix below replaced that because the decoded PCM was
// what got the page reclaimed — the clock design there keeps the
// same monotonic, never-retreating behaviour.) A fixed
// output-latency compensation shifts both the visuals and
// judgement so a note lands on the line when its beat is
// actually heard on a phone speaker. Inputs are judged at their
// event timestamp, not when the handler runs. Windows are
// PERFECT ±70ms / GOOD ±150ms, and a GOOD shows a small
// FAST/SLOW so the player can feel which side they are on.
//
// Lag fix (2026-12-17, 玩家： 偶爾玩起來會卡卡的；玩法手感不動）:
// the room's 1s ticker and its CSS animations pause under the game
// (App.tsx / theme.css); combo, judgement and the progress bar are
// written straight to their DOM nodes instead of setState per hit
// (a React re-render of the whole playfield on every note); the
// receptors and judgement line are pre-rendered sprites / baked
// into the stage cache instead of shadowBlur + gradients per
// frame; only the current song is kept prepared (was an LRU of
// decoded buffers) and the persistent cache write is deferred
// until the run ends instead of running under gameplay.
//
// Memory fix (2026-12-17, 玩家： 音遊玩到一半跳回房間；照減記憶體
// 修）: the page was being reclaimed under memory pressure mid-song
// and reloading into the room. Only the current song is kept (the
// previous one is released before the next one downloads, not
// after), and App.tsx unmounts the whole room underneath while a
// song is loading or playing, so its scene/outfit/tab images give
// their decoded bitmaps back first. A small run record in
// localStorage (loading/playing/hidden/pagehide/freeze/finished/
// quit) survives a reclaim, so the next room entry can tell 玩家
// the last run was interrupted instead of silently landing back
// in the room. The toast never claims 玩家 switched to the
// background: hidden/pagehide/freeze also fire when the system
// itself reclaims or freezes the page, so the wording stays
// neutral （演奏到一半中斷了） and the raw event is only kept in
// the record for diagnosis.
//
// Streaming fix (2026-12-17, later the same day; 玩家 still got
// interrupted mid-song, e.g. INMU KING, and approved fixing the
// cause instead of restoring the old system): keeping one decoded
// song was not enough — one decoded song IS the problem. A
// 247-second stereo song decoded to Float32 PCM is ~87MB
// (59~97MB across the 22 songs), held for the whole run on top of
// everything else, which is what kept getting the page reclaimed.
// Songs now play streamed through an <audio> element fed from the
// downloaded bytes as a Blob: the browser decodes incrementally
// and only the ~4~6.6MB compressed file plus a small decode
// buffer stay in memory — roughly a fifteenth of the PCM. The
// clock no longer runs on WebAudio (see the playback section
// below for how it stays sample-honest without the old
// currentTime snap-back), and the button's 解碼中 phase became
// 準備中 (waiting for the element to be able to play). Gameplay,
// judgement windows, charts, rewards and the persistent
// on-device song cache are unchanged.
//
// 瘦身 (2026-12-17, later still; 玩家 still got interrupted right
// after starting, and approved 「照這樣瘦身」: 功能用到才載入、歌曲
// 直接串流、加紀錄確認）. Two weights remained: (1) the room itself —
// every feature executed on entry, building all 22 charts and every
// dialog's data tables before anything was opened. True code
// splitting is rejected by the build pipeline (exactly one JS
// bundle), so App.tsx lazy-loads each dialog instead: Bun inlines
// dynamic import() as a deferred module init, so a feature's code
// and data tables do not execute until first opened. The charts
// went one step further — each is a small data file fetched only
// for the song being played (rhythmChart.ts). (2) the
// song bytes: a cache-miss song used to download fully into an
// ArrayBuffer + Blob before play. It now streams straight from its
// asset URL through the <audio> element (range requests, incremental
// decode, no compressed copy held in JS memory); the bytes are
// fetched in the background after the run and stored in the same
// persistent cache, so replays stay local. Cache hits keep the Blob
// path, and a stream that fails to prepare falls back to the old
// download path once. The run record (rhythmRunLog.ts) now also
// stamps heap, KB of JS fetched so far, and the song's feed path,
// so any further reclaim shows exactly how heavy the page was.
//
// Frame-stability fix (2026-12-17, later still; 玩家： 不跳出了，
// 但掉幀嚴重、幀數跳來跳去，低幀數也可以、重點是穩定，特效關掉
// 也可以）. Direct streaming traded the reclaim for jitter: a
// cache-miss song downloaded and decoded while it played, and the
// clock slewed toward audio.currentTime every frame, so network /
// decode hiccups dragged the notes with them. The song now
// downloads completely before the playfield opens again — but as
// the compressed ~4~6.6MB Blob fed to the <audio> element, never
// as decoded PCM (that ~87MB residency is what got the page
// reclaimed; it does not come back). The 瘦身 lazy loading and
// the room-unmount trim stay. Rendering is deliberately plain
// and paced: fixed 60fps drawing, DPR capped at 1.5, stars baked
// into the stage cache, no particles / rings / additive glow, no
// per-hit forced reflow, and the playfield size is cached by
// ResizeObserver instead of read every frame. The clock anchors
// once when the element confirms playback and then only nudges
// for real drift (checked 4×/second, 15ms deadband), so
// currentTime jitter cannot wobble the notes. Deferred cache
// writes are awaited before the next run can start, so a
// background persist never overlaps the next performance.
// Charts, judgement windows, combo/FC/AP rules, rewards and the
// song list are unchanged.
//
// Stuck-receptor fix (2026-12-17, 玩家： 幾顆判定圈按到後來沒按
// 也會變恆亮）. The screenshot's fully lit pink receptor was the
// *pressed* sprite, not the 190ms hit flash: pressed was a bare
// per-lane counter incremented on pointerdown/keydown and
// decremented on pointerup/keyup, so one lost release (system
// gesture, overlay mounting mid-press, focus loss) left the
// count permanently ahead of the releases and the receptor lit
// for the rest of the song. Inputs are now tracked per source
// (pointer id / key code): a source that presses again without
// a recorded release first releases its old lane, releases are
// idempotent, pointer capture plus window-level up/cancel/blur
// listeners catch releases outside the field, and both the
// pressed fill and the hit flash carry a hard expiry deadline
// checked at draw time — so even a release the browser never
// delivers cannot keep a receptor lit. Pause / restart / quit /
// finish and a MISS on the lane also clear any residual glow.
// Tap-only charts have no holds, so the pressed fill expiring
// after ~220ms costs nothing. Judgement windows, charts,
// rewards, 60fps pacing and whole-song download are unchanged.

import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
Coins, Gem, Guitar, Pause, Play, RotateCcw, X,
} from "lucide-react";
import { api, type ApiResponse } from "./api";
import {
cachedRhythmChart,
loadRhythmChart,
type ChartNote,
type RhythmChart,
type RhythmDifficulty,
} from "./rhythmChart";
import {
fetchSongBytes,
type SongBytesResult,
type SongLoadProgress,
} from "./rhythmSongLoader";
import {
beginRhythmRun,
setRhythmRunSongSource,
updateRhythmRun,
type RhythmSongSource,
} from "./rhythmRunLog";
import { stopVoice } from "./voice";
import seisyunAudio from "./assets/song-seisyun-complex.mp3";
import chiisanaUmiAudio from "./assets/song-chiisana-umi.mp3";
import guitarToKodokuAudio from "./assets/song-guitar-to-kodoku.mp3";
import naniGaWaruiAudio from "./assets/song-nani-ga-warui.mp3";
import anoBandAudio from "./assets/song-ano-band.mp3";
import hitoribocchiTokyoAudio from "./assets/song-hitoribocchi-tokyo.mp3";
import seizaNiNaretaraAudio from "./assets/song-seiza-ni-naretara.mp3";
import distortionAudio from "./assets/song-distortion.mp3";
import himitsuKichiAudio from "./assets/song-himitsu-kichi.mp3";
import clamorAudio from "./assets/song-clamor.mp3";
import reminiscenceAudio from "./assets/song-reminiscence.mp3";
import loveSongAudio from "./assets/song-love-song.mp3";
import wasureteYaranaiAudio from "./assets/song-wasurete-yaranai.mp3";
import korogaruIwaAudio from "./assets/song-korogaru-iwa.mp3";
import inmuKingAudio from "./assets/song-inmu-king.mp3";
import strayInChaosAudio from "./assets/song-stray-in-chaos.mp3";
import jumpAroundAudio from "./assets/song-jump-around.mp3";
import justAwakeAudio from "./assets/song-just-awake.mp3";
import letMeHearAudio from "./assets/song-let-me-hear.mp3";
import faintAudio from "./assets/song-faint.mp3";
import numbAudio from "./assets/song-numb.mp3";
import newDivideAudio from "./assets/song-new-divide.mp3";
import ratatataAudio from "./assets/song-ratatata.mp3";
import paPaYaAudio from "./assets/song-pa-pa-ya.mp3";
import megitsuneAudio from "./assets/song-megitsune.mp3";
import roadOfResistanceAudio from "./assets/song-road-of-resistance.mp3";
import headbangAudio from "./assets/song-headbangeeeeerrrrr.mp3";
import distortionBmAudio from "./assets/song-distortion-bm.mp3";
import lightAndDarknessAudio from "./assets/song-light-and-darkness.mp3";
import bokuraWaImaAudio from "./assets/song-bokura-wa-ima.mp3";
import cutiePantherAudio from "./assets/song-cutie-panther.mp3";
import wonderfulRushAudio from "./assets/song-wonderful-rush.mp3";
import bokuraNoLiveAudio from "./assets/song-bokura-no-live.mp3";
import heavenAudio from "./assets/song-heaven.mp3";
import snowHalationAudio from "./assets/song-snow-halation.mp3";
import kaibutsuAudio from "./assets/song-kaibutsu.mp3";
import shukufukuAudio from "./assets/song-shukufuku.mp3";
import gunjouAudio from "./assets/song-gunjou.mp3";
import sangenshokuAudio from "./assets/song-sangenshoku.mp3";
import yuushaAudio from "./assets/song-yuusha.mp3";
import tabunAudio from "./assets/song-tabun.mp3";
import undeadAudio from "./assets/song-undead.mp3";
import idolAudio from "./assets/song-idol.mp3";
import yureiTokyoAudio from "./assets/song-yurei-tokyo.mp3";
import hitenAudio from "./assets/song-hiten.mp3";
import noushouAudio from "./assets/song-noushou.mp3";
import taiyoukeiDiscoAudio from "./assets/song-taiyoukei-disco.mp3";
import sunaNoWakuseiAudio from "./assets/song-suna-no-wakusei.mp3";
import senbonzakuraAudio from "./assets/song-senbonzakura.mp3";
import alienAlienAudio from "./assets/song-alien-alien.mp3";
import rokiAudio from "./assets/song-roki.mp3";
import charlesAudio from "./assets/song-charles.mp3";
import ghostRuleAudio from "./assets/song-ghost-rule.mp3";
import genjouDestructionAudio from "./assets/song-genjou-destruction.mp3";
import shintakaraAudio from "./assets/song-shintakara.mp3";
import unravelAudio from "./assets/song-unravel.mp3";
import zenzenzenseAudio from "./assets/song-zenzenzense.mp3";
import yuureisensenAudio from "./assets/song-yuureisensen.mp3";
import iiiAudio from "./assets/song-iii.mp3";
import ahoyAudio from "./assets/song-ahoy.mp3";
import bishoujoMuzaiAudio from "./assets/song-bishoujo-muzai.mp3";
import unisonAudio from "./assets/song-unison.mp3";

// Audio file per song id (server/src/rhythm.ts catalog order:
// 青春情結 plus the 13 songs 玩家 supplied 2026-12-15, then
// INMU KING, the four Las Vegas songs and the three 聯合公園
// songs).
const SONG_AUDIO: Record<string, string> = {
  seisyun_complex: seisyunAudio,
  chiisana_umi: chiisanaUmiAudio,
  guitar_to_kodoku: guitarToKodokuAudio,
  nani_ga_warui: naniGaWaruiAudio,
  ano_band: anoBandAudio,
  hitoribocchi_tokyo: hitoribocchiTokyoAudio,
  seiza_ni_naretara: seizaNiNaretaraAudio,
  distortion: distortionAudio,
  himitsu_kichi: himitsuKichiAudio,
  clamor: clamorAudio,
  reminiscence: reminiscenceAudio,
  love_song: loveSongAudio,
  wasurete_yaranai: wasureteYaranaiAudio,
  korogaru_iwa: korogaruIwaAudio,
  inmu_king: inmuKingAudio,
  stray_in_chaos: strayInChaosAudio,
  jump_around: jumpAroundAudio,
  just_awake: justAwakeAudio,
  let_me_hear: letMeHearAudio,
  faint: faintAudio,
  numb: numbAudio,
  new_divide: newDivideAudio,
  ratatata: ratatataAudio,
  pa_pa_ya: paPaYaAudio,
  megitsune: megitsuneAudio,
  road_of_resistance: roadOfResistanceAudio,
  headbangeeeeerrrrr: headbangAudio,
  distortion_bm: distortionBmAudio,
  light_and_darkness: lightAndDarknessAudio,
  bokura_wa_ima: bokuraWaImaAudio,
  cutie_panther: cutiePantherAudio,
  wonderful_rush: wonderfulRushAudio,
  bokura_no_live: bokuraNoLiveAudio,
  heaven: heavenAudio,
  snow_halation: snowHalationAudio,
  kaibutsu: kaibutsuAudio,
  shukufuku: shukufukuAudio,
  gunjou: gunjouAudio,
  sangenshoku: sangenshokuAudio,
  yuusha: yuushaAudio,
  tabun: tabunAudio,
  undead: undeadAudio,
  idol: idolAudio,
  yurei_tokyo: yureiTokyoAudio,
  hiten: hitenAudio,
  noushou: noushouAudio,
  taiyoukei_disco: taiyoukeiDiscoAudio,
  suna_no_wakusei: sunaNoWakuseiAudio,
  senbonzakura: senbonzakuraAudio,
  alien_alien: alienAlienAudio,
  roki: rokiAudio,
  charles: charlesAudio,
  ghost_rule: ghostRuleAudio,
  genjou_destruction: genjouDestructionAudio,
  shintakara: shintakaraAudio,
  unravel: unravelAudio,
  zenzenzense: zenzenzenseAudio,
  yuureisensen: yuureisensenAudio,
  iii: iiiAudio,
  ahoy: ahoyAudio,
  bishoujo_muzai: bishoujoMuzaiAudio,
  unison: unisonAudio,
};

type Room = ApiResponse<typeof api, "getRoom">;
type Song = Room["rhythm"]["songs"][number];
type RhythmResult = NonNullable<Room["rhythmResult"]>;

const PERFECT_SEC = 0.07;
const GOOD_SEC = 0.15;
// Fall speed doubled 2026-12-15 at 玩家's request （譜面下落速度
// 調快成現在的兩倍）: approach time halved from 1.45s to 0.725s,
// so notes (and the beat lines travelling with them) cross the
// playfield in half the time. Judgement windows are unchanged.
const APPROACH_SEC = 0.725; // expert fall speed ×2
// No countdown numbers: just enough lead-in for the first note
// (t≈0.43s) to appear and fall before the music starts.
const LEAD_IN_MS = 650;
// Phone speaker pipelines delay the heard beat behind the file
// position by a few tens of ms; shifting the whole clock by this
// much keeps taps on the heard beat inside PERFECT on both phones
// (where it corrects a real delay) and desktop (where ±70ms still
// covers it).
const OUTPUT_LATENCY_SEC = 0.045;
// Distance from the playfield's bottom edge to the judgement line:
// the four receptors live here now that the D F J K key row is gone
// (2026-12-15, the song list already explains the keys), with room
// below the circles for thumbs.
const JUDGE_Y_FROM_BOTTOM = 78;
const LANE_COLORS = ["#e58bb1", "#e8a33d", "#6f9fd8", "#e5484d"];
const KEY_TO_LANE: Record<string, number> = {
  d: 0, f: 1, j: 2, k: 3,
  arrowleft: 0, arrowdown: 1, arrowup: 2, arrowright: 3,
};
// Deterministic starfield for the stage backdrop, baked into the
// stage cache (2026-12-17 frame-stability fix: no per-frame
// twinkle pass).
const STARS = Array.from({ length: 70 }, (_, i) => ({
  x: ((i * 137.5) % 100) / 100,
  y: ((i * 89.3 + 17) % 100) / 100,
  r: 0.6 + ((i * 53) % 10) / 7,
  alpha: 0.10 + ((i * 29) % 10) / 55,
}));
// Fixed draw pacing (2026-12-17 frame-stability fix; first paced
// at 30fps, then 玩家 played it and asked for 60fps): the canvas
// redraws at a steady 60fps on 60Hz and 120Hz screens alike
// instead of chasing the refresh rate and dropping unevenly.
// Judgement, miss sweep and input still run every animation
// frame / event, so timing is exact — only the picture is paced.
const DRAW_INTERVAL_MS = 1000 / 60;
// A frame arriving a hair before its slot still draws (rAF
// timestamps jitter around vsync); without this tolerance a 60Hz
// screen would miss alternate slots and halve to 30fps.
const DRAW_EPSILON_MS = 4;
// Receptor highlight lifetimes (stuck-receptor fix): the hit
// flash ring and the pressed fill both expire on a hard
// performance.now() deadline checked every draw, independent of
// pointerup/keyup delivery, so a lost release can never leave
// a receptor lit. Taps only — no hold notes — so expiring the
// pressed fill while a finger happens to rest on the lane is
// harmless; the next press re-lights it.
const RECEPTOR_FLASH_MS = 190;
const RECEPTOR_PRESSED_MS = 220;
// Canvas resolution cap (was 2): at phone size DPR 1.5 is ~44%
// fewer pixels to fill every draw, with no visible softness on
// the flat shapes the playfield uses.
const MAX_CANVAS_DPR = 1.5;

type Judge = "perfect" | "good" | "miss";
type Timing = "FAST" | "SLOW" | null;
type RuntimeNote = ChartNote & {
  status: "pending" | "hit" | "miss";
  judge: Judge | null;
  timing: Timing;
};
type Counts = { perfect: number; good: number; miss: number; maxCombo: number };

const JUDGE_STYLE: Record<Judge, { text: string; color: string }> = {
  perfect: { text: "PERFECT", color: "#ffd98a" },
  good: { text: "GOOD", color: "#7ee2b8" },
  miss: { text: "MISS", color: "#9aa3b2" },
};

// Bright tambourine （鈴鼓） jingle on a successful hit
// (2026-12-15, 玩家's request: 清脆的鈴鼓聲音且大聲點 — replacing
// the low bass thump from earlier the same day). Synthesized live
// so there is no extra audio file: a band-passed noise shake plus
// inharmonic metal partials for the jingles, a faint skin tap
// underneath for body, all through a compressor so it can sit loud
// over the song without clipping. PERFECT rings brighter and
// longer than GOOD; each lane detunes the jingles slightly.
// Governed by the room's master 語音 switch like every other
// sound effect.
let hitCtx: AudioContext | null = null;
let hitBus: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let lastHitSoundAt = 0;

function hitAudioCtx(): AudioContext | null {
  try {
    if (localStorage.getItem("kita-voice") === "off") return null;
  } catch {
    // Storage unavailable: default on, same as the voice switch.
  }
  try {
    if (!hitCtx) {
      const AC = window.AudioContext
        ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      hitCtx = new AC();
      // Loud but glued: hits stack over a full-band song, so a
      // gentle compressor keeps peaks in check.
      const comp = hitCtx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.002;
      comp.release.value = 0.12;
      comp.connect(hitCtx.destination);
      hitBus = hitCtx.createGain();
      hitBus.gain.value = 0.95;
      hitBus.connect(comp);
      const len = Math.floor(hitCtx.sampleRate * 0.35);
      noiseBuffer = hitCtx.createBuffer(1, len, hitCtx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (hitCtx.state === "suspended") void hitCtx.resume();
    return hitCtx;
  } catch {
    return null;
  }
}

/** Call from the 演奏 tap so the context is unlocked by the gesture. */
function primeHitAudio(): void {
  hitAudioCtx();
}

// Song playback (2026-12-17 streaming fix, then frame-stability
// fix; see the header notes): one shared <audio> element decodes
// incrementally from a Blob — the whole song is never decoded
// into PCM, so a run holds the compressed ~4~6.6MB file plus a
// small decode buffer instead of 59~97MB of Float32 samples.
// The complete compressed file is in hand before the playfield
// opens, from the on-device cache when present (Cache Storage →
// IndexedDB, 5 songs / 32MB LRU — rhythmSongLoader.ts) or a full
// download with percent on the button when not. Nothing is
// fetched or decoded from the network while a run is playing:
// the 瘦身 direct-streaming path was removed because download /
// decode jitter during play made the frame rate lurch.
// Songs still load strictly on demand: opening the list requests no
// audio at all (the old first-song preload stole bandwidth from
// whichever song was actually tapped and doubled the wait — removed
// 2026-12-15). Tapping 演奏 loads just that song and the run starts
// the moment it can play — the playfield never opens on a
// half-loaded song, which is what caused the original lag. Only
// the current song stays prepared (released before a different
// song loads), so replaying the same song starts instantly and
// switching songs never holds two files.
interface PreparedSong {
  songId: string;
  audio: HTMLAudioElement;
  /** Blob URL of the complete compressed file (cache or download). */
  objectUrl: string;
  durationSec: number;
  source: RhythmSongSource;
}
let preparedSong: PreparedSong | null = null;
// The one element every song plays through. Reusing it means the
// 演奏 tap can prime this exact element (autoplay unlock) before
// the bytes arrive, and no second element ever holds a song.
let songElement: HTMLAudioElement | null = null;
// Songs whose last bytes failed to prepare (unplayable): the next
// attempt refetches with cache:"reload" instead of trusting any
// cache.
const prepareFailedSongs = new Set<string>();
// Persistent-cache writes waiting for the current run to end
// (see loadSongViaDownload). Flushed on game unmount and dialog
// close; best-effort, failures are swallowed by design. The
// flush is a chain the next run AWAITS before it may start
// (2026-12-17 frame-stability fix): a multi-MB Cache Storage /
// IndexedDB write must never overlap the next performance, not
// even an instant same-song replay from the result screen.
const pendingPersists: (() => Promise<void>)[] = [];
let persistChain: Promise<void> = Promise.resolve();
let persistWorkPending = false;
let persistGeneration = 0;
function flushPendingPersists(): Promise<void> {
  const jobs = pendingPersists.splice(0);
  if (jobs.length > 0) {
    const generation = ++persistGeneration;
    persistWorkPending = true;
    persistChain = persistChain.then(async () => {
      try {
        for (const persist of jobs) {
          await persist().catch(() => undefined);
        }
      } finally {
        if (generation === persistGeneration && pendingPersists.length === 0) {
          persistWorkPending = false;
        }
      }
    });
  }
  return persistChain;
}
function hasPendingPersistWork(): boolean {
  return persistWorkPending || pendingPersists.length > 0;
}
/** Flush queued cache writes and wait for every one to settle. */
function waitForPendingPersists(): Promise<void> {
  return flushPendingPersists();
}

interface SongLoadEntry {
  controller: AbortController;
  listeners: Set<(progress: SongLoadProgress) => void>;
  lastProgress: SongLoadProgress | null;
  promise: Promise<PreparedSong>;
}
const songLoads = new Map<string, SongLoadEntry>();

function getSongElement(): HTMLAudioElement {
  if (!songElement) {
    songElement = new Audio();
    songElement.preload = "auto";
  }
  return songElement;
}

function cachedPreparedSong(songId: string): PreparedSong | null {
  return preparedSong?.songId === songId ? preparedSong : null;
}

/**
 * Release the prepared song unless it is the kept one: pause the
 * element, drop its source and revoke the Blob URL so the
 * compressed file is freed before the next song downloads.
 */
function releasePreparedSong(keepSongId?: string): void {
  if (!preparedSong || preparedSong.songId === keepSongId) return;
  const { audio, objectUrl } = preparedSong;
  preparedSong = null;
  try {
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  } catch {
    // Element already torn down; revoking below is what matters.
  }
  if (objectUrl) URL.revokeObjectURL(objectUrl);
}

function rememberPreparedSong(prepared: PreparedSong): void {
  releasePreparedSong(prepared.songId);
  preparedSong = prepared;
}

/** Let the button paint 準備中 before preparation begins. */
function paintTick(): Promise<void> {
  return Promise.race([
    new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
    new Promise<void>((resolve) => setTimeout(resolve, 50)),
  ]);
}

const PREPARE_TIMEOUT_MS = 15_000;

/**
 * Hand the downloaded bytes to the shared element as a Blob and
 * wait until it can actually play (canplay). The Blob is fully
 * local, so canplay is enough — streaming decode from memory
 * does not stall the way a network stream can, and waiting for
 * canplaythrough would only delay the start. An error event, a
 * bogus duration or a timeout rejects, which the caller treats
 * like the old decode failure (corrupt persistent copy → refetch
 * once). Nothing here decodes the whole song.
 */
async function prepareSongBytes(
  songId: string,
  result: SongBytesResult,
  report: (progress: SongLoadProgress) => void,
  signal: AbortSignal,
): Promise<PreparedSong> {
  report({ phase: "preparing" });
  await paintTick();
  const audio = getSongElement();
  const blob = new Blob([result.bytes], {
    type: result.contentType || "audio/mpeg",
  });
  const objectUrl = URL.createObjectURL(blob);
  try {
    const durationSec = await new Promise<number>((resolve, reject) => {
      let settled = false;
      const cleanup = () => {
        clearTimeout(timer);
        audio.removeEventListener("canplay", onCanPlay);
        audio.removeEventListener("error", onError);
        signal.removeEventListener("abort", onAbort);
      };
      const finish = (fn: () => void) => {
        if (settled) return;
        settled = true;
        cleanup();
        fn();
      };
      const onCanPlay = () => {
        const duration = audio.duration;
        if (Number.isFinite(duration) && duration > 1) {
          finish(() => resolve(duration));
        } else if (!Number.isFinite(duration)) {
          // Some browsers report Infinity until they have scanned
          // the file; the chart knows the length, and canplay
          // already proves the bytes play.
          finish(() => resolve(0));
        }
        // A finite duration of ~0 is a corrupt file: keep waiting
        // for the error event / timeout to reject it.
      };
      const onError = () =>
        finish(() => reject(new Error("song prepare failed")));
      const onAbort = () =>
        finish(() =>
          reject(
            signal.reason instanceof Error
              ? signal.reason
              : new Error("song load aborted"),
          ),
        );
      const timer = setTimeout(
        () => finish(() => reject(new Error("song prepare timed out"))),
        PREPARE_TIMEOUT_MS,
      );
      audio.addEventListener("canplay", onCanPlay);
      audio.addEventListener("error", onError);
      signal.addEventListener("abort", onAbort, { once: true });
      audio.pause();
      audio.muted = false;
      audio.volume = 1;
      audio.playbackRate = 1;
      audio.src = objectUrl;
      audio.load();
      if (signal.aborted) onAbort();
    });
    return {
      songId,
      audio,
      objectUrl,
      durationSec,
      source: result.source === "network" ? "download" : "cache",
    };
  } catch (err) {
    try {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    } catch {
      // See releasePreparedSong.
    }
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

/**
 * The one loading path (2026-12-17 frame-stability fix): get the
 * complete compressed bytes first — on-device cache hit, or a
 * full download with percent on the button — prepare them as a
 * Blob, and only then open the playfield. Nothing downloads
 * while a run plays. A previous attempt that failed to prepare
 * at all (prepareFailedSongs) refetches past every cache.
 */
async function loadSongViaDownload(
  songId: string,
  url: string,
  currentUrls: string[],
  report: (progress: SongLoadProgress) => void,
  signal: AbortSignal,
  forceReload: boolean,
): Promise<PreparedSong> {
  let result = await fetchSongBytes(url, {
    currentUrls,
    onProgress: report,
    signal,
    forceReload,
  });
  let prepared: PreparedSong;
  try {
    prepared = await prepareSongBytes(songId, result, report, signal);
  } catch (prepareError) {
    if (signal.aborted) throw prepareError;
    if (result.source === "network" || forceReload) {
      prepareFailedSongs.add(songId);
      throw prepareError;
    }
    // A persistent copy that no longer plays is corrupt: delete
    // it and refetch once past every cache, then prepare that.
    await result.invalidate().catch(() => undefined);
    result = await fetchSongBytes(url, {
      currentUrls,
      onProgress: report,
      signal,
      forceReload: true,
    });
    try {
      prepared = await prepareSongBytes(songId, result, report, signal);
    } catch (retryError) {
      if (!signal.aborted) prepareFailedSongs.add(songId);
      throw retryError;
    }
  }
  // Persist later, not now (2026-12-17 lag fix): the run starts
  // the moment this resolves, and a multi-MB Cache Storage /
  // IndexedDB write under gameplay competed for the main thread
  // and storage I/O. The write is queued, flushed when the run
  // ends (game unmount / dialog close), and awaited before the
  // next run may start (frame-stability fix).
  if (result.persist) pendingPersists.push(result.persist);
  return prepared;
}

async function loadSongInternal(
  songId: string,
  entry: SongLoadEntry,
): Promise<PreparedSong> {
  const url = SONG_AUDIO[songId];
  if (!url) throw new Error("song unavailable");
  const report = (progress: SongLoadProgress) => {
    entry.lastProgress = progress;
    for (const listener of entry.listeners) {
      try {
        listener(progress);
      } catch {
        // Progress display must never break loading.
      }
    }
  };
  const currentUrls = Object.values(SONG_AUDIO);
  const signal = entry.controller.signal;
  // A previous run's deferred cache write settles before this
  // song loads, so storage I/O never overlaps a performance
  // (2026-12-17 frame-stability fix). The button shows 載入中…
  // meanwhile; closing the dialog aborts the wait.
  if (hasPendingPersistWork()) {
    report({ phase: "loading", percent: null });
    await Promise.race([
      waitForPendingPersists(),
      new Promise<never>((_, reject) => {
        if (signal.aborted) {
          reject(signal.reason instanceof Error ? signal.reason : new Error("song load aborted"));
        } else {
          signal.addEventListener(
            "abort",
            () => reject(signal.reason instanceof Error ? signal.reason : new Error("song load aborted")),
            { once: true },
          );
        }
      }),
    ]);
  }
  const prepared = await loadSongViaDownload(
    songId, url, currentUrls, report, signal,
    prepareFailedSongs.has(songId),
  );
  prepareFailedSongs.delete(songId);
  rememberPreparedSong(prepared);
  setRhythmRunSongSource(prepared.source);
  return prepared;
}
/**
 * Load + prepare one song (deduped, only the current song kept),
 * reporting download percent / preparing to the caller. The
 * caller's signal aborts the download (dialog closed mid-load).
 */
function loadSong(
  songId: string,
  onProgress?: (progress: SongLoadProgress) => void,
  signal?: AbortSignal,
): Promise<PreparedSong> {
  const cached = cachedPreparedSong(songId);
  if (cached) return Promise.resolve(cached);
  // Only the current song stays prepared: release the previous
  // song now, before this one's bytes arrive.
  releasePreparedSong();
  let entry = songLoads.get(songId);
  if (!entry) {
    entry = {
      controller: new AbortController(),
      listeners: new Set(),
      lastProgress: null,
      // Replaced immediately below, before any caller can await it.
      promise: Promise.resolve(undefined as unknown as PreparedSong),
    };
    songLoads.set(songId, entry);
    const created = entry;
    created.promise = loadSongInternal(songId, created).finally(() => {
      if (songLoads.get(songId) === created) songLoads.delete(songId);
    });
  }
  if (onProgress) {
    entry.listeners.add(onProgress);
    if (entry.lastProgress) {
      try {
        onProgress(entry.lastProgress);
      } catch {
        // See report() above.
      }
    }
  }
  if (signal) {
    const controller = entry.controller;
    if (signal.aborted) controller.abort(signal.reason);
    else {
      signal.addEventListener("abort", () => controller.abort(signal.reason), {
        once: true,
      });
    }
  }
  return entry.promise;
}

// A few ms of silence, played at volume 0 from the 演奏 tap to
// unlock this exact element for the real play() that follows the
// download (which can outlast the tap's transient activation on
// a slow first download). Guarded so a late prime completion can
// never pause or clear a song that has since been loaded.
const SILENT_PRIME_SRC =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

/** Call from the 演奏 tap so the song element is unlocked by the gesture. */
function primeSongAudio(): void {
  const audio = getSongElement();
  // A prepared song is already unlocked / about to play for real.
  if (preparedSong) return;
  if (audio.src && !audio.src.startsWith("data:")) return;
  try {
    audio.volume = 0;
    if (!audio.src) audio.src = SILENT_PRIME_SRC;
    void audio
      .play()
      .then(() => {
        if (audio.src.startsWith("data:")) {
          audio.pause();
          audio.removeAttribute("src");
          audio.load();
          audio.volume = 1;
        }
      })
      .catch(() => {
        if (audio.src.startsWith("data:")) audio.volume = 1;
      });
  } catch {
    // Priming is best-effort; the need-tap overlay covers a
    // refused play() at run start.
  }
}

function playHitSound(j: Judge, lane: number): void {
  const ctx = hitAudioCtx();
  if (!ctx || !hitBus || !noiseBuffer) return;
  const nowMs = performance.now();
  // Double notes land together: one shake, not two stacked.
  if (nowMs - lastHitSoundAt < 28) return;
  lastHitSoundAt = nowMs;
  const t0 = ctx.currentTime;
  const laneScale = [1, 1.05, 1.1, 1.16][lane] ?? 1;
  const perfect = j === "perfect";
  const bright = perfect ? 1.07 : 1;
  const decay = perfect ? 0.19 : 0.14;

  // Jingle shake: white noise through a high band-pass — the main
  // body of the tambourine sound, with a fast double-bounce
  // envelope (the jingles clatter twice per shake).
  const shake = ctx.createBufferSource();
  shake.buffer = noiseBuffer;
  shake.playbackRate.value = laneScale;
  const shakeFilter = ctx.createBiquadFilter();
  shakeFilter.type = "bandpass";
  shakeFilter.frequency.value = 6800 * bright;
  shakeFilter.Q.value = 0.8;
  const shakeGain = ctx.createGain();
  const peak = perfect ? 0.85 : 0.62;
  shakeGain.gain.setValueAtTime(0, t0);
  shakeGain.gain.linearRampToValueAtTime(peak, t0 + 0.003);
  shakeGain.gain.exponentialRampToValueAtTime(peak * 0.38, t0 + 0.045);
  shakeGain.gain.linearRampToValueAtTime(peak * 0.55, t0 + 0.06);
  shakeGain.gain.exponentialRampToValueAtTime(0.001, t0 + decay);
  shake.connect(shakeFilter).connect(shakeGain).connect(hitBus);
  shake.start(t0, Math.random() * 0.1);
  shake.stop(t0 + decay + 0.02);

  // Top sizzle: a shorter high-passed layer so the hit sparkles
  // above the guitars.
  const sizzle = ctx.createBufferSource();
  sizzle.buffer = noiseBuffer;
  const sizzleFilter = ctx.createBiquadFilter();
  sizzleFilter.type = "highpass";
  sizzleFilter.frequency.value = 9500 * bright;
  const sizzleGain = ctx.createGain();
  sizzleGain.gain.setValueAtTime(perfect ? 0.4 : 0.28, t0);
  sizzleGain.gain.exponentialRampToValueAtTime(0.001, t0 + (perfect ? 0.09 : 0.065));
  sizzle.connect(sizzleFilter).connect(sizzleGain).connect(hitBus);
  sizzle.start(t0, Math.random() * 0.1);
  sizzle.stop(t0 + 0.12);

  // Metal jingle partials: inharmonic sine pings, detuned per lane.
  const partials: [number, number, number][] = [
    [5230, perfect ? 0.11 : 0.08, 0.13],
    [7140, perfect ? 0.085 : 0.06, 0.11],
    [9380, perfect ? 0.06 : 0.042, 0.09],
    [12450, perfect ? 0.04 : 0.028, 0.07],
  ];
  for (const [freq, amp, len] of partials) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq * laneScale * bright;
    gain.gain.setValueAtTime(amp, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + len);
    osc.connect(gain).connect(hitBus);
    osc.start(t0);
    osc.stop(t0 + len + 0.02);
  }

  // Faint skin tap underneath so the shake has a body on a phone
  // speaker, kept well below the jingles.
  const skin = ctx.createOscillator();
  const skinGain = ctx.createGain();
  skin.type = "sine";
  skin.frequency.setValueAtTime(210 * laneScale, t0);
  skin.frequency.exponentialRampToValueAtTime(120 * laneScale, t0 + 0.05);
  skinGain.gain.setValueAtTime(perfect ? 0.12 : 0.09, t0);
  skinGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.06);
  skin.connect(skinGain).connect(hitBus);
  skin.start(t0);
  skin.stop(t0 + 0.08);
}

export function RhythmDialog({
  data,
  onClose,
  onTrimChange,
}: {
  data: Room;
  onClose: () => void;
  /**
   * Memory trim (2026-12-17): true while a song is loading or
   * playing, so App can unmount the room underneath and hand its
   * decoded images back before the song loads. Called
   * synchronously from the 演奏 tap, then kept in sync by effect.
   */
  onTrimChange: (active: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [phase, setPhase] = useState<"list" | "playing" | "result">("list");
  const [runId, setRunId] = useState(0);
  const [result, setResult] = useState<RhythmResult | null>(null);
  const [localCounts, setLocalCounts] = useState<Counts | null>(null);
  const [saveError, setSaveError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Difficulty （普通 ~100/minute / 困難 ~250/minute, 2026-12-18):
  // remembered on-device, defaulting to 困難. runDifficulty is the difficulty of the run being
  // loaded/played/settled, pinned at 演奏 so settlement and 再來
  // 一次 always match the chart actually played.
  const [difficulty, setDifficultyState] = useState<RhythmDifficulty>(() => {
    try {
      return localStorage.getItem("kita-rhythm-difficulty-v1") === "normal"
        ? "normal"
        : "hard";
    } catch {
      return "hard";
    }
  });
  const [runDifficulty, setRunDifficulty] =
    useState<RhythmDifficulty>("hard");
  const setDifficulty = (next: RhythmDifficulty) => {
    setDifficultyState(next);
    try {
      localStorage.setItem("kita-rhythm-difficulty-v1", next);
    } catch {
      // Storage unavailable: the switch still works this visit.
    }
  };
  // The one song currently loading (percent null = 載入中…,
  // preparing = 準備中）; while set, every 演奏 button is disabled
  // so downloads never compete for bandwidth.
  const [loadState, setLoadState] = useState<{
    id: string;
    percent: number | null;
    preparing: boolean;
  } | null>(null);
  const loadingId = loadState?.id ?? null;
  const [loadErrorId, setLoadErrorId] = useState<string | null>(null);
  // Load token: bumped on every start and on unmount, so a load
  // that finishes after the dialog closed can never start a run.
  const loadTokenRef = useRef(0);
  const mountedRef = useRef(true);
  const activeLoadRef = useRef<AbortController | null>(null);
  const loadStateRef = useRef(loadState);
  loadStateRef.current = loadState;
  const song: Song | undefined =
    data.rhythm.songs.find((s) => s.id === selectedId) ?? data.rhythm.songs[0];
  // The selected song's chart, fetched as its own small data file
  // when 演奏 is tapped (2026-12-17 瘦身 — see rhythmChart.ts);
  // only the current song's chart is ever built.
  const [loadedChart, setLoadedChart] = useState<{
    songId: string;
    difficulty: RhythmDifficulty;
    chart: RhythmChart;
  } | null>(null);
  const chart: RhythmChart | undefined =
    song &&
    loadedChart?.songId === song.id &&
    loadedChart.difficulty === runDifficulty
      ? loadedChart.chart
      : song
        ? (cachedRhythmChart(song.id, runDifficulty) ?? undefined)
        : undefined;
  const prepared = song ? cachedPreparedSong(song.id) : null;
  const memoryTrimActive = phase === "playing" || loadState !== null;

  // Keep App's room-unmount in sync with loading/playing. The
  // 演奏 tap also calls onTrimChange(true) synchronously so the
  // room is gone before the download/decode starts, not a render
  // later; this effect covers the exits (list / result / error).
  useEffect(() => {
    onTrimChange(memoryTrimActive);
  }, [memoryTrimActive, onTrimChange]);

  useEffect(() => {
    mountedRef.current = true;
    // Opening the list loads no audio: songs fetch on tap only.
    stopVoice();
    return () => {
      mountedRef.current = false;
      loadTokenRef.current += 1;
      activeLoadRef.current?.abort();
      activeLoadRef.current = null;
      // Closed mid-load: that run ended by choice, not by reclaim.
      if (loadStateRef.current) updateRhythmRun("quit");
      onTrimChange(false);
      flushPendingPersists();
    };
    // onTrimChange is stable (App useCallback); mount-only cleanup.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finish = useMutation({
    mutationFn: (counts: Counts) =>
      api.finishRhythm({
        songId: song?.id ?? "seisyun_complex",
        difficulty: runDifficulty,
        perfect: counts.perfect,
        good: counts.good,
        miss: counts.miss,
        maxCombo: counts.maxCombo,
      }),
    onSuccess: (next) => {
      queryClient.setQueryData(["room"], next);
      setResult(next.rhythmResult);
      setSaveError("");
    },
    onError: () => setSaveError("結算儲存失敗，獎勵還沒入帳，再按一次儲存試試。"),
  });

  const startRun = (target: Song, diff: RhythmDifficulty = difficulty) => {
    if (loadingId !== null) return;
    primeHitAudio();
    primeSongAudio();
    // Memory trim first, synchronously: App unmounts the room
    // underneath (scene/outfit/tab images) and the previous song
    // is released, both before this song's bytes arrive.
    onTrimChange(true);
    releasePreparedSong(target.id);
    const token = ++loadTokenRef.current;
    setSelectedId(target.id);
    setRunDifficulty(diff);
    setResult(null);
    setLocalCounts(null);
    setSaveError("");
    setLoadErrorId(null);
    const keptChart = cachedRhythmChart(target.id, diff);
    // Instant replay only when no deferred cache write from the
    // previous run is still settling (frame-stability fix);
    // otherwise the async path below waits for it first.
    if (cachedPreparedSong(target.id) && keptChart && !hasPendingPersistWork()) {
      setLoadedChart({ songId: target.id, difficulty: diff, chart: keptChart });
      setRunId((v) => v + 1);
      setPhase("playing");
      return;
    }
    // Not ready yet: load just this song completely before play
    // （載入中… percent while downloading, then 準備中 on its
    // button) and its chart file in parallel, then start the run
    // as soon as both are ready. An already-prepared song only
    // waits out any deferred cache write from the previous run.
    beginRhythmRun(target, "loading");
    const controller = new AbortController();
    activeLoadRef.current = controller;
    setLoadState({ id: target.id, percent: null, preparing: false });
    Promise.all([
      cachedPreparedSong(target.id)
        ? waitForPendingPersists()
        : loadSong(
            target.id,
            (progress) => {
              if (!mountedRef.current || loadTokenRef.current !== token) return;
              setLoadState({
                id: target.id,
                percent: progress.phase === "loading" ? progress.percent : null,
                preparing: progress.phase === "preparing",
              });
            },
            controller.signal,
          ),
      loadRhythmChart(target.id, diff),
    ])
      .then(([, loaded]) => {
        if (!mountedRef.current || loadTokenRef.current !== token) return;
        if (activeLoadRef.current === controller) activeLoadRef.current = null;
        setLoadedChart({ songId: target.id, difficulty: diff, chart: loaded });
        setLoadState(null);
        setRunId((v) => v + 1);
        setPhase("playing");
      })
      .catch(() => {
        if (!mountedRef.current || loadTokenRef.current !== token) return;
        if (activeLoadRef.current === controller) activeLoadRef.current = null;
        updateRhythmRun("load-error");
        setLoadState(null);
        setLoadErrorId(target.id);
      });
  };

  if (phase === "playing" && song && chart && prepared) {
    return (
      <RhythmGame
        key={runId}
        song={song}
        chart={chart}
        prepared={prepared}
        onQuit={() => setPhase("list")}
        onFinish={(counts) => {
          setLocalCounts(counts);
          setPhase("result");
          finish.mutate(counts);
        }}
      />
    );
  }

  if (phase === "result" && song && localCounts) {
    const fc = localCounts.miss === 0;
    const ap = fc && localCounts.good === 0;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#12081f]/95 p-4">
        <div className="rhythm-result-in w-full max-w-md rounded-[28px] bg-gradient-to-b from-[#2e1750] via-[#1d0d38] to-[#140826] p-6 text-center text-white shadow-[0_24px_70px_rgba(0,0,0,0.65)] ring-1 ring-white/20">
          <p className="text-sm font-black tracking-[0.2em] text-white/60">
            {song.title}・{song.band}・{runDifficulty === "normal" ? "普通" : "困難"}
          </p>
          {ap ? (
            <p className="mt-3 bg-gradient-to-r from-[#ff8fa3] via-[#ffd98a] to-[#ff8fa3] bg-clip-text text-[42px] font-black leading-none tracking-wide text-transparent drop-shadow-[0_0_18px_rgba(255,180,90,0.45)]">
              ALL PERFECT
            </p>
          ) : fc ? (
            <p className="mt-3 text-[42px] font-black leading-none tracking-wide text-[#5eeaa0] drop-shadow-[0_0_18px_rgba(60,230,150,0.45)]">
              FULL COMBO
            </p>
          ) : (
            <p className="mt-3 text-[42px] font-black leading-none tracking-wide drop-shadow-[0_0_14px_rgba(255,255,255,0.35)]">
              CLEAR
            </p>
          )}
          <p className="mt-4 text-lg font-black tabular-nums">
            MAX COMBO{" "}
            <span className="text-[28px] text-[#ffd98a]">{localCounts.maxCombo}</span>
          </p>
          <div className="mx-auto mt-4 grid max-w-xs grid-cols-3 gap-2 text-center">
            {(
              [
                ["PERFECT", localCounts.perfect, "#ffd98a"],
                ["GOOD", localCounts.good, "#7ee2b8"],
                ["MISS", localCounts.miss, "#9aa3b2"],
              ] as const
            ).map(([label, value, color]) => (
              <div
                key={label}
                className="rounded-2xl bg-white/[0.07] px-2 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] ring-1 ring-white/10"
              >
                <p className="text-[11px] font-black tracking-widest" style={{ color }}>
                  {label}
                </p>
                <p className="text-xl font-black tabular-nums">{value}</p>
              </div>
            ))}
          </div>
          {result && (result.ap || result.fc) && (
            <p
              className={`mx-auto mt-4 flex max-w-xs items-center justify-center gap-1.5 rounded-2xl px-3 py-2.5 text-[15px] font-black ring-1 ${
                result.ap
                  ? "bg-[#ff8fa3]/15 text-[#ffb3c0] ring-[#ff8fa3]/40"
                  : "bg-[#5eeaa0]/15 text-[#8df0ba] ring-[#5eeaa0]/40"
              }`}
            >
              <Guitar size={16} aria-hidden /> 吉他 +{result.guitarGain}
            </p>
          )}
          {result?.firstClear && (
            <p className="mx-auto mt-4 flex max-w-xs items-center justify-center gap-3 rounded-2xl bg-[#ffd98a]/15 px-3 py-2.5 text-[15px] font-black text-[#ffd98a] ring-1 ring-[#ffd98a]/40">
              首次過關獎勵
              <span className="flex items-center gap-1">
                <Coins size={16} aria-hidden /> +{result.rewardCoins}
              </span>
              <span className="flex items-center gap-1">
                <Gem size={16} aria-hidden /> +{result.rewardDiamonds}
              </span>
            </p>
          )}
          {finish.isPending && (
            <p className="mt-4 text-sm font-bold text-white/60">結算儲存中…</p>
          )}
          {saveError && (
            <div className="mt-4">
              <p className="text-sm font-bold text-[#ff8fa3]">{saveError}</p>
              <button
                type="button"
                onClick={() => finish.mutate(localCounts)}
                className="mt-2 rounded-full bg-white/10 px-4 py-2 text-sm font-black ring-1 ring-white/25 active:scale-95"
              >
                重新儲存結算
              </button>
            </div>
          )}
          <div className="mt-6 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => startRun(song, runDifficulty)}
              disabled={loadingId !== null}
              className="flex min-h-[52px] items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-b from-[#f0565b] to-[#c2253c] px-3 text-[15px] font-black text-white shadow-[0_8px_24px_rgba(229,72,77,0.45),inset_0_1px_0_rgba(255,255,255,0.35)] transition-transform active:scale-[0.97] disabled:opacity-70"
            >
              <RotateCcw size={17} aria-hidden />{" "}
              {loadState?.id === song.id
                ? loadState.preparing
                  ? "準備中"
                  : loadState.percent !== null
                    ? `${loadState.percent}%`
                    : "載入中…"
                : loadErrorId === song.id
                  ? "重新載入"
                  : "再來一次"}
            </button>
            <button
              type="button"
              onClick={() => setPhase("list")}
              className="flex min-h-[52px] items-center justify-center rounded-2xl bg-white/10 px-3 text-[15px] font-black text-white ring-1 ring-white/20 transition-transform active:scale-[0.97]"
            >
              回歌曲清單
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-black/70 p-3 pb-safe"
      role="dialog"
      aria-label="練團室"
    >
      <div className="mx-auto w-full max-w-lg rounded-[28px] bg-[var(--surface)] p-4 shadow-2xl ring-1 ring-black/5 dark:ring-white/10">
        <div className="flex items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-b from-[#8b5cf6] to-[#4c1d95] text-white shadow-[0_6px_18px_rgba(124,58,237,0.45),inset_0_1px_0_rgba(255,255,255,0.4)]">
            <Guitar size={20} aria-hidden />
          </span>
          <h2 className="shrink-0 text-xl font-black">練團室</h2>
          {/* 普通／困難 switch (2026-12-18) in the title row's
              right-hand blank space, where 玩家 circled it. */}
          <div
            role="group"
            aria-label="難度"
            className="ml-auto flex shrink-0 items-center gap-1 rounded-full bg-black/[0.05] p-1 ring-1 ring-black/[0.04] dark:bg-white/10 dark:ring-white/10"
          >
            {(
              [
                ["normal", "普通"],
                ["hard", "困難"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={difficulty === value}
                aria-label={`${label}難度`}
                onClick={() => setDifficulty(value)}
                className={`h-9 rounded-full px-4 text-[15px] font-black leading-none transition-transform active:scale-95 ${
                  difficulty === value
                    ? value === "normal"
                      ? "bg-gradient-to-b from-[#2fbf7f] to-[#178a56] text-white shadow-[0_4px_14px_rgba(34,160,107,0.45),inset_0_1px_0_rgba(255,255,255,0.35)]"
                      : "bg-gradient-to-b from-[#8b5cf6] to-[#4c1d95] text-white shadow-[0_4px_14px_rgba(124,58,237,0.45),inset_0_1px_0_rgba(255,255,255,0.35)]"
                    : "text-[var(--dim)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉練團室"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-black/[0.05] transition-transform active:scale-95 dark:bg-white/10"
          >
            <X size={19} aria-hidden />
          </button>
        </div>

        <p className="mt-3 rounded-2xl bg-black/[0.04] px-3 py-2.5 text-[13px] font-bold leading-snug dark:bg-white/[0.07]">
          <span className="font-black">鍵盤</span> D F J K 四鍵對應四條軌道
        </p>
        <p className="mt-2.5 text-center text-[13px] font-black leading-snug tracking-wide">
          <span className="text-[#d99a2b]">PERFECT</span>
          <span className="mx-1.5 text-[var(--dim)]">/</span>
          <span className="text-[#22a06b]">GOOD</span>
          <span className="mx-1.5 text-[var(--dim)]">/</span>
          <span className="text-[var(--dim)]">MISS</span>
          <span className="ml-2 font-bold text-[var(--dim)]">不計分，只看 COMBO</span>
        </p>

        <div className="mt-3 space-y-2">
          {data.rhythm.songs.map((s) => {
            const rec = s[difficulty];
            return (
            <div
              key={s.id}
              className="flex items-center gap-3 rounded-3xl bg-gradient-to-br from-black/[0.05] to-black/[0.02] px-4 py-3.5 ring-1 ring-black/[0.04] dark:from-white/[0.09] dark:to-white/[0.04] dark:ring-white/10"
            >
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-[17px] font-black leading-snug">
                  {s.title}
                  {rec.ap ? (
                    <span className="rounded-md bg-gradient-to-b from-[#f0565b] to-[#c2253c] px-1.5 py-0.5 text-[11px] font-black tracking-wider text-white shadow-[0_3px_10px_rgba(229,72,77,0.5)]">
                      AP
                    </span>
                  ) : rec.fc ? (
                    <span className="rounded-md bg-gradient-to-b from-[#2fbf7f] to-[#178a56] px-1.5 py-0.5 text-[11px] font-black tracking-wider text-white shadow-[0_3px_10px_rgba(34,160,107,0.5)]">
                      FC
                    </span>
                  ) : null}
                </p>
                <p className="mt-0.5 text-sm font-bold text-[var(--dim)]">{s.band}</p>
                {rec.plays > 0 && (
                  <p className="mt-1 text-xs font-bold tabular-nums text-[var(--dim)]">
                    MAX {rec.bestCombo} COMBO・打過 {rec.plays} 次
                  </p>
                )}
                {!rec.rewardClaimed && (
                  <p className="mt-1 flex items-center gap-2 text-xs font-black text-[#9a6a12] dark:text-[#ffd98a]">
                    首次過關
                    <span className="flex items-center gap-0.5">
                      <Coins size={13} aria-hidden /> +{data.rhythm.firstClearCoins}
                    </span>
                    <span className="flex items-center gap-0.5">
                      <Gem size={13} aria-hidden /> +{data.rhythm.firstClearDiamonds}
                    </span>
                  </p>
                )}
              </div>
              <button
                type="button"
                onPointerDown={() => {
                  void loadRhythmChart(s.id, difficulty).catch(
                    () => undefined,
                  );
                }}
                onClick={() => startRun(s)}
                disabled={loadingId !== null}
                aria-label={
                  loadState?.id === s.id
                    ? loadState.preparing
                      ? `準備中 ${s.title}`
                      : loadState.percent !== null
                        ? `載入中 ${s.title} ${loadState.percent}%`
                        : `載入中 ${s.title}`
                    : loadErrorId === s.id
                      ? `重新載入 ${s.title}`
                      : `開始演奏 ${s.title}`
                }
                className={`relative flex h-[76px] w-[76px] shrink-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl bg-gradient-to-b from-[#f0565b] to-[#b91c3f] px-1 text-[15px] font-black leading-none text-white shadow-[0_8px_24px_rgba(229,72,77,0.45),inset_0_1px_0_rgba(255,255,255,0.35)] transition-transform active:scale-[0.96] ${
                  loadingId === s.id ? "" : "disabled:opacity-55"
                }`}
              >
                {loadState?.id === s.id ? (
                  loadState.preparing ? (
                    <span>準備中</span>
                  ) : loadState.percent !== null ? (
                    <span className="text-[22px] tabular-nums">
                      {loadState.percent}%
                    </span>
                  ) : (
                    <span>載入中…</span>
                  )
                ) : loadErrorId === s.id ? (
                  <>
                    <RotateCcw size={22} aria-hidden />
                    <span>重新載入</span>
                  </>
                ) : (
                  <>
                    <Play size={22} aria-hidden />
                    <span>演奏</span>
                  </>
                )}
                {loadState?.id === s.id && (
                  <span
                    aria-hidden
                    className="absolute inset-x-0 bottom-0 h-[6px] bg-black/25"
                  >
                    <span
                      className={`block h-full bg-white/90 transition-[width] duration-150 ${
                        loadState.preparing || loadState.percent === null
                          ? "animate-pulse"
                          : ""
                      }`}
                      style={{
                        width: loadState.preparing
                          ? "100%"
                          : loadState.percent !== null
                            ? `${loadState.percent}%`
                            : "33%",
                      }}
                    />
                  </span>
                )}
              </button>
            </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function RhythmGame({
  song,
  chart,
  prepared,
  onQuit,
  onFinish,
}: {
  song: Song;
  chart: RhythmChart;
  prepared: PreparedSong;
  onQuit: () => void;
  onFinish: (counts: Counts) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const notesRef = useRef<RuntimeNote[]>(
    chart.notes.map((n) => ({
      ...n,
      status: "pending" as const,
      judge: null,
      timing: null,
    })),
  );
  const countsRef = useRef<Counts>({ perfect: 0, good: 0, miss: 0, maxCombo: 0 });
  const comboRef = useRef(0);
  // Playback clock (2026-12-17 streaming fix, then frame-
  // stability fix). The song plays through the prepared <audio>
  // element (complete compressed Blob, local); the game clock is
  // a performance.now() anchor (anchorRef: at perfMs the raw song
  // position was songSec), NOT audio.currentTime read raw — the
  // first version of this game re-anchored to currentTime every
  // frame and the notes visibly retreated whenever the pipeline
  // lagged. The anchor is set once when the element confirms
  // playback (onAudioPlaying: start latency absorbed in one
  // step, before the first note lands), and after that
  // syncClockToAudio only nudges it for real drift: checked
  // 4x/second with a 15ms deadband and a 2ms-per-check cap, so
  // currentTime sampling jitter cannot wobble the note speed.
  // A large disagreement (stall, background throttling) still
  // re-anchors outright — holding through a stall is correct,
  // desyncing is not — and the monotonic guard in now() means
  // the clock can hold but never run backwards. While paused /
  // waiting to start, anchorRef is null and the clock holds at
  // frozenRawRef.
  const audio = prepared.audio;
  const anchorRef = useRef<{ perfMs: number; songSec: number } | null>(null);
  const frozenRawRef = useRef(-LEAD_IN_MS / 1000);
  const lastNowRef = useRef(-Infinity);
  const lastSyncPerfRef = useRef(0);
  // True once the element has actually begun playing this run
  // (the "playing" event); drift sync only trusts currentTime
  // after that.
  const audioPlayingRef = useRef(false);
  const playTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Resume handshake: the clock stays frozen until the element
  // confirms it is playing again, then anchors to where the
  // audio actually resumed (pausedAudioPosRef is where it froze).
  const resumePendingRef = useRef(false);
  const pausedAudioPosRef = useRef(0);
  const startedRef = useRef(false);
  const finishedRef = useRef(false);
  const pausedRef = useRef(false);
  // Active inputs by source ("pointer:<id>" / "key:<code>") ->
  // lane, plus the per-lane held count derived from it. Tracking
  // sources (not just counting presses) is the stuck-receptor
  // fix: a source that presses again after a lost release first
  // releases its old lane, and a duplicate release is a no-op,
  // so the count can never drift ahead of reality.
  const activeInputsRef = useRef(new Map<string, number>());
  const laneHeldRef = useRef([0, 0, 0, 0]);
  const pressedRef = useRef([false, false, false, false]);
  // Hard expiry for the pressed fill per lane (performance.now
  // deadline): even if a release is never delivered, draw()
  // stops showing the lane as pressed after RECEPTOR_PRESSED_MS.
  const pressedUntilRef = useRef([0, 0, 0, 0]);
  // Hit flash per lane as an expiry deadline + judgement driving
  // the receptor highlight. Particles / rings / additive glow
  // were removed in the frame-stability fix （玩家： 特效關掉也
  // 可以，穩定第一）.
  const flashRef = useRef<{ until: number; judge: Judge | "tap" }[]>(
    [0, 1, 2, 3].map(() => ({ until: 0, judge: "tap" as const })),
  );
  // Drop one lane's residual glow (pressed fill + hit flash)
  // without touching active-input tracking: used when a note on
  // the lane misses, so a stale highlight cannot outlive it.
  const clearLaneGlow = (lane: number) => {
    pressedUntilRef.current[lane] = 0;
    const flash = flashRef.current[lane];
    if (flash) flash.until = 0;
  };

  // Release one tracked input source. Idempotent: releasing a
  // source that is not active (duplicate pointerup, keyup after
  // a reset) changes nothing.
  const releaseInput = (source: string) => {
    const lane = activeInputsRef.current.get(source);
    if (lane === undefined) return;
    activeInputsRef.current.delete(source);
    laneHeldRef.current[lane] = Math.max(0, (laneHeldRef.current[lane] ?? 0) - 1);
    if ((laneHeldRef.current[lane] ?? 0) === 0) {
      pressedRef.current[lane] = false;
    }
  };

  // Full receptor reset: no active inputs, no pressed fill, no
  // flash. Run on pause / (re)start / quit / finish so a glow
  // can never carry across those boundaries (song switches and
  // replays remount the game via runId, but the need-tap restart
  // reuses this mount).
  const resetReceptorState = () => {
    activeInputsRef.current.clear();
    for (let lane = 0; lane < 4; lane++) {
      laneHeldRef.current[lane] = 0;
      pressedRef.current[lane] = false;
      clearLaneGlow(lane);
    }
  };

  // Playfield size + position, cached by ResizeObserver (frame-
  // stability fix): draw() and pointer handling never read layout
  // (clientWidth / getBoundingClientRect) per frame or per tap.
  const sizeRef = useRef({ w: 0, h: 0, dpr: 1 });
  const fieldRectRef = useRef({ left: 0, width: 0 });

  const [paused, setPaused] = useState(false);
  // Combo / judgement / progress are written straight to their DOM
  // nodes (2026-12-17 lag fix): setState per hit re-rendered the
  // whole playfield on every note. Frame-stability fix: no pop
  // animation restart (that forced a reflow per hit via
  // offsetWidth); the text just updates, and only when it changed
  // (judgeKeyRef / comboTierRef).
  const comboElRef = useRef<HTMLParagraphElement | null>(null);
  const comboNumRef = useRef<HTMLSpanElement | null>(null);
  const judgeElRef = useRef<HTMLDivElement | null>(null);
  const judgeTextRef = useRef<HTMLParagraphElement | null>(null);
  const judgeTimingRef = useRef<HTMLParagraphElement | null>(null);
  const judgeKeyRef = useRef("");
  const comboTierRef = useRef(-1);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const progressDotRef = useRef<HTMLSpanElement | null>(null);
  // First note index still worth scanning (judgement / drawing):
  // everything before it is long resolved, so per-frame and
  // per-press scans stay O(visible notes) instead of O(chart).
  const headIndexRef = useRef(0);
  const canvasCtxRef = useRef<CanvasRenderingContext2D | null>(null);
  const [quitConfirm, setQuitConfirm] = useState(false);
  const [needTap, setNeedTap] = useState(false);

  // Raw song position (file time) before output-latency shift.
  const rawNow = (): number => {
    const anchor = anchorRef.current;
    return anchor
      ? anchor.songSec + (performance.now() - anchor.perfMs) / 1000
      : frozenRawRef.current;
  };

  const now = (): number => {
    // The max() is a belt-and-braces guard: the clock must never
    // run backwards, whatever the audio pipeline does. (Reset
    // only when a refused start is retried from the lead-in,
    // before any note could have been judged.)
    const t = rawNow() - OUTPUT_LATENCY_SEC;
    if (t > lastNowRef.current) lastNowRef.current = t;
    return lastNowRef.current;
  };

  // Nudge the clock anchor toward the element's real position,
  // rarely and gently (frame-stability fix). See the clock note
  // at anchorRef: the anchor is set once at playback start; this
  // only absorbs genuine drift. Checked at most 4x/second (the
  // media clock and performance.now() drift by far less than the
  // 15ms deadband over a song), correction capped at 2ms per
  // check (<=0.8% speed change, imperceptible), hard re-anchor
  // only on a >120ms gap (stall / throttling).
  const syncClockToAudio = (perfNow: number) => {
    const anchor = anchorRef.current;
    if (
      !anchor ||
      !audioPlayingRef.current ||
      pausedRef.current ||
      finishedRef.current ||
      audio.paused ||
      audio.seeking ||
      audio.readyState < 2
    ) {
      return;
    }
    if (perfNow - lastSyncPerfRef.current < 250) return;
    lastSyncPerfRef.current = perfNow;
    const pos = audio.currentTime;
    if (!Number.isFinite(pos)) return;
    const predicted = anchor.songSec + (perfNow - anchor.perfMs) / 1000;
    const err = pos - predicted;
    if (Math.abs(err) <= 0.015) return;
    if (Math.abs(err) > 0.12) {
      // Stall (audio far behind: the monotonic guard holds the
      // notes until it catches up) or the audio ran ahead while
      // frames were throttled: align outright.
      anchor.perfMs -= err * 1000;
      return;
    }
    const shift = Math.max(-0.002, Math.min(0.002, err));
    anchor.perfMs -= shift * 1000;
  };

  // Judge an input at the moment it happened, not when React got to
  // the handler — a frame of handler delay is a big slice of ±70ms.
  const eventSongTime = (timeStamp: number): number => {
    const lagSec = Math.min(0.12, Math.max(0, (performance.now() - timeStamp) / 1000));
    return now() - lagSec;
  };

  const showJudge = (j: Judge, timing: Timing = null) => {
    // Same judgement as the last one: the DOM already shows it.
    // Skipping the writes keeps a dense chart from touching
    // style/layout on every hit (frame-stability fix).
    const key = `${j}|${timing ?? ""}`;
    if (judgeKeyRef.current === key) return;
    judgeKeyRef.current = key;
    const wrap = judgeElRef.current;
    const text = judgeTextRef.current;
    const timingEl = judgeTimingRef.current;
    if (!wrap || !text || !timingEl) return;
    const style = JUDGE_STYLE[j];
    text.textContent = style.text;
    text.style.color = style.color;
    text.style.textShadow = `0 1px 4px rgba(0,0,0,0.65)`;
    timingEl.textContent = timing ?? "";
    timingEl.style.color = timing === "FAST" ? "#7dd3fc" : "#fbbf24";
    timingEl.style.display = timing ? "" : "none";
    wrap.style.visibility = "visible";
  };

  const paintCombo = () => {
    const el = comboElRef.current;
    const num = comboNumRef.current;
    if (!el || !num) return;
    const combo = comboRef.current;
    el.style.visibility = combo >= 2 ? "visible" : "hidden";
    if (combo < 2) return;
    num.textContent = String(combo);
    // Colour tier changes a handful of times per run; only then
    // touch the class (no per-hit class rewrite, no pop reflow).
    const tier = combo >= 300 ? 3 : combo >= 100 ? 2 : combo >= 50 ? 1 : 0;
    if (comboTierRef.current === tier) return;
    comboTierRef.current = tier;
    el.className = `origin-right text-[23px] font-black leading-none tabular-nums ${
      tier === 3
        ? "bg-gradient-to-r from-[#ff8fa3] via-[#ffd98a] to-[#7ee2b8] bg-clip-text text-transparent"
        : tier === 2
          ? "text-[#ffd98a]"
          : tier === 1
            ? "text-[#ffe9bd]"
            : "text-white"
    }`;
  };

  const addCombo = () => {
    comboRef.current += 1;
    countsRef.current.maxCombo = Math.max(
      countsRef.current.maxCombo,
      comboRef.current,
    );
    paintCombo();
  };

  const breakCombo = () => {
    comboRef.current = 0;
    paintCombo();
  };

  const resolveHit = (note: RuntimeNote, j: Judge) => {
    note.status = "hit";
    countsRef.current[j] += 1;
    addCombo();
    showJudge(j, note.timing);
    flashRef.current[note.lane] = {
      until: performance.now() + RECEPTOR_FLASH_MS,
      judge: j,
    };
    playHitSound(j, note.lane);
  };

  const resolveMiss = (note: RuntimeNote) => {
    note.status = "miss";
    countsRef.current.miss += 1;
    breakCombo();
    showJudge("miss");
    // A miss means the lane was not hit: any glow still showing
    // on it is stale and goes out now, not at its deadline.
    clearLaneGlow(note.lane);
  };

  const pressLane = (lane: number, timeStamp: number, source: string) => {
    if (pausedRef.current || finishedRef.current) return;
    // Same source pressing again means its previous release was
    // lost (or the id was recycled): release the old lane first
    // so the held counts stay exact, then judge this as the new
    // press it is.
    if (activeInputsRef.current.has(source)) releaseInput(source);
    activeInputsRef.current.set(source, lane);
    laneHeldRef.current[lane] = (laneHeldRef.current[lane] ?? 0) + 1;
    pressedRef.current[lane] = true;
    pressedUntilRef.current[lane] = performance.now() + RECEPTOR_PRESSED_MS;
    const t = eventSongTime(timeStamp);
    let best: RuntimeNote | null = null;
    let bestDt = Infinity;
    let bestSigned = 0;
    for (let i = headIndexRef.current; i < notesRef.current.length; i++) {
      const n = notesRef.current[i];
      if (!n) break;
      if (n.t - t > GOOD_SEC) break;
      if (n.lane !== lane || n.status !== "pending") continue;
      const signed = t - n.t;
      const dt = Math.abs(signed);
      if (dt <= GOOD_SEC && dt < bestDt) {
        best = n;
        bestDt = dt;
        bestSigned = signed;
      }
    }
    if (!best) {
      // Empty tap: the receptor still flashes so the player can
      // see the input registered even when no note was there.
      flashRef.current[lane] = {
        until: performance.now() + RECEPTOR_FLASH_MS,
        judge: "tap",
      };
      return;
    }
    const j: Judge = bestDt <= PERFECT_SEC ? "perfect" : "good";
    best.judge = j;
    best.timing = j === "good" ? (bestSigned < 0 ? "FAST" : "SLOW") : null;
    resolveHit(best, j);
  };

  const laneFromClientX = (clientX: number): number => {
    // Cached by the ResizeObserver effect — no layout read per tap.
    const rect = fieldRectRef.current;
    if (rect.width === 0) return 0;
    const ratio = (clientX - rect.left) / rect.width;
    return Math.min(3, Math.max(0, Math.floor(ratio * 4)));
  };

  const onPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    const lane = laneFromClientX(e.clientX);
    // Capture the pointer to the field so its up/cancel is
    // delivered here even if the finger slides off the field or
    // an overlay mounts mid-press (a lost release was the
    // stuck-receptor cause). The window-level listeners and the
    // draw-time expiry below cover capture failing.
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Capture is best-effort; the other guards still apply.
    }
    pressLane(lane, e.timeStamp, `pointer:${e.pointerId}`);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    releaseInput(`pointer:${e.pointerId}`);
  };

  const clearPlayTimer = () => {
    if (playTimerRef.current !== null) {
      clearTimeout(playTimerRef.current);
      playTimerRef.current = null;
    }
  };

  // Ask the element to play; a refusal (autoplay policy after a
  // long first download) freezes the clock at the lead-in start
  // behind the need-tap overlay instead of desyncing the run.
  const playAudio = () => {
    if (finishedRef.current || pausedRef.current) return;
    void audio.play().catch(() => {
      if (finishedRef.current || pausedRef.current) return;
      // Only a refused *start* goes to need-tap; a refused resume
      // just stays paused (the resume button is right there).
      if (resumePendingRef.current) {
        resumePendingRef.current = false;
        pausedRef.current = true;
        setPaused(true);
        updateRhythmRun("paused", now());
        return;
      }
      clearPlayTimer();
      anchorRef.current = null;
      frozenRawRef.current = -LEAD_IN_MS / 1000;
      lastNowRef.current = -Infinity;
      audioPlayingRef.current = false;
      resetReceptorState();
      updateRhythmRun("paused", now());
      setNeedTap(true);
    });
  };

  const schedulePlay = (delayMs: number) => {
    clearPlayTimer();
    if (delayMs <= 0) {
      playAudio();
      return;
    }
    playTimerRef.current = setTimeout(() => {
      playTimerRef.current = null;
      playAudio();
    }, delayMs);
  };

  // Begin (or, after a refused start, re-begin) the run: notes
  // fall through the lead-in, then the element starts. The clock
  // anchor runs from the lead-in start; syncClockToAudio absorbs
  // whatever start latency the element actually has.
  const startPlayback = () => {
    clearPlayTimer();
    resetReceptorState();
    resumePendingRef.current = false;
    audioPlayingRef.current = false;
    try {
      audio.pause();
      audio.muted = false;
      audio.volume = 1;
      audio.playbackRate = 1;
      if (audio.currentTime > 0.02) audio.currentTime = 0;
    } catch {
      // A seek hiccup here is absorbed by drift sync once playing.
    }
    frozenRawRef.current = -LEAD_IN_MS / 1000;
    lastNowRef.current = -Infinity;
    anchorRef.current = {
      perfMs: performance.now(),
      songSec: -LEAD_IN_MS / 1000,
    };
    lastSyncPerfRef.current = performance.now();
    schedulePlay(LEAD_IN_MS);
  };

  const pauseRun = () => {
    if (finishedRef.current || pausedRef.current) return;
    resetReceptorState();
    frozenRawRef.current = rawNow();
    anchorRef.current = null;
    resumePendingRef.current = false;
    clearPlayTimer();
    pausedRef.current = true;
    setPaused(true);
    pausedAudioPosRef.current = audio.currentTime;
    audio.pause();
    updateRhythmRun("paused", now());
  };

  const resumeRun = () => {
    if (finishedRef.current || !pausedRef.current) return;
    pausedRef.current = false;
    setPaused(false);
    updateRhythmRun("playing", now());
    if (frozenRawRef.current < 0) {
      // Paused during the lead-in: run the remaining lead-in,
      // then start the element.
      anchorRef.current = {
        perfMs: performance.now(),
        songSec: frozenRawRef.current,
      };
      lastSyncPerfRef.current = performance.now();
      schedulePlay(-frozenRawRef.current * 1000);
      return;
    }
    // Mid-song: hold the clock frozen until the element confirms
    // playback (onAudioPlaying anchors it), so resume latency
    // never eats into the judgement window.
    resumePendingRef.current = true;
    playAudio();
  };

  const togglePause = () => {
    if (!startedRef.current || finishedRef.current) return;
    if (pausedRef.current) resumeRun();
    else pauseRun();
  };

  // The element confirmed playback. Anchor the clock to where
  // the audio actually is: on a resume that is the frozen
  // position plus however far it advanced; on the initial start
  // it absorbs the element's start latency in one step (before
  // the first note lands) instead of slewing toward currentTime
  // frame by frame (frame-stability fix). Later "playing"
  // events mid-song (after a stall) leave the anchor to the
  // drift check.
  const onAudioPlaying = () => {
    audioPlayingRef.current = true;
    if (pausedRef.current || finishedRef.current) return;
    if (resumePendingRef.current) {
      resumePendingRef.current = false;
      const advanced = Math.max(
        0,
        audio.currentTime - pausedAudioPosRef.current,
      );
      anchorRef.current = {
        perfMs: performance.now(),
        songSec: frozenRawRef.current + advanced,
      };
      lastSyncPerfRef.current = performance.now();
      return;
    }
    if (anchorRef.current && rawNow() < 2 && Number.isFinite(audio.currentTime)) {
      anchorRef.current = {
        perfMs: performance.now(),
        songSec: audio.currentTime,
      };
      lastSyncPerfRef.current = performance.now();
    }
  };

  const stopPlayback = () => {
    clearPlayTimer();
    resetReceptorState();
    resumePendingRef.current = false;
    audioPlayingRef.current = false;
    anchorRef.current = null;
    try {
      audio.pause();
      // Rewind so replaying this song starts instantly; the
      // prepared element/Blob stay cached for that.
      if (audio.currentTime > 0.02) audio.currentTime = 0;
    } catch {
      // See startPlayback.
    }
  };

  const quit = () => {
    finishedRef.current = true;
    updateRhythmRun("quit", now());
    stopPlayback();
    onQuit();
  };

  // Keyboard input, plus window-level release guards
  // (stuck-receptor fix): a pointer released outside the field,
  // a system-cancelled touch, or the window losing focus must
  // still release/reset the receptors. Releases are idempotent,
  // so these firing alongside the field's own handlers is fine.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const lane = KEY_TO_LANE[e.key.toLowerCase()];
      if (lane === undefined) return;
      e.preventDefault();
      pressLane(lane, e.timeStamp, `key:${e.code || e.key.toLowerCase()}`);
    };
    const up = (e: KeyboardEvent) => {
      const lane = KEY_TO_LANE[e.key.toLowerCase()];
      if (lane === undefined) return;
      releaseInput(`key:${e.code || e.key.toLowerCase()}`);
    };
    const pointerDone = (e: PointerEvent) => {
      releaseInput(`pointer:${e.pointerId}`);
    };
    const blur = () => resetReceptorState();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("pointerup", pointerDone);
    window.addEventListener("pointercancel", pointerDone);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("pointerup", pointerDone);
      window.removeEventListener("pointercancel", pointerDone);
      window.removeEventListener("blur", blur);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-pause when the tab/app is hidden mid-song, and stamp the
  // run record on every background transition (2026-12-17 memory
  // fix): if the page is reclaimed while backgrounded, the record
  // keeps the raw last event for diagnosis — the toast wording
  // stays neutral either way (see the record note at the top).
  // freeze is recorded as freeze, not pagehide, and a bfcache
  // restore (pageshow) lands paused instead of desynced.
  useEffect(() => {
    const onVis = () => {
      if (finishedRef.current || !startedRef.current) return;
      if (document.hidden) {
        if (!pausedRef.current) pauseRun();
        updateRhythmRun("hidden", now());
      } else {
        updateRhythmRun(pausedRef.current ? "paused" : "playing", now());
      }
    };
    const onPageHide = () => {
      if (finishedRef.current) return;
      if (!pausedRef.current) pauseRun();
      updateRhythmRun("pagehide", now());
    };
    const onFreeze = () => {
      if (finishedRef.current) return;
      if (!pausedRef.current) pauseRun();
      updateRhythmRun("freeze", now());
    };
    const onPageShow = (e: PageTransitionEvent) => {
      if (!e.persisted || finishedRef.current || !startedRef.current) return;
      // Restored from bfcache: whatever the clock was doing, the
      // element is paused now — land on the paused overlay.
      if (!pausedRef.current) pauseRun();
      updateRhythmRun("paused", now());
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);
    document.addEventListener("freeze", onFreeze);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
      document.removeEventListener("freeze", onFreeze);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Playfield size cache (frame-stability fix): ResizeObserver
  // keeps sizeRef / fieldRectRef / the canvas backing store
  // current, so draw() and pointer handling never read layout.
  // DPR is capped at MAX_CANVAS_DPR (1.5).
  useEffect(() => {
    const field = fieldRef.current;
    const canvas = canvasRef.current;
    if (!field || !canvas) return;
    const apply = () => {
      const rect = field.getBoundingClientRect();
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      if (w === 0 || h === 0) return;
      const dpr = Math.min(MAX_CANVAS_DPR, window.devicePixelRatio || 1);
      fieldRectRef.current = { left: rect.left, width: rect.width };
      if (
        sizeRef.current.w !== w ||
        sizeRef.current.h !== h ||
        sizeRef.current.dpr !== dpr
      ) {
        sizeRef.current = { w, h, dpr };
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        canvasCtxRef.current = null;
      }
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(field);
    window.addEventListener("resize", apply);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", apply);
    };
  }, []);

  // Main loop: start playback, drift-check the clock, miss sweep,
  // drawing. The song was fully downloaded and prepared before
  // this screen opened, so starting here is instant; notes fall
  // through the lead-in and the element starts as the clock
  // crosses zero. Logic runs every animation frame; the canvas
  // redraw is paced to a fixed 60fps (DRAW_INTERVAL_MS) so the
  // picture is steady instead of chasing the refresh rate.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    beginRhythmRun(song, "playing");
    startedRef.current = true;
    audio.addEventListener("playing", onAudioPlaying);
    startPlayback();

    let raf = 0;
    let lastProgressAt = 0;
    let nextDrawAt = 0;
    const frame = (frameTime: number) => {
      raf = requestAnimationFrame(frame);
      const perfNow = performance.now();
      syncClockToAudio(perfNow);
      const t = now();

      if (!pausedRef.current && !finishedRef.current) {
        // Advance past notes too old to judge or draw (missed
        // notes stay visible ~0.1s below the line; 0.3s past the
        // note is safe).
        while (headIndexRef.current < notesRef.current.length) {
          const head = notesRef.current[headIndexRef.current];
          if (!head) break;
          const resolved = head.status === "hit" || head.status === "miss";
          if (!resolved || t - head.t <= 0.3) break;
          headIndexRef.current += 1;
        }
        for (let i = headIndexRef.current; i < notesRef.current.length; i++) {
          const n = notesRef.current[i];
          if (!n || n.t - t > APPROACH_SEC) break;
          if (n.status === "pending" && t > n.t + GOOD_SEC) {
            resolveMiss(n);
          }
        }
        // The ended arm is a safety net: every chart ends before
        // its file does, but if the element ever ends first the
        // run must settle instead of holding on drift sync.
        if (t >= chart.endAtSec || (audio.ended && t > chart.endAtSec - 5)) {
          finishedRef.current = true;
          updateRhythmRun("finished", t);
          stopPlayback();
          // Any note somehow unjudged counts as a miss, so the
          // totals still sum to the chart total.
          for (const n of notesRef.current) {
            if (n.status === "pending") {
              n.status = "miss";
              countsRef.current.miss += 1;
            }
          }
          onFinish({ ...countsRef.current });
          return;
        }
      }

      if (perfNow - lastProgressAt > 500) {
        lastProgressAt = perfNow;
        const pct = `${Math.min(1, Math.max(0, t / chart.endAtSec)) * 100}%`;
        if (progressBarRef.current) progressBarRef.current.style.width = pct;
        if (progressDotRef.current) progressDotRef.current.style.left = pct;
      }
      // Fixed 60fps pacing: draw on a steady cadence anchored to
      // the rAF timestamp (with a small early tolerance so 60Hz
      // vsync jitter cannot halve the rate); if a frame arrives
      // very late (tab switch, long task), resync instead of
      // bursting catch-up draws. Paused / need-tap still redraws
      // on the same cadence so pressed receptors stay responsive.
      if (frameTime + DRAW_EPSILON_MS >= nextDrawAt) {
        nextDrawAt =
          frameTime - nextDrawAt > DRAW_INTERVAL_MS * 2
            ? frameTime + DRAW_INTERVAL_MS
            : nextDrawAt + DRAW_INTERVAL_MS;
        draw(canvas, t, perfNow);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      audio.removeEventListener("playing", onAudioPlaying);
      stopPlayback();
      // Run over (finished or quit): the deferred persistent-cache
      // write can go now, off the gameplay frame budget.
      flushPendingPersists();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const draw = (canvas: HTMLCanvasElement, t: number, perfNow: number) => {
    // Size/DPR from the ResizeObserver cache — no layout reads.
    const { w, h, dpr } = sizeRef.current;
    if (w === 0 || h === 0) return;
    if (!canvasCtxRef.current) canvasCtxRef.current = canvas.getContext("2d");
    const ctx = canvasCtxRef.current;
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const judgeY = h - JUDGE_Y_FROM_BOTTOM;
    const topW = w * 0.58;
    const topX = (w - topW) / 2;
    const laneCenterX = (lane: number, y: number): number => {
      const f = Math.min(1, Math.max(0, y / judgeY));
      const top = topX + ((lane + 0.5) / 4) * topW;
      const bottom = ((lane + 0.5) / 4) * w;
      return top + (bottom - top) * f;
    };
    const laneWidthAt = (y: number): number => {
      const f = Math.min(1, Math.max(0, y / judgeY));
      return (topW / 4) * (1 - f) + (w / 4) * f;
    };
    const edgeX = (edge: number, y: number): number => {
      const f = Math.min(1, Math.max(0, y / judgeY));
      const top = topX + (edge / 4) * topW;
      const bottom = (edge / 4) * w;
      return top + (bottom - top) * f;
    };
    const yAt = (noteT: number): number =>
      judgeY - ((noteT - t) / APPROACH_SEC) * (judgeY + 70);

    // Static stage (background gradient, spotlight, stars, lane
    // tints, separators, vignette, judgement line) is pre-rendered
    // once per size into an offscreen canvas: rebuilding a dozen
    // gradients every frame was part of the opening hitch on
    // phones. Per draw we only blit it and overlay pressed lanes,
    // beat lines, notes and receptors. Stars are baked in static
    // (frame-stability fix: no per-frame twinkle pass).
    const bgKey = `${w}x${h}@${dpr}`;
    if (!stageCache || stageCache.key !== bgKey) {
      const off = document.createElement("canvas");
      off.width = Math.round(w * dpr);
      off.height = Math.round(h * dpr);
      const octx = off.getContext("2d");
      if (octx) {
        octx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const bg = octx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, "#26124a");
        bg.addColorStop(0.55, "#170a30");
        bg.addColorStop(1, "#0b0518");
        octx.fillStyle = bg;
        octx.fillRect(0, 0, w, h);
        const spot = octx.createRadialGradient(w / 2, -h * 0.25, 0, w / 2, -h * 0.25, h * 0.95);
        spot.addColorStop(0, "rgba(255,143,163,0.20)");
        spot.addColorStop(0.5, "rgba(139,92,246,0.10)");
        spot.addColorStop(1, "rgba(139,92,246,0)");
        octx.fillStyle = spot;
        octx.fillRect(0, 0, w, h);
        octx.fillStyle = "#ffffff";
        for (const star of STARS) {
          octx.globalAlpha = star.alpha;
          octx.beginPath();
          octx.arc(star.x * w, star.y * h, star.r, 0, Math.PI * 2);
          octx.fill();
        }
        octx.globalAlpha = 1;
        for (let lane = 0; lane < 4; lane++) {
          const color = LANE_COLORS[lane] ?? "#fff";
          octx.beginPath();
          octx.moveTo(edgeX(lane, 0), 0);
          octx.lineTo(edgeX(lane + 1, 0), 0);
          octx.lineTo(edgeX(lane + 1, judgeY + 44), judgeY + 44);
          octx.lineTo(edgeX(lane, judgeY + 44), judgeY + 44);
          octx.closePath();
          const laneGrad = octx.createLinearGradient(0, 0, 0, judgeY + 44);
          const base = lane % 2 === 0 ? 0.045 : 0.085;
          laneGrad.addColorStop(0, hexA(color, base * 0.5));
          laneGrad.addColorStop(1, hexA(color, base));
          octx.fillStyle = laneGrad;
          octx.fill();
        }
        for (let edge = 0; edge <= 4; edge++) {
          const sep = octx.createLinearGradient(0, 0, 0, judgeY + 44);
          sep.addColorStop(0, "rgba(255,255,255,0.02)");
          sep.addColorStop(1, edge === 0 || edge === 4 ? "rgba(255,255,255,0.20)" : "rgba(255,255,255,0.13)");
          octx.strokeStyle = sep;
          octx.lineWidth = 1;
          octx.beginPath();
          octx.moveTo(edgeX(edge, 0), 0);
          octx.lineTo(edgeX(edge, judgeY + 44), judgeY + 44);
          octx.stroke();
        }
        const vignette = octx.createRadialGradient(
          w / 2, h * 0.55, Math.min(w, h) * 0.42,
          w / 2, h * 0.55, Math.max(w, h) * 0.78,
        );
        vignette.addColorStop(0, "rgba(0,0,0,0)");
        vignette.addColorStop(1, "rgba(0,0,0,0.42)");
        octx.fillStyle = vignette;
        octx.fillRect(0, 0, w, h);
        // Judgement line baked in too (2026-12-17 lag fix): it
        // never moves, so its gradient belongs in the cache, not
        // in every frame. No shadowBlur glow (frame-stability
        // fix). Notes still draw over it.
        const lineGrad = octx.createLinearGradient(0, 0, w, 0);
        lineGrad.addColorStop(0, "rgba(255,217,138,0)");
        lineGrad.addColorStop(0.12, "rgba(255,217,138,0.75)");
        lineGrad.addColorStop(0.5, "rgba(255,236,190,0.95)");
        lineGrad.addColorStop(0.88, "rgba(255,217,138,0.75)");
        lineGrad.addColorStop(1, "rgba(255,217,138,0)");
        octx.strokeStyle = lineGrad;
        octx.lineWidth = 2.5;
        octx.beginPath();
        octx.moveTo(0, judgeY);
        octx.lineTo(w, judgeY);
        octx.stroke();
      }
      stageCache = { key: bgKey, canvas: off };
    }
    ctx.drawImage(stageCache.canvas, 0, 0, w, h);

    // Pressed-lane brightening over the cached tints (the hit
    // flash overlay was removed in the frame-stability fix; the
    // receptor highlight below carries hit feedback). The
    // pressed deadline is the stuck-receptor fail-safe: past it
    // the lane reads unpressed even if a release was lost.
    for (let lane = 0; lane < 4; lane++) {
      if (!pressedRef.current[lane]) continue;
      if (perfNow >= (pressedUntilRef.current[lane] ?? 0)) continue;
      const color = LANE_COLORS[lane] ?? "#fff";
      ctx.beginPath();
      ctx.moveTo(edgeX(lane, 0), 0);
      ctx.lineTo(edgeX(lane + 1, 0), 0);
      ctx.lineTo(edgeX(lane + 1, judgeY + 44), judgeY + 44);
      ctx.lineTo(edgeX(lane, judgeY + 44), judgeY + 44);
      ctx.closePath();
      ctx.fillStyle = hexA(color, 0.05);
      ctx.fill();
    }

    // Beat lines travelling with the notes, so the pulse of the
    // song is visible before it reaches the line. Multi-tempo
    // charts (the Las Vegas songs) draw each tempo segment on
    // its own grid, clipped to the segment's span so lines
    // neither drift nor double up across a tempo change.
    const drawBeatLine = (beatT: number, strong: boolean) => {
      const y = yAt(beatT);
      if (y < 0) return;
      ctx.strokeStyle = `rgba(255,255,255,${strong ? 0.13 : 0.055})`;
      ctx.lineWidth = strong ? 1.6 : 1;
      ctx.beginPath();
      ctx.moveTo(edgeX(0, y), y);
      ctx.lineTo(edgeX(4, y), y);
      ctx.stroke();
    };
    if (chart.beatSegments) {
      for (const seg of chart.beatSegments) {
        if (seg.endSec < t || seg.startSec - t > APPROACH_SEC) continue;
        const beatSec = 60 / seg.bpm;
        const firstBeat = Math.max(
          0,
          Math.floor((t - seg.offsetSec) / beatSec),
        );
        for (let k = firstBeat; ; k++) {
          const beatT = seg.offsetSec + k * beatSec;
          if (beatT - t > APPROACH_SEC || beatT >= seg.endSec) break;
          if (beatT < t || beatT < seg.startSec) continue;
          drawBeatLine(beatT, k % 4 === 0);
        }
      }
    } else {
      const beatSec = 60 / chart.bpm;
      const firstBeat = Math.max(
        0,
        Math.floor((t - chart.offsetSec) / beatSec),
      );
      for (let k = firstBeat; ; k++) {
        const beatT = chart.offsetSec + k * beatSec;
        if (beatT - t > APPROACH_SEC) break;
        if (beatT < t) continue;
        drawBeatLine(beatT, k % 4 === 0);
      }
    }

    // Notes (under the receptors so hits read cleanly).
    for (let i = headIndexRef.current; i < notesRef.current.length; i++) {
      const n = notesRef.current[i];
      if (!n || n.t - t > APPROACH_SEC) break;
      if (n.status === "hit") continue;
      const headY = yAt(n.t);
      if (headY > judgeY + 90) continue;
      const color = n.status === "miss" ? "#6b7280" : (LANE_COLORS[n.lane] ?? "#fff");
      const missed = n.status === "miss";
      ctx.globalAlpha = missed ? 0.28 : 1;
      if (headY > -40) {
        const cx = laneCenterX(n.lane, Math.min(headY, judgeY));
        const nw = laneWidthAt(Math.min(headY, judgeY)) * 0.84;
        drawNotePill(ctx, cx, headY, nw, color, missed);
      }
      ctx.globalAlpha = 1;
    }

    // The four receptors: pre-rendered flat sprites (2026-12-17
    // lag fix, glow removed in the frame-stability fix).
    // Variants: idle / pressed (bright fill) / flash (bright ring
    // after a hit). Both highlights expire on hard deadlines
    // (stuck-receptor fix), so neither can stay lit past
    // RECEPTOR_PRESSED_MS / RECEPTOR_FLASH_MS from the press/hit
    // that lit it, whatever happens to the release event.
    // Fixed size, no pop scaling.
    for (let lane = 0; lane < 4; lane++) {
      const cx = laneCenterX(lane, judgeY);
      const baseR = Math.min(40, laneWidthAt(judgeY) * 0.37);
      const flash = flashRef.current[lane];
      const r = baseR;
      const pressed =
        pressedRef.current[lane] &&
        perfNow < (pressedUntilRef.current[lane] ?? 0);
      const variant = pressed
        ? "pressed"
        : perfNow < (flash?.until ?? 0)
          ? "flash"
          : "idle";
      const sprite = receptorSprite(lane, variant);
      const dest = RECEPTOR_SPRITE_SIZE * (r / RECEPTOR_SPRITE_R);
      ctx.drawImage(sprite, cx - dest / 2, judgeY - dest / 2, dest, dest);
    }

  };

  return (
    <div
      className="fixed inset-0 z-50 text-white"
      role="dialog"
      aria-label={`練團室演奏 ${song.title}`}
      style={{
        background:
          "radial-gradient(120% 70% at 50% -10%, #3b1a63 0%, #170a30 52%, #0b0518 100%)",
      }}
    >
      <div className="mx-auto flex h-[100dvh] w-full max-w-[560px] flex-col pb-safe">
        {/* Header */}
        <div className="flex items-center gap-2 px-3 pb-1 pt-safe">
          <div className="min-w-0 flex-1 pt-2">
            <p className="flex items-center gap-2 truncate text-[15px] font-black leading-tight">
              {song.title}
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-black tracking-wide text-white/70 ring-1 ring-white/15">
                {song.band}
              </span>
            </p>
            <div className="relative mt-2 h-1.5 overflow-visible rounded-full bg-white/12 shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)]">
              <div
                ref={progressBarRef}
                className="h-full rounded-full bg-gradient-to-r from-[#e58bb1] via-[#ffd98a] to-[#e5484d]"
                style={{ width: "0%" }}
              />
              <span
                ref={progressDotRef}
                className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ffe9bd]"
                style={{ left: "0%" }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={togglePause}
            aria-label={paused ? "繼續演奏" : "暫停"}
            className="mt-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] ring-1 ring-white/20 transition-transform active:scale-95"
          >
            {paused ? <Play size={18} aria-hidden /> : <Pause size={18} aria-hidden />}
          </button>
          <button
            type="button"
            onClick={() => {
              if (!pausedRef.current) pauseRun();
              setQuitConfirm(true);
            }}
            aria-label="放棄這次演奏"
            className="mt-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] ring-1 ring-white/20 transition-transform active:scale-95"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        {/* Playfield — the whole area is the touch surface; the four
            receptors sit near the bottom of it. */}
        <div
          ref={fieldRef}
          className="relative min-h-0 flex-1 touch-none select-none"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onContextMenu={(e) => e.preventDefault()}
        >
          <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden />

          {/* Combo + judgement: top right of the playfield,
              at half their original size (combo 46→23px, judgement
              27→13.5px; the small COMBO / FAST·SLOW labels floor
              at 8px so they stay readable). The combo line's height
              is reserved so the judgement doesn't jump when a combo
              starts or breaks. Plain text updates only — no pop
              animation (frame-stability fix). */}
          {/* Static nodes painted imperatively by paintCombo /
              showJudge (2026-12-17 lag fix) — no React re-render
              per hit. Visibility (not display) keeps the layout
              reserved exactly as the conditional render did. */}
          <div className="pointer-events-none absolute right-3 top-2 z-20 flex flex-col items-end text-right">
            <div className="flex h-[23px] items-start justify-end">
              <p
                ref={comboElRef}
                className="origin-right text-[23px] font-black leading-none tabular-nums text-white"
                style={{ visibility: "hidden" }}
              >
                <span ref={comboNumRef}>0</span>
                <span className="ml-1 align-middle text-[8px] font-black tracking-[0.25em] text-white/70">
                  COMBO
                </span>
              </p>
            </div>
            <div
              ref={judgeElRef}
              className="mt-0.5 origin-right"
              style={{ visibility: "hidden" }}
            >
              <p
                ref={judgeTextRef}
                className="text-[13.5px] font-black leading-tight tracking-[0.18em]"
              >
                PERFECT
              </p>
              <p
                ref={judgeTimingRef}
                className="text-[8px] font-black leading-tight tracking-[0.35em]"
                style={{
                  display: "none",
                  textShadow: "0 1px 3px rgba(0,0,0,0.7)",
                }}
              />
            </div>
          </div>

          {needTap && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 text-xl font-black backdrop-blur-[2px]"
              onClick={() => {
                setNeedTap(false);
                updateRhythmRun("playing", now());
                // This tap is the gesture the refused start
                // needed: re-run the lead-in from the top.
                startPlayback();
              }}
            >
              點我開始演奏
            </button>
          )}

          {paused && !quitConfirm && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-black/55 backdrop-blur-[3px]">
              <p className="text-3xl font-black tracking-widest drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)]">暫停中</p>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={togglePause}
                className="flex min-h-[52px] items-center gap-2 rounded-2xl bg-gradient-to-b from-[#f0565b] to-[#c2253c] px-6 text-base font-black shadow-[0_8px_24px_rgba(229,72,77,0.45),inset_0_1px_0_rgba(255,255,255,0.35)] transition-transform active:scale-[0.97]"
              >
                <Play size={18} aria-hidden /> 繼續演奏
              </button>
            </div>
          )}

          {quitConfirm && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-black/65 px-6 text-center backdrop-blur-[3px]">
              <p className="text-xl font-black">放棄這次演奏？</p>
              <p className="text-sm font-bold text-white/65">這次的紀錄不會保存喔。</p>
              <div className="grid w-full max-w-xs grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={quit}
                  className="min-h-[52px] rounded-2xl bg-gradient-to-b from-[#f0565b] to-[#c2253c] px-3 text-[15px] font-black shadow-[0_8px_24px_rgba(229,72,77,0.4),inset_0_1px_0_rgba(255,255,255,0.35)] transition-transform active:scale-[0.97]"
                >
                  放棄
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => {
                    setQuitConfirm(false);
                    if (pausedRef.current) togglePause();
                  }}
                  className="min-h-[52px] rounded-2xl bg-white/12 px-3 text-[15px] font-black ring-1 ring-white/25 backdrop-blur transition-transform active:scale-[0.97]"
                >
                  繼續打
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** "#rrggbb" + alpha -> rgba() string. Non-hex colours pass through. */
function hexA(hex: string, alpha: number): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${Math.min(1, Math.max(0, alpha))})`;
}

// Pre-rendered stage background + note pill sprites (2026-12-15
// perf pass): gradient fills per note per frame were a
// measurable slice of the opening hitch on phones. Frame-
// stability fix: sprites are flat (no baked glow, no padding),
// so each blit covers exactly the pill and nothing more.
let stageCache: { key: string; canvas: HTMLCanvasElement } | null = null;
const noteSpriteCache = new Map<string, HTMLCanvasElement>();
// Sprite geometry: the pill itself at 2x (200x46), no padding.
const NOTE_SPRITE_W = 200;
const NOTE_SPRITE_H = 46;
const NOTE_PILL_W = 200;
const NOTE_PILL_H = 46;

function noteSprite(color: string, missed: boolean): HTMLCanvasElement {
  const key = `${color}|${missed ? 1 : 0}`;
  const cached = noteSpriteCache.get(key);
  if (cached) return cached;
  const sprite = document.createElement("canvas");
  sprite.width = NOTE_SPRITE_W;
  sprite.height = NOTE_SPRITE_H;
  const ctx = sprite.getContext("2d");
  if (ctx) {
    const cx = NOTE_SPRITE_W / 2;
    const cy = NOTE_SPRITE_H / 2;
    const grad = ctx.createLinearGradient(0, cy - NOTE_PILL_H / 2, 0, cy + NOTE_PILL_H / 2);
    grad.addColorStop(0, hexA("#ffffff", missed ? 0.25 : 0.5));
    grad.addColorStop(0.35, color);
    grad.addColorStop(1, color);
    ctx.fillStyle = grad;
    roundRect(ctx, cx - NOTE_PILL_W / 2, cy - NOTE_PILL_H / 2, NOTE_PILL_W, NOTE_PILL_H, NOTE_PILL_H / 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 2.4;
    roundRect(ctx, cx - NOTE_PILL_W / 2, cy - NOTE_PILL_H / 2, NOTE_PILL_W, NOTE_PILL_H, NOTE_PILL_H / 2);
    ctx.stroke();
    // Glossy highlight along the top.
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    roundRect(ctx, cx - NOTE_PILL_W / 2 + 10, cy - NOTE_PILL_H / 2 + 6, NOTE_PILL_W - 20, 10, 5);
    ctx.fill();
  }
  noteSpriteCache.set(key, sprite);
  return sprite;
}

function drawNotePill(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  color: string,
  missed: boolean,
) {
  const h = 23;
  const destW = w * (NOTE_SPRITE_W / NOTE_PILL_W);
  const destH = h * (NOTE_SPRITE_H / NOTE_PILL_H);
  ctx.drawImage(noteSprite(color, missed), cx - destW / 2, cy - destH / 2, destW, destH);
}

// Receptor sprites (2026-12-17 lag fix): flat double-ring
// circles, one per lane × variant (idle / pressed / flash).
// Drawn at 2x around a 40px radius with minimal padding (the
// glow and its 30px pad were removed in the frame-stability
// fix); flash reads as a brighter, thicker ring.
const RECEPTOR_SPRITE_R = 40;
const RECEPTOR_SPRITE_PAD = 4;
const RECEPTOR_SPRITE_SIZE = (RECEPTOR_SPRITE_R + RECEPTOR_SPRITE_PAD) * 2;
const receptorSpriteCache = new Map<string, HTMLCanvasElement>();

function receptorSprite(
  lane: number,
  variant: "idle" | "pressed" | "flash",
): HTMLCanvasElement {
  const key = `${lane}|${variant}`;
  const cached = receptorSpriteCache.get(key);
  if (cached) return cached;
  const color = LANE_COLORS[lane] ?? "#fff";
  const pressed = variant === "pressed";
  const sprite = document.createElement("canvas");
  sprite.width = RECEPTOR_SPRITE_SIZE * 2;
  sprite.height = RECEPTOR_SPRITE_SIZE * 2;
  const ctx = sprite.getContext("2d");
  if (ctx) {
    ctx.scale(2, 2);
    const c = RECEPTOR_SPRITE_SIZE / 2;
    const r = RECEPTOR_SPRITE_R;
    const fill = ctx.createRadialGradient(c, c - r * 0.35, r * 0.1, c, c, r);
    if (pressed) {
      fill.addColorStop(0, hexA("#ffffff", 0.85));
      fill.addColorStop(0.45, hexA(color, 0.9));
      fill.addColorStop(1, hexA(color, 0.65));
    } else {
      fill.addColorStop(0, "rgba(255,255,255,0.14)");
      fill.addColorStop(0.7, "rgba(20,10,40,0.55)");
      fill.addColorStop(1, "rgba(10,5,24,0.75)");
    }
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.strokeStyle = hexA(color, variant === "idle" ? 0.85 : 1);
    ctx.lineWidth = variant === "flash" ? 4.5 : 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(c, c, r * 0.76, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(c, c, Math.max(3, r * 0.13), 0, Math.PI * 2);
    ctx.fillStyle = pressed ? "#ffffff" : hexA(color, 0.9);
    ctx.fill();
  }
  receptorSpriteCache.set(key, sprite);
  return sprite;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
