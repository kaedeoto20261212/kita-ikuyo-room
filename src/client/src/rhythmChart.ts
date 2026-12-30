// 練團室譜面 (two difficulties per song since 2026-12-18).
//
// Standing charting rule (玩家， 2026-12-21, supersedes the
// 2026-12-19 quarter+eighth-only rule): EVERY song — including
// every FUTURE song added to the 練團室 — is charted with
// quarter + eighth + 16th notes （四分＋八分＋十六分； slot16
// integer), NO 32nd notes or finer anywhere, on either
// difficulty. Long streams （長連打） are frequent: 困難 gets
// about one 23-note passage per 19 seconds of song (two bars of
// eighth stream with 16th fills, the second bar denser, then a
// breather bar), 普通 gets 6-note mini-streams at chorus peaks
// (about one per 38 seconds). 16ths run 17.1-37.3% of notes on
// 困難 (34.5-37.3% on the slow 94-96 BPM songs, which is how
// they reach ~250/minute again) and 11.6-13.4% on 普通. 雙押
// (doubles, on strong beats) and offbeats （反拍） are allowed;
// taps only — 單點 / 連點 / 雙押， NO hold notes （長按） and
// no 滑鍵. Two charts in one go per song: 普通 (normal) ~100
// notes/minute of song length, tolerance -10%~+20%
// (90-120/minute), and 困難 (hard) ~250/minute, same tolerance
// (225-300/minute). The first 2 seconds of the music carry NO
// notes on either difficulty （玩家 2026-12-18: 「進去2秒後才
// 開始隨著節奏有打點」): the first note of every chart sits
// at t >= 2.0s.
// Method (2026-12-21 re-chart of all 35 songs after 玩家 said
// 「練團室的音遊譜面還是用你一開始的4/8/16分音符下去做好
// 了，現有的譜面也改一下」; density tolerance -10%~+20% since
// 2026-12-19): spectral-flux onset strength + RMS from the
// existing audio (read-only decode, files untouched) mixed with
// the previous chart's density contour into per-bar quotas, so
// quiet sections stay sparse and choruses stay dense; stream
// passages forced at the peaks with a breather bar after each,
// doubles spread on strong beats, lanes hand-alternating in
// streams and balanced overall. Tempos,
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
// (250/minute) for all songs and the first-2-seconds rule set.
// On 2026-12-19 all songs were re-charted quarter+eighth only
// (zero 16ths) after a 青春情結 trial; on 2026-12-21 玩家
// asked for the original quarter+eighth+16th charting back and
// all 35 songs were re-charted to the standing rule above
// （困難 249.9-250.2/minute, 普通 99.9-100.1/minute).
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
// rule above (quarter+eighth+16th, no 32nds, frequent long
// streams, 普通 ~100/minute and 困難 ~250/minute within
// -10%~+20%, first note >= 2.0s), write assets/charts/<songId>.chart （困難）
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

