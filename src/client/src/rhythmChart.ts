// 練團室譜面 (two difficulties per song since 2026-12-18).
//
// Standing charting rule (玩家， 2026-12-19, supersedes the
// 2026-12-18 rule below): EVERY song — including every FUTURE
// song added to the 練團室 — is charted on a fixed quarter+eighth
// grid ONLY: every note sits on a quarter beat or an eighth
// offbeat （反拍 allowed), slot16 even, NO 16th notes or finer
// anywhere, on either difficulty. Long eighth streams （長連打）
// are frequent: 困難 forces full-eighth stream bars at chorus /
// climax peaks (passages of 16+ consecutive eighths, roughly one
// passage per 19 seconds of song, longest run capped ~32 so
// there is always a breather), 普通 gets 4-eighth mini-streams
// at chorus peaks (roughly one per 38 seconds). 雙押 (doubles,
// on strong beats) and offbeats are allowed; taps only — 單點 /
// 連點 / 雙押， NO hold notes （長按） and no 滑鍵. Two charts in
// one go per song: 普通 (normal) ~100 notes/minute of song
// length, tolerance -10%~+20% (90-120/minute), and 困難 (hard)
// ~250/minute, same tolerance (225-300/minute). Slow songs
// whose eighth grid cannot reach 250/minute (94-96 BPM: only
// ~190 eighth slots/minute exist) land below the range instead
// of cheating with 16ths — occupancy and strong-beat doubles
// are raised as far as they sensibly go (~205-210/minute for
// the four 94-96 BPM songs; 麻木感 110 BPM lands 239.7). The
// first 2 seconds of the music carry NO notes on either
// difficulty （玩家 2026-12-18: 「進去2秒後才開始隨著節奏有
// 打點」): the first note of every chart sits at t >= 2.0s.
// Method (the 青春情結 trial of 2026-12-19, then applied to
// all 29 songs the same day after 玩家 playtested it and said
// 「照這樣修正剩下全部的譜面吧，未來加的新歌也加入這個
// 規則」; density tolerance widened the same day: 「不到250也
// 沒差，-10%~+20%內的音符量都可以」): spectral-flux onset
// strength per eighth slot + per-bar energy quotas (audio RMS
// plus the previous chart's density contour, so quiet sections
// stay sparse and choruses stay dense), full-eighth stream bars
// forced at the peaks with a sparser breather bar after each
// passage, over-long runs broken by removing the weakest
// offbeat and compensating with a strong-beat double, doubles
// spread one per time segment on strong beats, lanes
// hand-alternating in streams and balanced overall. Tempos,
// offsets, tempo segments and endAtSec are unchanged from the
// previous charts; per-song note counts must match
// server/src/rhythm.ts noteCount / normalNoteCount. Records,
// first-clear rewards and FC/AP badges carry over untouched.
//
// (2026-12-19 same day: a single-song trial re-laning 那個樂團
// streams to ~75% same-lane / ~25% random switch was playtested
// by 玩家 and reverted — 「感覺不太好，還是還原上一版好了」 —
// both difficulties restored byte-for-byte to the hand-
// alternating version above, which is also the online version.)
//
// History: 青春情結 was first charted 2026-12-15 from the audio
// 玩家 supplied (190 BPM, offset 0.118s); 滑鍵 and then 長按 were
// both removed that day （打起來不順 / 手感怪怪的）. Density
// baselines moved 400 -> 200 (2026-12-15, dense charts lagged)
// -> 250/minute (2026-12-17, 長按 removed for good after a
// same-day revival whose tail judgement still bothered him).
// On 2026-12-18 普通 (100/minute) was added beside 困難
// (250/minute) for all songs and the first-2-seconds rule set;
// slow songs then charted on the 16th grid. On 2026-12-19
// 青春情結 alone was re-charted quarter+eighth as a trial
// （困難 851 notes = 248.9/minute, 11 stream passages of 16+,
// 普通 341 = 99.7/minute, six 4-eighth mini-streams), 玩家
// playtested it, and the other 28 songs were re-charted to the
// same rule the same day — the standing rule above.
//
// Chart data files (2026-12-17 瘦身）: the notes used to live in
// this file as raw arrays, and importing the module built every
// chart at once. Each chart now lives in
// assets/charts/<songId>.chart (JSON, fetched as an asset file —
// the unknown .chart extension is what makes Bun emit it as a
// separate file instead of inlining it), and loadRhythmChart()
// fetches + builds ONLY the song being played, keeping just that
// one chart in memory. 普通 charts live beside them as
// assets/charts/<songId>_normal.chart and load the same lazy way
// (only the played song+difficulty is ever fetched or built, so
// the extra files cost nothing on room entry or list open).
// Adding a future song: chart BOTH difficulties to the standing
// rule above (quarter+eighth only, zero 16ths, frequent long
// streams, 普通 ~100/minute and 困難 ~250/minute within
// -10%~+20%, first note >= 2.0s, slow songs below range rather
// than using 16ths), write assets/charts/<songId>.chart （困難）
// and <songId>_normal.chart （普通） in the same shape, register
// both URLs in CHART_URLS below, and add the catalog entry (with
// matching noteCount + normalNoteCount) in server/src/rhythm.ts.
// Loudness standard (玩家 2026-12-18): every song file is
// normalised to about -8.5 LUFS integrated before shipping —
// measure with ffmpeg loudnorm, then shift the MP3 global_gain
// fields (mp3gain-style, 1.5dB steps, no re-encode) so the
// timing/offset and file size are untouched and playback needs
// no gain code. All songs were brought to -7.8~-9.2 LUFS
// that day (from a -2.4~-14.4 spread); new songs follow suit.
//
// Encoding inside each .chart file: notes are [slot16, lane].
//   slot16: 16th-note index from the offset (t = offset + slot16 * 60/BPM/4)
//   lane: 0..3 left to right
// Single-tempo file: { bpm, offsetSec, endAtSec, notes }.
// Multi-tempo file:  { endAtSec, segments: [{ bpm, offsetSec,
//   startSec, endSec, notes }] } (the Las Vegas charts).


