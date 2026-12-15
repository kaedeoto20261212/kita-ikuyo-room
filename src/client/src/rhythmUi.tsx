// 練團室 rhythm game (2026-12-15): four-lane falling-note game,
// single expert chart per song, 22 songs （青春情結 plus the 13
// 結束樂團 songs 玩家 supplied one by one later the same day,
// then INMU KING / AI that night, then four Las Vegas songs:
// 在混亂中迷失、蹦蹦跳跳、正要清醒、讓我聽見， then three
// 聯合公園 songs: 昏厥、麻木感、新界）. The Las Vegas
// charts change tempo mid-song; their beat lines are drawn per
// tempo segment (chart.beatSegments, see rhythmChart.ts). 單點 / 連點 (same-lane
// repeats) / 雙押 (double notes) only: 滑鍵 and 長按 were both
// removed 2026-12-15 (玩家: 打起來好不順 / 手感怪怪的）. The 14
// 結束樂團 charts are exactly 700 notes; INMU KING, the four
// Las Vegas songs and the three 聯合公園 songs follow 玩家's
// new-song density rule (200 notes/minute ±10%, halved from
// 400 the night they were added because the dense charts
// lagged) at 824 / 774 / 722 / 733 / 782 / 561 / 624 / 894
// notes — see rhythmChart.ts. The song list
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
// retreated up the lanes. Now the song is fetched and decoded
// into an AudioBuffer after 演奏 is tapped (the list itself loads
// no audio; downloads stream with a percent on the button and
// persist on-device — see rhythmSongLoader.ts), played through
// WebAudio scheduled at an exact context time, and the
// song clock is ctx.currentTime minus that start — monotonic
// and sample-accurate, with pause as ctx.suspend(). A fixed
// output-latency compensation shifts both the visuals and
// judgement so a note lands on the line when its beat is
// actually heard on a phone speaker. Inputs are judged at their
// event timestamp, not when the handler runs. Windows are
// PERFECT ±70ms / GOOD ±150ms, and a GOOD shows a small
// FAST/SLOW so the player can feel which side they are on.

import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
Coins, Gem, Guitar, Pause, Play, RotateCcw, X,
} from "lucide-react";
import { api, type ApiResponse } from "./api";
import { RHYTHM_CHARTS, type ChartNote, type RhythmChart } from "./rhythmChart";
import {
  fetchSongBytes,
  type SongBytesResult,
  type SongLoadProgress,
} from "./rhythmSongLoader";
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
// Deterministic starfield for the stage backdrop.
const STARS = Array.from({ length: 70 }, (_, i) => ({
  x: ((i * 137.5) % 100) / 100,
  y: ((i * 89.3 + 17) % 100) / 100,
  r: 0.6 + ((i * 53) % 10) / 7,
  phase: (i % 12) / 12,
}));

type Judge = "perfect" | "good" | "miss";
type Timing = "FAST" | "SLOW" | null;
type RuntimeNote = ChartNote & {
  status: "pending" | "hit" | "miss";
  judge: Judge | null;
  timing: Timing;
};
type Counts = { perfect: number; good: number; miss: number; maxCombo: number };
type Particle = {
  x: number; y: number; vx: number; vy: number;
  life: number; maxLife: number; size: number; color: string; spark: boolean;
};
type Ring = { lane: number; start: number; color: string; strength: number };