/** 練團室 difficulty （玩家 2026-12-18; quarter+eighth+16th
 * rule 2026-12-21): 普通 ~100 notes/minute, 困難 ~250
 * notes/minute, both within -10%~+20%. Future songs are
 * charted at both baselines on that grid — see the file
 * header. */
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
import kaibutsuChart from "./assets/charts/kaibutsu.chart";
import kaibutsuChartNormal from "./assets/charts/kaibutsu_normal.chart";
import shukufukuChart from "./assets/charts/shukufuku.chart";
import shukufukuChartNormal from "./assets/charts/shukufuku_normal.chart";
import gunjouChart from "./assets/charts/gunjou.chart";
import gunjouChartNormal from "./assets/charts/gunjou_normal.chart";
import sangenshokuChart from "./assets/charts/sangenshoku.chart";
import sangenshokuChartNormal from "./assets/charts/sangenshoku_normal.chart";
import yuushaChart from "./assets/charts/yuusha.chart";
import yuushaChartNormal from "./assets/charts/yuusha_normal.chart";
import tabunChart from "./assets/charts/tabun.chart";
import tabunChartNormal from "./assets/charts/tabun_normal.chart";
import undeadChart from "./assets/charts/undead.chart";
import undeadChartNormal from "./assets/charts/undead_normal.chart";
import idolChart from "./assets/charts/idol.chart";
import idolChartNormal from "./assets/charts/idol_normal.chart";
import yureiTokyoChart from "./assets/charts/yurei_tokyo.chart";
import yureiTokyoChartNormal from "./assets/charts/yurei_tokyo_normal.chart";
import hitenChart from "./assets/charts/hiten.chart";
import hitenChartNormal from "./assets/charts/hiten_normal.chart";
import noushouChart from "./assets/charts/noushou.chart";
import noushouChartNormal from "./assets/charts/noushou_normal.chart";
import taiyoukeiDiscoChart from "./assets/charts/taiyoukei_disco.chart";
import taiyoukeiDiscoChartNormal from "./assets/charts/taiyoukei_disco_normal.chart";
import sunaNoWakuseiChart from "./assets/charts/suna_no_wakusei.chart";
import sunaNoWakuseiChartNormal from "./assets/charts/suna_no_wakusei_normal.chart";
import senbonzakuraChart from "./assets/charts/senbonzakura.chart";
import senbonzakuraChartNormal from "./assets/charts/senbonzakura_normal.chart";
import alienAlienChart from "./assets/charts/alien_alien.chart";
import alienAlienChartNormal from "./assets/charts/alien_alien_normal.chart";
import rokiChart from "./assets/charts/roki.chart";
import rokiChartNormal from "./assets/charts/roki_normal.chart";
import charlesChart from "./assets/charts/charles.chart";
import charlesChartNormal from "./assets/charts/charles_normal.chart";
import ghostRuleChart from "./assets/charts/ghost_rule.chart";
import ghostRuleChartNormal from "./assets/charts/ghost_rule_normal.chart";
import genjouDestructionChart from "./assets/charts/genjou_destruction.chart";
import genjouDestructionChartNormal from "./assets/charts/genjou_destruction_normal.chart";
import shintakaraChart from "./assets/charts/shintakara.chart";
import shintakaraChartNormal from "./assets/charts/shintakara_normal.chart";
import unravelChart from "./assets/charts/unravel.chart";
import unravelChartNormal from "./assets/charts/unravel_normal.chart";
import zenzenzenseChart from "./assets/charts/zenzenzense.chart";
import zenzenzenseChartNormal from "./assets/charts/zenzenzense_normal.chart";
import yuureisensenChart from "./assets/charts/yuureisensen.chart";
import yuureisensenChartNormal from "./assets/charts/yuureisensen_normal.chart";
import iiiChart from "./assets/charts/iii.chart";
import iiiChartNormal from "./assets/charts/iii_normal.chart";
import ahoyChart from "./assets/charts/ahoy.chart";
import ahoyChartNormal from "./assets/charts/ahoy_normal.chart";
import bishoujoMuzaiChart from "./assets/charts/bishoujo_muzai.chart";
import bishoujoMuzaiChartNormal from "./assets/charts/bishoujo_muzai_normal.chart";
import unisonChart from "./assets/charts/unison.chart";
import unisonChartNormal from "./assets/charts/unison_normal.chart";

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
    kaibutsu: kaibutsuChart,
    shukufuku: shukufukuChart,
    gunjou: gunjouChart,
    sangenshoku: sangenshokuChart,
    yuusha: yuushaChart,
    tabun: tabunChart,
    undead: undeadChart,
    idol: idolChart,
    yurei_tokyo: yureiTokyoChart,
    hiten: hitenChart,
    noushou: noushouChart,
    taiyoukei_disco: taiyoukeiDiscoChart,
    suna_no_wakusei: sunaNoWakuseiChart,
    senbonzakura: senbonzakuraChart,
    alien_alien: alienAlienChart,
    roki: rokiChart,
    charles: charlesChart,
    ghost_rule: ghostRuleChart,
    genjou_destruction: genjouDestructionChart,
    shintakara: shintakaraChart,
    unravel: unravelChart,
    zenzenzense: zenzenzenseChart,
    yuureisensen: yuureisensenChart,
    iii: iiiChart,
    ahoy: ahoyChart,
    bishoujo_muzai: bishoujoMuzaiChart,
    unison: unisonChart,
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
    kaibutsu: kaibutsuChartNormal,
    shukufuku: shukufukuChartNormal,
    gunjou: gunjouChartNormal,
    sangenshoku: sangenshokuChartNormal,
    yuusha: yuushaChartNormal,
    tabun: tabunChartNormal,
    undead: undeadChartNormal,
    idol: idolChartNormal,
    yurei_tokyo: yureiTokyoChartNormal,
    hiten: hitenChartNormal,
    noushou: noushouChartNormal,
    taiyoukei_disco: taiyoukeiDiscoChartNormal,
    suna_no_wakusei: sunaNoWakuseiChartNormal,
    senbonzakura: senbonzakuraChartNormal,
    alien_alien: alienAlienChartNormal,
    roki: rokiChartNormal,
    charles: charlesChartNormal,
    ghost_rule: ghostRuleChartNormal,
    genjou_destruction: genjouDestructionChartNormal,
    shintakara: shintakaraChartNormal,
    unravel: unravelChartNormal,
    zenzenzense: zenzenzenseChartNormal,
    yuureisensen: yuureisensenChartNormal,
    iii: iiiChartNormal,
    ahoy: ahoyChartNormal,
    bishoujo_muzai: bishoujoMuzaiChartNormal,
    unison: unisonChartNormal,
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