export type ChartNote = {
  t: number;
  lane: number;
};

/** 練團室 difficulty （玩家 2026-12-18; quarter+eighth rule
 * 2026-12-19): 普通 ~100 notes/minute, 困難 ~250 notes/minute,
 * both within -10%~+20% (slow songs may land below on 困難 —
 * never filled with 16ths). Future songs are charted at both
 * baselines on the quarter+eighth grid — see the file header. */
export type RhythmDifficulty = "normal" | "hard";

/** [slot16, lane] tap. */
type RawNote = [number, number];

export type RhythmChart = {
  bpm: number;
  offsetSec: number;
  /** Song clock time the run ends (last note + tail). */
  endAtSec: number;
  notes: ChartNote[];
  /**
   * Tempo segments for songs whose BPM changes mid-song
   * (2026-12-15, the Las Vegas charts). offsetSec is the
   * segment's first beat time; beat lines are drawn per
   * segment. Absent on the single-tempo charts.
   */
  beatSegments?: {
    bpm: number;
    offsetSec: number;
    startSec: number;
    endSec: number;
  }[];
};

interface ChartFileSingle {
  bpm: number;
  offsetSec: number;
  endAtSec: number;
  notes: RawNote[];
}

interface ChartFileSegments {
  endAtSec: number;
  segments: {
    bpm: number;
    offsetSec: number;
    startSec: number;
    endSec: number;
    notes: RawNote[];
  }[];
}

type ChartFile = ChartFileSingle | ChartFileSegments;

