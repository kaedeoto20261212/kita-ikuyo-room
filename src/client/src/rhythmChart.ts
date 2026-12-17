// 練團室譜面 (expert, single difficulty per song).
//
// Standing charting rule ({name}， 2026-12-17): every song —
// including every FUTURE song added to the 練團室 — is charted
// at the baseline of 250 notes per minute of song length ±10%
// (1 min -> ~250, 2 min -> ~500, 3 min -> ~750), taps only:
// 單點 / 連點 / 雙押， NO hold notes （長按） and no 滑鍵， for
// future songs too. Notes sit on the recording's beat grid;
// slow songs chart on the 16th grid, fast songs mostly on the
// 8th grid with 16th fills where the density needs them.
//
// History: 青春情結 was first charted 2026-12-15 from the audio
// 玩家 supplied (190 BPM, offset 0.118s); 滑鍵 and then 長按 were
// both removed that day （打起來不順 / 手感怪怪的） and the 14
// 結束樂團 charts were fixed at exactly 700 notes each. The
// eight songs added later that night (INMU KING, four Las Vegas,
// three 聯合公園） followed a 200/minute baseline (halved from
// 400 because the dense charts lagged). On 2026-12-17 玩家
// asked for 長按 back and all 22 charts rewritten to the
// 200/minute standard with holds woven in (~5-6%); the tail
// judgement was then made tap-like the same day, but the feel
// still bothered him （尾判還是難以形容）, so later that day he
// had 長按 removed for good, the baseline raised to 250/minute,
// and all 22 charts rewritten again — future songs follow the
// same standard (250/minute, no holds).
//
// The 250/minute rewrite kept each chart's existing notes as
// the base (they encode the original onset-strength picks and
// lane patterns; hold heads became plain taps) and added taps
// by measured spectral-flux onset strength (absolute +
// rolling-normalised, beat-position weighted) to land exactly
// on round(durationSec * 250 / 60) by the actual audio file's
// length. Additions fill strong empty grid slots (16th
// offbeats penalised on fast songs) plus a few strong-beat
// doubles (雙押 stays ~6% of each chart), with per-bar quotas
// proportional to the bar's existing density so quiet
// intros/outros stay sparse, same-lane spacing and
// consecutive-16th runs capped, and lane use balanced across
// the four lanes. Tempos, offsets, tempo segments, first/last
// notes and endAtSec are unchanged; per-song note counts must
// match server/src/rhythm.ts noteCount.
//
// Chart data files (2026-12-17 瘦身）: the notes used to live in
// this file as 22 raw arrays, and importing the module built all
// 22 charts (~21k note objects) at once. Each chart now lives in
// assets/charts/<songId>.chart (JSON, fetched as an asset file —
// the unknown .chart extension is what makes Bun emit it as a
// separate file instead of inlining it), and loadRhythmChart()
// fetches + builds ONLY the song being played, keeping just that
// one chart in memory. The extraction was verified byte-exact:
// rebuilding every chart from its .chart file reproduces the old
// in-code RHYTHM_CHARTS exactly. Adding a future song: chart it to
// the standard above, write assets/charts/<songId>.chart in the
// same shape, register its URL in CHART_URLS below, and add the
// catalog entry (with matching noteCount) in server/src/rhythm.ts.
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
import chiisanaUmiChart from "./assets/charts/chiisana_umi.chart";
import guitarToKodokuChart from "./assets/charts/guitar_to_kodoku.chart";
import naniGaWaruiChart from "./assets/charts/nani_ga_warui.chart";
import anoBandChart from "./assets/charts/ano_band.chart";
import hitoribocchiTokyoChart from "./assets/charts/hitoribocchi_tokyo.chart";
import seizaNiNaretaraChart from "./assets/charts/seiza_ni_naretara.chart";
import distortionChart from "./assets/charts/distortion.chart";
import himitsuKichiChart from "./assets/charts/himitsu_kichi.chart";
import clamorChart from "./assets/charts/clamor.chart";
import reminiscenceChart from "./assets/charts/reminiscence.chart";
import loveSongChart from "./assets/charts/love_song.chart";
import wasureteYaranaiChart from "./assets/charts/wasurete_yaranai.chart";
import korogaruIwaChart from "./assets/charts/korogaru_iwa.chart";
import inmuKingChart from "./assets/charts/inmu_king.chart";
import strayInChaosChart from "./assets/charts/stray_in_chaos.chart";
import jumpAroundChart from "./assets/charts/jump_around.chart";
import justAwakeChart from "./assets/charts/just_awake.chart";
import letMeHearChart from "./assets/charts/let_me_hear.chart";
import faintChart from "./assets/charts/faint.chart";
import numbChart from "./assets/charts/numb.chart";
import newDivideChart from "./assets/charts/new_divide.chart";

/** Chart data file per song id (server/src/rhythm.ts catalog order). */
const CHART_URLS: Record<string, string> = {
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
};

// Only the current song's chart stays built (same rule as the
// prepared song): loading another song's chart drops this one.
let cachedChart: { songId: string; chart: RhythmChart } | null = null;
const chartLoads = new Map<string, Promise<RhythmChart>>();

/**
 * Fetch + build one song's chart (deduped; only the latest song's
 * chart is kept). Runs in parallel with the song stream when 演奏
 * is tapped; the file is ~8KB so it is never the long pole.
 */
export function loadRhythmChart(songId: string): Promise<RhythmChart> {
  if (cachedChart?.songId === songId) return Promise.resolve(cachedChart.chart);
  const url = CHART_URLS[songId];
  if (!url) return Promise.reject(new Error("chart unavailable"));
  let load = chartLoads.get(songId);
  if (!load) {
    load = (async () => {
      const response = await fetch(url, { cache: "force-cache" });
      if (!response.ok) throw new Error(`chart fetch ${response.status}`);
      const file = (await response.json()) as ChartFile;
      const chart = buildChart(file);
      cachedChart = { songId, chart };
      return chart;
    })().finally(() => {
      if (chartLoads.get(songId) === load) chartLoads.delete(songId);
    });
    chartLoads.set(songId, load);
  }
  return load;
}

/** The already-built chart for a song, if it is the kept one. */
export function cachedRhythmChart(songId: string): RhythmChart | null {
  return cachedChart?.songId === songId ? cachedChart.chart : null;
}