const JUDGE_STYLE: Record<Judge, { text: string; color: string; glow: string }> = {
  perfect: { text: "PERFECT", color: "#ffd98a", glow: "rgba(255,190,80,0.85)" },
  good: { text: "GOOD", color: "#7ee2b8", glow: "rgba(80,230,170,0.7)" },
  miss: { text: "MISS", color: "#9aa3b2", glow: "rgba(120,130,150,0.5)" },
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

// Song playback through WebAudio (2026-12-15): the mp3 is fetched
// and decoded into an AudioBuffer before the run starts, and the
// game clock runs on ctx.currentTime — see the timing note at
// the top of the file. With 22 songs in the list, decoding
// everything up front would fetch ~75MB and hold 14 PCM buffers,
// so songs load strictly on demand: opening the list requests no
// audio at all (the old first-song preload stole bandwidth from
// whichever song was actually tapped and doubled the wait —
// removed 2026-12-15). Tapping 演奏 loads just that song: the
// button streams a percent, then 解碼中， and the run starts the
// moment it is decoded — the playfield never opens on a
// half-loaded song, which is what caused the original lag.
// Downloaded bytes persist on-device (Cache Storage → IndexedDB,
// 8 songs / 48MB LRU — rhythmSongLoader.ts), so a replayed song
// skips the network and only pays decode. Decoded buffers are
// cached module-wide (LRU of 4, unchanged), so recent songs
// start instantly.
let songCtx: AudioContext | null = null;
const songBuffers = new Map<string, AudioBuffer>();
const MAX_CACHED_SONGS = 4;
// Songs whose last bytes failed to decode: the next attempt
// refetches with cache:"reload" instead of trusting any cache.
const decodeFailedSongs = new Set<string>();

interface SongLoadEntry {
  controller: AbortController;
  listeners: Set<(progress: SongLoadProgress) => void>;
  lastProgress: SongLoadProgress | null;
  promise: Promise<AudioBuffer>;
}
const songLoads = new Map<string, SongLoadEntry>();

function songAudioCtx(): AudioContext | null {
  try {
    if (!songCtx) {
      const AC = window.AudioContext
        ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      songCtx = new AC();
    }
    return songCtx;
  } catch {
    return null;
  }
}

function cachedSongBuffer(songId: string): AudioBuffer | null {
  return songBuffers.get(songId) ?? null;
}

function rememberSongBuffer(songId: string, buffer: AudioBuffer): void {
  songBuffers.delete(songId);
  songBuffers.set(songId, buffer);
  while (songBuffers.size > MAX_CACHED_SONGS) {
    const oldest = songBuffers.keys().next().value;
    if (oldest === undefined) break;
    songBuffers.delete(oldest);
  }
}

/** Let the button paint 解碼中 before decode work begins. */
function paintTick(): Promise<void> {
  return Promise.race([
    new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
    new Promise<void>((resolve) => setTimeout(resolve, 50)),
  ]);
}

async function decodeSongBytes(
  ctx: AudioContext,
  result: SongBytesResult,
  report: (progress: SongLoadProgress) => void,
): Promise<AudioBuffer> {
  report({ phase: "decoding" });
  await paintTick();
  // Decode a copy: decodeAudioData may detach the buffer it is
  // given, and the original is still needed for the background
  // persistent-cache write.
  return ctx.decodeAudioData(result.bytes.slice(0));
}

async function loadSongInternal(
  songId: string,
  entry: SongLoadEntry,
): Promise<AudioBuffer> {
  const ctx = songAudioCtx();
  const url = SONG_AUDIO[songId];
  if (!ctx || !url) throw new Error("song unavailable");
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
  const forceReload = decodeFailedSongs.has(songId);
  let result = await fetchSongBytes(url, {
    currentUrls,
    onProgress: report,
    signal: entry.controller.signal,
    forceReload,
  });
  let buffer: AudioBuffer;
  try {
    buffer = await decodeSongBytes(ctx, result, report);
  } catch (decodeError) {
    if (result.source === "network" || forceReload) {
      decodeFailedSongs.add(songId);
      throw decodeError;
    }
    // A persistent copy that no longer decodes is corrupt: delete
    // it and refetch once past every cache, then decode that.
    await result.invalidate().catch(() => undefined);
    result = await fetchSongBytes(url, {
      currentUrls,
      onProgress: report,
      signal: entry.controller.signal,
      forceReload: true,
    });
    try {
      buffer = await decodeSongBytes(ctx, result, report);
    } catch (retryError) {
      decodeFailedSongs.add(songId);
      throw retryError;
    }
  }
  decodeFailedSongs.delete(songId);
  rememberSongBuffer(songId, buffer);
  // Persist in the background: the run starts now, the cache
  // write (best-effort) finishes whenever it finishes.
  if (result.persist) {
    void result.persist().catch(() => undefined);
  }
  return buffer;
}

/**
 * Load + decode one song (deduped, memory-LRU-cached), reporting
 * download percent / decoding to the caller. The caller's signal
 * aborts the download (dialog closed mid-load).
 */
function loadSong(
  songId: string,
  onProgress?: (progress: SongLoadProgress) => void,
  signal?: AbortSignal,
): Promise<AudioBuffer> {
  const cached = songBuffers.get(songId);
  if (cached) {
    // Refresh LRU position.
    rememberSongBuffer(songId, cached);
    return Promise.resolve(cached);
  }
  let entry = songLoads.get(songId);
  if (!entry) {
    entry = {
      controller: new AbortController(),
      listeners: new Set(),
      lastProgress: null,
      // Replaced immediately below, before any caller can await it.
      promise: Promise.resolve(undefined as unknown as AudioBuffer),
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

/** Call from the 演奏 tap so the song context is unlocked by the gesture. */
function primeSongAudio(): void {
  const ctx = songAudioCtx();
  if (ctx && ctx.state === "suspended") void ctx.resume().catch(() => undefined);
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
}: {
  data: Room;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [phase, setPhase] = useState<"list" | "playing" | "result">("list");
  const [runId, setRunId] = useState(0);
  const [result, setResult] = useState<RhythmResult | null>(null);
  const [localCounts, setLocalCounts] = useState<Counts | null>(null);
  const [saveError, setSaveError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // The one song currently loading (percent null = 載入中…,
  // decoding = 解碼中）; while set, every 演奏 button is disabled
  // so downloads never compete for bandwidth.
  const [loadState, setLoadState] = useState<{
    id: string;
    percent: number | null;
    decoding: boolean;
  } | null>(null);
  const loadingId = loadState?.id ?? null;
  const [loadErrorId, setLoadErrorId] = useState<string | null>(null);
  // Load token: bumped on every start and on unmount, so a load
  // that finishes after the dialog closed can never start a run.
  const loadTokenRef = useRef(0);
  const mountedRef = useRef(true);
  const activeLoadRef = useRef<AbortController | null>(null);
  const song: Song | undefined =
    data.rhythm.songs.find((s) => s.id === selectedId) ?? data.rhythm.songs[0];
  const chart: RhythmChart | undefined = song ? RHYTHM_CHARTS[song.id] : undefined;
  const buffer = song ? cachedSongBuffer(song.id) : null;

  useEffect(() => {
    mountedRef.current = true;
    // Opening the list loads no audio: songs fetch on tap only.
    stopVoice();
    return () => {
      mountedRef.current = false;
      loadTokenRef.current += 1;
      activeLoadRef.current?.abort();
      activeLoadRef.current = null;
    };
  }, []);

  const finish = useMutation({
    mutationFn: (counts: Counts) =>
      api.finishRhythm({
        songId: song?.id ?? "seisyun_complex",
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

  const startRun = (target: Song) => {
    if (loadingId !== null) return;
    primeHitAudio();
    primeSongAudio();
    const token = ++loadTokenRef.current;
    setSelectedId(target.id);
    setResult(null);
    setLocalCounts(null);
    setSaveError("");
    setLoadErrorId(null);
    if (cachedSongBuffer(target.id)) {
      setRunId((v) => v + 1);
      setPhase("playing");
      return;
    }
    // Not decoded yet: load just this song (percent / 解碼中 on
    // its button), then start the run as soon as it is ready.
    const controller = new AbortController();
    activeLoadRef.current = controller;
    setLoadState({ id: target.id, percent: null, decoding: false });
    loadSong(
      target.id,
      (progress) => {
        if (!mountedRef.current || loadTokenRef.current !== token) return;
        setLoadState({
          id: target.id,
          percent: progress.phase === "loading" ? progress.percent : null,
          decoding: progress.phase === "decoding",
        });
      },
      controller.signal,
    )
      .then(() => {
        if (!mountedRef.current || loadTokenRef.current !== token) return;
        if (activeLoadRef.current === controller) activeLoadRef.current = null;
        setLoadState(null);
        setRunId((v) => v + 1);
        setPhase("playing");
      })
      .catch(() => {
        if (!mountedRef.current || loadTokenRef.current !== token) return;
        if (activeLoadRef.current === controller) activeLoadRef.current = null;
        setLoadState(null);
        setLoadErrorId(target.id);
      });
  };

  if (phase === "playing" && song && chart && buffer) {
    return (
      <RhythmGame
        key={runId}
        song={song}
        chart={chart}
        buffer={buffer}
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
            {song.title}・{song.band}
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
              onClick={() => startRun(song)}
              disabled={loadingId !== null}
              className="flex min-h-[52px] items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-b from-[#f0565b] to-[#c2253c] px-3 text-[15px] font-black text-white shadow-[0_8px_24px_rgba(229,72,77,0.45),inset_0_1px_0_rgba(255,255,255,0.35)] transition-transform active:scale-[0.97] disabled:opacity-70"
            >
              <RotateCcw size={17} aria-hidden />{" "}
              {loadState?.id === song.id
                ? loadState.decoding
                  ? "解碼中"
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
          <h2 className="flex-1 text-xl font-black">練團室</h2>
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
          {data.rhythm.songs.map((s) => (
            <div
              key={s.id}
              className="flex items-center gap-3 rounded-3xl bg-gradient-to-br from-black/[0.05] to-black/[0.02] px-4 py-3.5 ring-1 ring-black/[0.04] dark:from-white/[0.09] dark:to-white/[0.04] dark:ring-white/10"
            >
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-[17px] font-black leading-snug">
                  {s.title}
                  {s.ap ? (
                    <span className="rounded-md bg-gradient-to-b from-[#f0565b] to-[#c2253c] px-1.5 py-0.5 text-[11px] font-black tracking-wider text-white shadow-[0_3px_10px_rgba(229,72,77,0.5)]">
                      AP
                    </span>
                  ) : s.fc ? (
                    <span className="rounded-md bg-gradient-to-b from-[#2fbf7f] to-[#178a56] px-1.5 py-0.5 text-[11px] font-black tracking-wider text-white shadow-[0_3px_10px_rgba(34,160,107,0.5)]">
                      FC
                    </span>
                  ) : null}
                </p>
                <p className="mt-0.5 text-sm font-bold text-[var(--dim)]">{s.band}</p>
                {s.plays > 0 && (
                  <p className="mt-1 text-xs font-bold tabular-nums text-[var(--dim)]">
                    MAX {s.bestCombo} COMBO・打過 {s.plays} 次
                  </p>
                )}
                {!s.rewardClaimed && (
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
                onClick={() => startRun(s)}
                disabled={loadingId !== null}
                aria-label={
                  loadState?.id === s.id
                    ? loadState.decoding
                      ? `解碼中 ${s.title}`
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
                  loadState.decoding ? (
                    <span>解碼中</span>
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
                        loadState.decoding || loadState.percent === null
                          ? "animate-pulse"
                          : ""
                      }`}
                      style={{
                        width: loadState.decoding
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
          ))}
        </div>
      </div>
    </div>
  );
}

function RhythmGame({
  song,
  chart,
  buffer,
  onQuit,
  onFinish,
}: {
  song: Song;
  chart: RhythmChart;
  buffer: AudioBuffer;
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
  // WebAudio playback: the buffer source and the ctx.currentTime
  // at which song time 0 sounds. The clock is derived from these
  // two alone — monotonic, no re-anchoring (see header note).
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const startCtxTimeRef = useRef<number | null>(null);
  const lastNowRef = useRef(-Infinity);
  const finishedRef = useRef(false);
  const pausedRef = useRef(false);
  const pointersRef = useRef(new Map<number, { lane: number }>());
  const laneHeldRef = useRef([0, 0, 0, 0]);
  const pressedRef = useRef([false, false, false, false]);
  // Last hit flash per lane (performance.now + judgement) driving the
  // receptor pop, lane beam and glow.
  const flashRef = useRef<{ at: number; judge: Judge | "tap" }[]>(
    [0, 1, 2, 3].map(() => ({ at: 0, judge: "tap" as const })),
  );
  const particlesRef = useRef<Particle[]>([]);
  const ringsRef = useRef<Ring[]>([]);
  const sizeRef = useRef({ w: 0, h: 0 });

  const [combo, setCombo] = useState(0);
  const [judge, setJudge] = useState<{ judge: Judge; timing: Timing; seq: number } | null>(null);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [quitConfirm, setQuitConfirm] = useState(false);
  const [needTap, setNeedTap] = useState(false);

  const now = (): number => {
    const ctx = songCtx;
    const startCtxTime = startCtxTimeRef.current;
    // Before the source is scheduled (a frame or two) the clock
    // holds at the lead-in start; once scheduled it is exactly
    // ctx.currentTime relative to the scheduled start. Pausing
    // suspends the context, which freezes currentTime, so the
    // clock freezes with it. The max() is a belt-and-braces
    // guard: the clock must never run backwards, whatever the
    // audio pipeline does.
    const t =
      ctx && startCtxTime !== null
        ? ctx.currentTime - startCtxTime - OUTPUT_LATENCY_SEC
        : -LEAD_IN_MS / 1000 - OUTPUT_LATENCY_SEC;
    if (t > lastNowRef.current) lastNowRef.current = t;
    return lastNowRef.current;
  };

  // Judge an input at the moment it happened, not when React got to
  // the handler — a frame of handler delay is a big slice of ±70ms.
  const eventSongTime = (timeStamp: number): number => {
    const lagSec = Math.min(0.12, Math.max(0, (performance.now() - timeStamp) / 1000));
    return now() - lagSec;
  };

  const showJudge = (j: Judge, timing: Timing = null) =>
    setJudge((prev) => ({ judge: j, timing, seq: (prev?.seq ?? 0) + 1 }));

  const addCombo = () => {
    comboRef.current += 1;
    countsRef.current.maxCombo = Math.max(
      countsRef.current.maxCombo,
      comboRef.current,
    );
    setCombo(comboRef.current);
  };

  const breakCombo = () => {
    comboRef.current = 0;
    setCombo(0);
  };

  const burst = (lane: number, j: Judge) => {
    const { w, h } = sizeRef.current;
    if (!w) return;
    const x = ((lane + 0.5) / 4) * w;
    const y = h - JUDGE_Y_FROM_BOTTOM;
    const laneColor = LANE_COLORS[lane] ?? "#fff";
    const count = j === "perfect" ? 18 : 11;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const speed = 70 + Math.random() * (j === "perfect" ? 170 : 120);
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 70,
        life: 0.45,
        maxLife: 0.45,
        size: 1.8 + Math.random() * 2.6,
        color: j === "perfect" && i % 3 === 0 ? "#ffd98a" : laneColor,
        spark: j === "perfect" && i % 4 === 0,
      });
    }
    ringsRef.current.push({
      lane,
      start: performance.now(),
      color: j === "perfect" ? "#ffd98a" : laneColor,
      strength: j === "perfect" ? 1 : 0.75,
    });
  };

  const resolveHit = (note: RuntimeNote, j: Judge) => {
    note.status = "hit";
    countsRef.current[j] += 1;
    addCombo();
    showJudge(j, note.timing);
    flashRef.current[note.lane] = { at: performance.now(), judge: j };
    burst(note.lane, j);
    playHitSound(j, note.lane);
  };

  const resolveMiss = (note: RuntimeNote) => {
    note.status = "miss";
    countsRef.current.miss += 1;
    breakCombo();
    showJudge("miss");
  };

  const pressLane = (lane: number, timeStamp: number) => {
    if (pausedRef.current || finishedRef.current) return;
    laneHeldRef.current[lane] = (laneHeldRef.current[lane] ?? 0) + 1;
    pressedRef.current[lane] = true;
    const t = eventSongTime(timeStamp);
    let best: RuntimeNote | null = null;
    let bestDt = Infinity;
    let bestSigned = 0;
    for (const n of notesRef.current) {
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
      // Empty tap: a faint ripple so the player can see the input
      // registered even when no note was there.
      flashRef.current[lane] = { at: performance.now(), judge: "tap" };
      ringsRef.current.push({
        lane,
        start: performance.now(),
        color: "rgba(255,255,255,0.55)",
        strength: 0.35,
      });
      return;
    }
    const j: Judge = bestDt <= PERFECT_SEC ? "perfect" : "good";
    best.judge = j;
    best.timing = j === "good" ? (bestSigned < 0 ? "FAST" : "SLOW") : null;
    resolveHit(best, j);
  };

  const releaseLane = (lane: number) => {
    laneHeldRef.current[lane] = Math.max(0, (laneHeldRef.current[lane] ?? 0) - 1);
    if ((laneHeldRef.current[lane] ?? 0) > 0) return;
    pressedRef.current[lane] = false;
  };

  const laneFromClientX = (clientX: number): number => {
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return 0;
    const ratio = (clientX - rect.left) / rect.width;
    return Math.min(3, Math.max(0, Math.floor(ratio * 4)));
  };

  const onPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    const lane = laneFromClientX(e.clientX);
    pointersRef.current.set(e.pointerId, { lane });
    pressLane(lane, e.timeStamp);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const pointer = pointersRef.current.get(e.pointerId);
    pointersRef.current.delete(e.pointerId);
    if (pointer) releaseLane(pointer.lane);
  };

  const togglePause = () => {
    const ctx = songCtx;
    if (!ctx || startCtxTimeRef.current === null) return;
    if (pausedRef.current) {
      pausedRef.current = false;
      setPaused(false);
      void ctx.resume().catch(() => undefined);
    } else {
      pausedRef.current = true;
      setPaused(true);
      // Suspending freezes ctx.currentTime, so the song clock
      // and the notes hold exactly in place.
      void ctx.suspend().catch(() => undefined);
    }
  };

  const stopSource = () => {
    const source = sourceRef.current;
    sourceRef.current = null;
    if (source) {
      try {
        source.stop();
      } catch {
        // Already stopped.
      }
      source.disconnect();
    }
    // Never leave the shared song context suspended behind us.
    if (songCtx && songCtx.state === "suspended") {
      void songCtx.resume().catch(() => undefined);
    }
  };

  const quit = () => {
    finishedRef.current = true;
    stopSource();
    onQuit();
  };

  // Keyboard input.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const lane = KEY_TO_LANE[e.key.toLowerCase()];
      if (lane === undefined) return;
      e.preventDefault();
      pressLane(lane, e.timeStamp);
    };
    const up = (e: KeyboardEvent) => {
      const lane = KEY_TO_LANE[e.key.toLowerCase()];
      if (lane === undefined) return;
      releaseLane(lane);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-pause when the tab/app is hidden mid-song.
  useEffect(() => {
    const onVis = () => {
      if (
        document.hidden &&
        startCtxTimeRef.current !== null &&
        !pausedRef.current &&
        !finishedRef.current
      ) {
        pausedRef.current = true;
        setPaused(true);
        void songCtx?.suspend().catch(() => undefined);
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // Main loop: schedule playback, miss sweep, drawing.
  // The song buffer was fully decoded before this screen opened,
  // so scheduling here is instant; the source is set to
  // start one lead-in from now on the context clock, which also
  // means a still-suspended context simply delays the start
  // (currentTime does not advance) instead of desyncing.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = songAudioCtx();
    if (!canvas || !ctx) return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    const startAt = ctx.currentTime + LEAD_IN_MS / 1000;
    startCtxTimeRef.current = startAt;
    sourceRef.current = source;
    source.start(startAt);
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => setNeedTap(true));
    }

    let raf = 0;
    let lastProgressAt = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const perfNow = performance.now();
      const t = now();

      if (!pausedRef.current && !finishedRef.current) {
        for (const n of notesRef.current) {
          if (n.t - t > APPROACH_SEC) break;
          if (n.status === "pending" && t > n.t + GOOD_SEC) {
            resolveMiss(n);
          }
        }
        if (t >= chart.endAtSec) {
          finishedRef.current = true;
          stopSource();
          // Any note somehow unjudged counts as a miss.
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

      if (perfNow - lastProgressAt > 250) {
        lastProgressAt = perfNow;
        setProgress(Math.min(1, Math.max(0, t / chart.endAtSec)));
      }
      draw(canvas, t);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      stopSource();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const draw = (canvas: HTMLCanvasElement, t: number) => {
    const parent = canvas.parentElement;
    if (!parent) return;
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    if (w === 0 || h === 0) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    sizeRef.current = { w, h };
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const perfNow = performance.now();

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

    // Static stage (background gradient, spotlight, lane tints,
    // separators, vignette) is pre-rendered once per size into an
    // offscreen canvas: rebuilding a dozen gradients every frame
    // was part of the opening hitch on phones. Per frame we only
    // blit it, twinkle the stars, and overlay lane flashes.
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
      }
      stageCache = { key: bgKey, canvas: off };
    }
    ctx.drawImage(stageCache.canvas, 0, 0, w, h);
    for (const star of STARS) {
      const twinkle = 0.10 + 0.16 * (0.5 + 0.5 * Math.sin(perfNow / 900 + star.phase * Math.PI * 2));
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(star.x * w, star.y * h, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Lane flash / press brightening over the cached tints.
    for (let lane = 0; lane < 4; lane++) {
      const flashAge = perfNow - (flashRef.current[lane]?.at ?? 0);
      const flash = flashAge < 220 ? 1 - flashAge / 220 : 0;
      const pressed = pressedRef.current[lane];
      const alpha = flash * 0.16 + (pressed ? 0.07 : 0);
      if (alpha <= 0.003) continue;
      const color = LANE_COLORS[lane] ?? "#fff";
      ctx.beginPath();
      ctx.moveTo(edgeX(lane, 0), 0);
      ctx.lineTo(edgeX(lane + 1, 0), 0);
      ctx.lineTo(edgeX(lane + 1, judgeY + 44), judgeY + 44);
      ctx.lineTo(edgeX(lane, judgeY + 44), judgeY + 44);
      ctx.closePath();
      const laneGrad = ctx.createLinearGradient(0, 0, 0, judgeY + 44);
      laneGrad.addColorStop(0, hexA(color, alpha * 0.35));
      laneGrad.addColorStop(1, hexA(color, alpha));
      ctx.fillStyle = laneGrad;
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

    // Judgement line: gold, glowing, fading out at the edges.
    const lineGrad = ctx.createLinearGradient(0, 0, w, 0);
    lineGrad.addColorStop(0, "rgba(255,217,138,0)");
    lineGrad.addColorStop(0.12, "rgba(255,217,138,0.75)");
    lineGrad.addColorStop(0.5, "rgba(255,236,190,0.95)");
    lineGrad.addColorStop(0.88, "rgba(255,217,138,0.75)");
    lineGrad.addColorStop(1, "rgba(255,217,138,0)");
    ctx.save();
    ctx.shadowColor = "rgba(255,200,100,0.8)";
    ctx.shadowBlur = 10;
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, judgeY);
    ctx.lineTo(w, judgeY);
    ctx.stroke();
    ctx.restore();

    // Notes (under the receptors so hits read cleanly).
    for (const n of notesRef.current) {
      if (n.t - t > APPROACH_SEC) break;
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

    // The four receptors: double-ring glass circles that fill and
    // pop when pressed or hit.
    for (let lane = 0; lane < 4; lane++) {
      const color = LANE_COLORS[lane] ?? "#fff";
      const cx = laneCenterX(lane, judgeY);
      const baseR = Math.min(40, laneWidthAt(judgeY) * 0.37);
      const flash = flashRef.current[lane];
      const flashAge = perfNow - (flash?.at ?? 0);
      const pop =
        flashAge < 190 && flash?.judge !== "tap"
          ? 1 + (flash?.judge === "perfect" ? 0.2 : 0.13) * (1 - flashAge / 190)
          : 1;
      const r = baseR * pop;
      const pressed = pressedRef.current[lane];

      ctx.save();
      if (pressed || flashAge < 190) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 18;
      }
      // Glass fill.
      const fill = ctx.createRadialGradient(cx, judgeY - r * 0.35, r * 0.1, cx, judgeY, r);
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
      ctx.arc(cx, judgeY, r, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.restore();

      // Outer ring in the lane colour, inner hairline in white.
      ctx.beginPath();
      ctx.arc(cx, judgeY, r, 0, Math.PI * 2);
      ctx.strokeStyle = hexA(color, pressed ? 1 : 0.85);
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, judgeY, r * 0.76, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // Centre dot.
      ctx.beginPath();
      ctx.arc(cx, judgeY, Math.max(3, r * 0.13), 0, Math.PI * 2);
      ctx.fillStyle = pressed ? "#ffffff" : hexA(color, 0.9);
      ctx.fill();
    }

    // Expanding hit rings + particles, additive so they glow.
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ringsRef.current = ringsRef.current.filter((ring) => perfNow - ring.start < 380);
    for (const ring of ringsRef.current) {
      const p = (perfNow - ring.start) / 380;
      const ease = 1 - (1 - p) * (1 - p);
      const baseR = Math.min(40, laneWidthAt(judgeY) * 0.37);
      ctx.globalAlpha = (1 - p) * 0.85 * ring.strength;
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = 3.2 * (1 - p) + 0.8;
      ctx.beginPath();
      ctx.arc(
        laneCenterX(ring.lane, judgeY),
        judgeY,
        baseR * (1 + 1.15 * ease * ring.strength),
        0,
        Math.PI * 2,
      );
      ctx.stroke();
    }
    const dt = 1 / 60;
    particlesRef.current = particlesRef.current.filter((p) => p.life > 0);
    for (const p of particlesRef.current) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.spark) {
        const s = p.size * 2.4 * alpha + 1;
        ctx.fillRect(p.x - s, p.y - 1, s * 2, 2);
        ctx.fillRect(p.x - 1, p.y - s, 2, s * 2);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + alpha * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;

  };

  const comboTier =
    combo >= 300
      ? "bg-gradient-to-r from-[#ff8fa3] via-[#ffd98a] to-[#7ee2b8] bg-clip-text text-transparent"
      : combo >= 100
        ? "text-[#ffd98a]"
        : combo >= 50
          ? "text-[#ffe9bd]"
          : "text-white";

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
                className="h-full rounded-full bg-gradient-to-r from-[#e58bb1] via-[#ffd98a] to-[#e5484d] shadow-[0_0_10px_rgba(255,190,100,0.65)] transition-[width] duration-300"
                style={{ width: `${progress * 100}%` }}
              />
              <span
                className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ffe9bd] shadow-[0_0_8px_rgba(255,217,138,0.9)] transition-[left] duration-300"
                style={{ left: `${progress * 100}%` }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={togglePause}
            aria-label={paused ? "繼續演奏" : "暫停"}
            className="mt-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] ring-1 ring-white/20 backdrop-blur transition-transform active:scale-95"
          >
            {paused ? <Play size={18} aria-hidden /> : <Pause size={18} aria-hidden />}
          </button>
          <button
            type="button"
            onClick={() => {
              if (startCtxTimeRef.current !== null && !pausedRef.current) {
                pausedRef.current = true;
                setPaused(true);
                void songCtx?.suspend().catch(() => undefined);
              }
              setQuitConfirm(true);
            }}
            aria-label="放棄這次演奏"
            className="mt-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] ring-1 ring-white/20 backdrop-blur transition-transform active:scale-95"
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
              starts or breaks, and the pop animations grow from the
              right edge so they never spill off-screen. Keys must
              stay prefixed: combo and judge.seq both count up per
              hit, and bare numeric keys collide as siblings,
              orphaning old combo nodes that stack down the screen
              (2026-12-15 bug). */}
          <div className="pointer-events-none absolute right-3 top-2 z-20 flex flex-col items-end text-right">
            <div className="flex h-[23px] items-start justify-end">
              {combo >= 2 && (
                <p
                  key={`combo-${combo}`}
                  className={`rhythm-combo-pop origin-right text-[23px] font-black leading-none tabular-nums drop-shadow-[0_1px_7px_rgba(0,0,0,0.65)] ${comboTier}`}
                >
                  {combo}
                  <span className="ml-1 align-middle text-[8px] font-black tracking-[0.25em] text-white/70">
                    COMBO
                  </span>
                </p>
              )}
            </div>
            {judge && (
              <div key={`judge-${judge.seq}`} className="rhythm-judge-pop mt-0.5 origin-right">
                <p
                  className="text-[13.5px] font-black leading-tight tracking-[0.18em]"
                  style={{
                    color: JUDGE_STYLE[judge.judge].color,
                    textShadow: `0 0 8px ${JUDGE_STYLE[judge.judge].glow}, 0 1px 4px rgba(0,0,0,0.65)`,
                  }}
                >
                  {JUDGE_STYLE[judge.judge].text}
                </p>
                {judge.timing && (
                  <p
                    className="text-[8px] font-black leading-tight tracking-[0.35em]"
                    style={{
                      color: judge.timing === "FAST" ? "#7dd3fc" : "#fbbf24",
                      textShadow: "0 1px 3px rgba(0,0,0,0.7)",
                    }}
                  >
                    {judge.timing}
                  </p>
                )}
              </div>
            )}
          </div>

          {needTap && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 text-xl font-black backdrop-blur-[2px]"
              onClick={() => {
                setNeedTap(false);
                void songCtx?.resume().catch(() => setNeedTap(true));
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
// perf pass): shadowBlur and gradient fills per note per frame
// were a measurable slice of the opening hitch on phones.
let stageCache: { key: string; canvas: HTMLCanvasElement } | null = null;
const noteSpriteCache = new Map<string, HTMLCanvasElement>();
// Sprite geometry: pill drawn at 2x (200x46) centred in a
// 264x84 canvas so the baked glow has room.
const NOTE_SPRITE_W = 264;
const NOTE_SPRITE_H = 84;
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
    ctx.save();
    if (!missed) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 30;
    }
    const grad = ctx.createLinearGradient(0, cy - NOTE_PILL_H / 2, 0, cy + NOTE_PILL_H / 2);
    grad.addColorStop(0, hexA("#ffffff", missed ? 0.25 : 0.5));
    grad.addColorStop(0.35, color);
    grad.addColorStop(1, color);
    ctx.fillStyle = grad;
    roundRect(ctx, cx - NOTE_PILL_W / 2, cy - NOTE_PILL_H / 2, NOTE_PILL_W, NOTE_PILL_H, NOTE_PILL_H / 2);
    ctx.fill();
    ctx.restore();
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