function buildChart(file: ChartFile): RhythmChart {
  if (!("segments" in file)) {
    const slotSec = 60 / file.bpm / 4;
    return {
      bpm: file.bpm,
      offsetSec: file.offsetSec,
      endAtSec: file.endAtSec,
      notes: file.notes.map(([slot16, lane]) => ({
        t: file.offsetSec + slot16 * slotSec,
        lane,
      })),
    };
  }
  // Multi-tempo chart (2026-12-15): notes expand per segment from
  // each segment's own grid, then merge in time order. The chart's
  // headline bpm/offsetSec come from the first segment (offset
  // shifted to the first beat), and beatSegments carries every
  // segment for the beat-line drawing.
  const segments = file.segments;
  const first = segments[0];
  if (!first) throw new Error("chart file needs at least one segment");
  const notes = segments
    .flatMap((seg) => {
      const slotSec = 60 / seg.bpm / 4;
      return seg.notes.map(([slot16, lane]) => ({
        t: seg.offsetSec + slot16 * slotSec,
        lane,
      }));
    })
    .sort((a, b) => a.t - b.t);
  return {
    bpm: first.bpm,
    offsetSec: first.offsetSec + 60 / first.bpm / 2,
    endAtSec: file.endAtSec,
    notes,
    beatSegments: segments.map((seg) => ({
      bpm: seg.bpm,
      offsetSec: seg.offsetSec + 60 / seg.bpm / 2,
      startSec: seg.startSec,
      endSec: seg.endSec,
    })),
  };
}

import seisyunChart from "./assets/charts/seisyun_complex.chart";
import seisyunChartNormal from "./assets/charts/seisyun_complex_normal.chart";
import chiisanaUmiChart from "./assets/charts/chiisana_umi.chart";
import chiisanaUmiChartNormal from "./assets/charts/chiisana_umi_normal.chart";
import guitarToKodokuChart from "./assets/charts/guitar_to_kodoku.chart";
import guitarToKodokuChartNormal from "./assets/charts/guitar_to_kodoku_normal.chart";
import naniGaWaruiChart from "./assets/charts/nani_ga_warui.chart";
import naniGaWaruiChartNormal from "./assets/charts/nani_ga_warui_normal.chart";
import anoBandChart from "./assets/charts/ano_band.chart";
import anoBandChartNormal from "./assets/charts/ano_band_normal.chart";
import hitoribocchiTokyoChart from "./assets/charts/hitoribocchi_tokyo.chart";
import hitoribocchiTokyoChartNormal from "./assets/charts/hitoribocchi_tokyo_normal.chart";
import seizaNiNaretaraChart from "./assets/charts/seiza_ni_naretara.chart";
import seizaNiNaretaraChartNormal from "./assets/charts/seiza_ni_naretara_normal.chart";
import distortionChart from "./assets/charts/distortion.chart";
import distortionChartNormal from "./assets/charts/distortion_normal.chart";
import himitsuKichiChart from "./assets/charts/himitsu_kichi.chart";
import himitsuKichiChartNormal from "./assets/charts/himitsu_kichi_normal.chart";
import clamorChart from "./assets/charts/clamor.chart";
import clamorChartNormal from "./assets/charts/clamor_normal.chart";
import reminiscenceChart from "./assets/charts/reminiscence.chart";
import reminiscenceChartNormal from "./assets/charts/reminiscence_normal.chart";
import loveSongChart from "./assets/charts/love_song.chart";
import loveSongChartNormal from "./assets/charts/love_song_normal.chart";
import wasureteYaranaiChart from "./assets/charts/wasurete_yaranai.chart";
import wasureteYaranaiChartNormal from "./assets/charts/wasurete_yaranai_normal.chart";
import korogaruIwaChart from "./assets/charts/korogaru_iwa.chart";
import korogaruIwaChartNormal from "./assets/charts/korogaru_iwa_normal.chart";
import inmuKingChart from "./assets/charts/inmu_king.chart";
import inmuKingChartNormal from "./assets/charts/inmu_king_normal.chart";
import strayInChaosChart from "./assets/charts/stray_in_chaos.chart";
import strayInChaosChartNormal from "./assets/charts/stray_in_chaos_normal.chart";
import jumpAroundChart from "./assets/charts/jump_around.chart";
import jumpAroundChartNormal from "./assets/charts/jump_around_normal.chart";
import justAwakeChart from "./assets/charts/just_awake.chart";
import justAwakeChartNormal from "./assets/charts/just_awake_normal.chart";
import letMeHearChart from "./assets/charts/let_me_hear.chart";
import letMeHearChartNormal from "./assets/charts/let_me_hear_normal.chart";
import faintChart from "./assets/charts/faint.chart";
import faintChartNormal from "./assets/charts/faint_normal.chart";
import numbChart from "./assets/charts/numb.chart";
import numbChartNormal from "./assets/charts/numb_normal.chart";
import newDivideChart from "./assets/charts/new_divide.chart";
import newDivideChartNormal from "./assets/charts/new_divide_normal.chart";
import ratatataChart from "./assets/charts/ratatata.chart";
import ratatataChartNormal from "./assets/charts/ratatata_normal.chart";
import paPaYaChart from "./assets/charts/pa_pa_ya.chart";
import paPaYaChartNormal from "./assets/charts/pa_pa_ya_normal.chart";
import megitsuneChart from "./assets/charts/megitsune.chart";
import megitsuneChartNormal from "./assets/charts/megitsune_normal.chart";
import roadOfResistanceChart from "./assets/charts/road_of_resistance.chart";
import roadOfResistanceChartNormal from "./assets/charts/road_of_resistance_normal.chart";
import headbangChart from "./assets/charts/headbangeeeeerrrrr.chart";
import headbangChartNormal from "./assets/charts/headbangeeeeerrrrr_normal.chart";
import distortionBmChart from "./assets/charts/distortion_bm.chart";
import distortionBmChartNormal from "./assets/charts/distortion_bm_normal.chart";
import lightAndDarknessChart from "./assets/charts/light_and_darkness.chart";
import lightAndDarknessChartNormal from "./assets/charts/light_and_darkness_normal.chart";
import bokuraWaImaChart from "./assets/charts/bokura_wa_ima.chart";
import bokuraWaImaChartNormal from "./assets/charts/bokura_wa_ima_normal.chart";
import cutiePantherChart from "./assets/charts/cutie_panther.chart";
import cutiePantherChartNormal from "./assets/charts/cutie_panther_normal.chart";
import wonderfulRushChart from "./assets/charts/wonderful_rush.chart";
import wonderfulRushChartNormal from "./assets/charts/wonderful_rush_normal.chart";
import bokuraNoLiveChart from "./assets/charts/bokura_no_live.chart";
import bokuraNoLiveChartNormal from "./assets/charts/bokura_no_live_normal.chart";
import heavenChart from "./assets/charts/heaven.chart";
import heavenChartNormal from "./assets/charts/heaven_normal.chart";
import snowHalationChart from "./assets/charts/snow_halation.chart";
import snowHalationChartNormal from "./assets/charts/snow_halation_normal.chart";

/** Chart data file per song id + difficulty (server/src/rhythm.ts
 * catalog order). 困難 = <songId>.chart, 普通 = <songId>_normal.chart. */
const CHART_URLS: Record<RhythmDifficulty, Record<string, string>> = {
  hard: {
    seisyun_complex: seisyunChart,
    chiisana_umi: chiisanaUmiChart,
    guitar_to_kodoku: guitarToKodokuChart,
    nani_ga_warui: naniGaWaruiChart,
    ano_band: anoBandChart,
    hitoribocchi_tokyo: hitoribocchiTokyoChart,
    seiza_ni_naretara: seizaNiNaretaraChart,
    distortion: distortionChart,
    himitsu_kichi: himitsuKichiChart,
    clamor: clamorChart,
    reminiscence: reminiscenceChart,
    love_song: loveSongChart,
    wasurete_yaranai: wasureteYaranaiChart,
    korogaru_iwa: korogaruIwaChart,
    inmu_king: inmuKingChart,
    stray_in_chaos: strayInChaosChart,
    jump_around: jumpAroundChart,
    just_awake: justAwakeChart,
    let_me_hear: letMeHearChart,
    faint: faintChart,
    numb: numbChart,
    new_divide: newDivideChart,
    ratatata: ratatataChart,
    pa_pa_ya: paPaYaChart,
    megitsune: megitsuneChart,
    road_of_resistance: roadOfResistanceChart,
    headbangeeeeerrrrr: headbangChart,
    distortion_bm: distortionBmChart,
    light_and_darkness: lightAndDarknessChart,
    bokura_wa_ima: bokuraWaImaChart,
    cutie_panther: cutiePantherChart,
    wonderful_rush: wonderfulRushChart,
    bokura_no_live: bokuraNoLiveChart,
    heaven: heavenChart,
    snow_halation: snowHalationChart,
  },
  normal: {
    seisyun_complex: seisyunChartNormal,
    chiisana_umi: chiisanaUmiChartNormal,
    guitar_to_kodoku: guitarToKodokuChartNormal,
    nani_ga_warui: naniGaWaruiChartNormal,
    ano_band: anoBandChartNormal,
    hitoribocchi_tokyo: hitoribocchiTokyoChartNormal,
    seiza_ni_naretara: seizaNiNaretaraChartNormal,
    distortion: distortionChartNormal,
    himitsu_kichi: himitsuKichiChartNormal,
    clamor: clamorChartNormal,
    reminiscence: reminiscenceChartNormal,
    love_song: loveSongChartNormal,
    wasurete_yaranai: wasureteYaranaiChartNormal,
    korogaru_iwa: korogaruIwaChartNormal,
    inmu_king: inmuKingChartNormal,
    stray_in_chaos: strayInChaosChartNormal,
    jump_around: jumpAroundChartNormal,
    just_awake: justAwakeChartNormal,
    let_me_hear: letMeHearChartNormal,
    faint: faintChartNormal,
    numb: numbChartNormal,
    new_divide: newDivideChartNormal,
    ratatata: ratatataChartNormal,
    pa_pa_ya: paPaYaChartNormal,
    megitsune: megitsuneChartNormal,
    road_of_resistance: roadOfResistanceChartNormal,
    headbangeeeeerrrrr: headbangChartNormal,
    distortion_bm: distortionBmChartNormal,
    light_and_darkness: lightAndDarknessChartNormal,
    bokura_wa_ima: bokuraWaImaChartNormal,
    cutie_panther: cutiePantherChartNormal,
    wonderful_rush: wonderfulRushChartNormal,
    bokura_no_live: bokuraNoLiveChartNormal,
    heaven: heavenChartNormal,
    snow_halation: snowHalationChartNormal,
  },
};

// Only the current song+difficulty chart stays built (same rule
// as the prepared song): loading another chart drops this one.
let cachedChart: {
  songId: string;
  difficulty: RhythmDifficulty;
  chart: RhythmChart;
} | null = null;
const chartLoads = new Map<string, Promise<RhythmChart>>();

/**
 * Fetch + build one song+difficulty chart (deduped; only the
 * latest chart is kept). Runs in parallel with the song download
 * when 演奏 is tapped; the file is a few KB so it is never the
 * long pole. The other difficulty's file is not fetched until it
 * is actually played.
 */
export function loadRhythmChart(
  songId: string,
  difficulty: RhythmDifficulty,
): Promise<RhythmChart> {
  if (cachedChart?.songId === songId && cachedChart.difficulty === difficulty)
    return Promise.resolve(cachedChart.chart);
  const url = CHART_URLS[difficulty][songId];
  if (!url) return Promise.reject(new Error("chart unavailable"));
  const key = `${songId}:${difficulty}`;
  let load = chartLoads.get(key);
  if (!load) {
    load = (async () => {
      const response = await fetch(url, { cache: "force-cache" });
      if (!response.ok) throw new Error(`chart fetch ${response.status}`);
      const file = (await response.json()) as ChartFile;
      const chart = buildChart(file);
      cachedChart = { songId, difficulty, chart };
      return chart;
    })().finally(() => {
      if (chartLoads.get(key) === load) chartLoads.delete(key);
    });
    chartLoads.set(key, load);
  }
  return load;
}

/** The already-built chart for a song+difficulty, if it is the kept one. */
export function cachedRhythmChart(
  songId: string,
  difficulty: RhythmDifficulty,
): RhythmChart | null {
  return cachedChart?.songId === songId &&
    cachedChart.difficulty === difficulty
    ? cachedChart.chart
    : null;
}
