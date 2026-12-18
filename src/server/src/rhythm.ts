// 練團室 rhythm game (2026-12-15): song catalog + per-song records.
//
// Two difficulties per song since 2026-12-18 （玩家）: the existing
// 250-notes/minute charts became 困難 (hard) unchanged, and a new
// 普通 (normal) chart at 100 notes/minute was added for all 22
// songs. EVERY FUTURE SONG gets BOTH charts in one go — 普通 at
// 100/minute ±10% and 困難 at 250/minute ±10%, taps only （單點 /
// 連點 / 雙押， no 長按， no 滑鍵）. On BOTH difficulties the first
// 2 seconds of the music carry no notes （玩家 2026-12-18: first
// note at t >= 2.0s, prep time; the small count loss is not made
// up later — see client/src/rhythmChart.ts header). The charts live on the client
// (client/src/assets/charts/<songId>.chart for 困難，
// <songId>_normal.chart for 普通， loaded by
// client/src/rhythmChart.ts) next to the audio file 玩家 supplied;
// the server keeps the catalog metadata the song list shows
// (title + band only, no cover) and the player's records per
// difficulty: cleared, FC (full combo, green badge) / AP (all
// perfect, red badge), best combo and play count. The first clear
// of each song ON EACH DIFFICULTY pays 100 coins + 100 diamonds
// exactly once （玩家 2026-12-18: 普通和困難首次過關各領一次） —
// rewardClaimed per difficulty is the guard, so replaying never
// pays again. On top of that (2026-12-15, 玩家): every FULL COMBO
// settlement adds a random 5~20 to 吉他 and every ALL PERFECT adds
// a random 15~30 — AP is also an FC but only the AP range applies,
// never both — and this pays on every qualifying run on either
// difficulty, not just the first clear. 吉他 stays capped at
// 9,999, so near the cap the actual gain is whatever room is left.
//
// Charting history: 困難's 250/minute (raised 2026-12-17 from the
// 200 set 2026-12-15, itself halved from 400 because dense charts
// lagged); holds were brought back 2026-12-17 after being removed
// on 2026-12-15 for feel, the tail judgement was made tap-like
// the same day, and the feel still bothered 玩家 （尾判還是難以
// 形容）, so holds were removed for good later that day and all
// 22 charts rewritten to the 250/minute standard — that standard
// is now 困難. Records were kept across every rewrite: the
// pre-difficulty record key is the bare song id and still reads as
// the 困難 record (see rhythmRecordKey), so nothing already earned
// (badges, best combo, claimed first-clear reward) is lost or
// re-payable; 普通 starts as a fresh record per song.

export type RhythmDifficulty = "normal" | "hard";

export const RHYTHM_DIFFICULTIES: RhythmDifficulty[] = ["normal", "hard"];

/** Notes-per-minute baseline per difficulty （玩家 2026-12-18). */
export const RHYTHM_NOTES_PER_MINUTE: Record<RhythmDifficulty, number> = {
  normal: 100,
  hard: 250,
};

/**
 * Key of a song+difficulty record inside rhythm_records JSON.
 * 困難 keeps the bare song id (the pre-2026-12-18 key) so existing
 * saves read straight through; 普通 is "<songId>:normal".
 */
export function rhythmRecordKey(
  songId: string,
  difficulty: RhythmDifficulty,
): string {
  return difficulty === "hard" ? songId : `${songId}:normal`;
}

export type RhythmSong = {
  id: string;
  title: string;
  band: string;
  bpm: number;
  /** 困難 note count: ~round(audio duration * 250 / 60), minus the
   * notes dropped from the first 2 seconds (2026-12-18). */
  noteCount: number;
  /** 普通 note count: ~round(audio duration * 100 / 60), same
   * first-2-seconds drop. */
  normalNoteCount: number;
  durationSec: number;
};

export function rhythmNoteCount(
  song: RhythmSong,
  difficulty: RhythmDifficulty,
): number {
  return difficulty === "hard" ? song.noteCount : song.normalNoteCount;
}

// noteCount / normalNoteCount must match the note counts in
// client/src/assets/charts/<songId>.chart / <songId>_normal.chart
// — finishRhythm validates perfect+good+miss against the played
// difficulty's count. bpm and durationSec are measured from each
// recording 玩家 supplied (durationSec rounded; the Las Vegas /
// 聯合公園 files are silence-trimmed and three Las Vegas songs
// change tempo mid-song — see rhythmChart.ts); the song list
// itself only shows title + band. The 普通 charts were thinned
// from the 困難 charts keeping the strongest-beat notes (density
// contour preserved, ~3% doubles, 16th offbeats almost never), so
// they sit on the same beat grid at beginner density.
export const RHYTHM_SONGS: RhythmSong[] = [
  { id: "seisyun_complex", title: "青春情結", band: "結束樂團", bpm: 190, noteCount: 851, normalNoteCount: 341, durationSec: 205 },
  { id: "chiisana_umi", title: "小小海洋", band: "結束樂團", bpm: 94, noteCount: 927, normalNoteCount: 370, durationSec: 224 },
  { id: "guitar_to_kodoku", title: "吉他,孤獨與藍色星球", band: "結束樂團", bpm: 193, noteCount: 950, normalNoteCount: 380, durationSec: 229 },
  { id: "nani_ga_warui", title: "有什麼不好", band: "結束樂團", bpm: 122, noteCount: 942, normalNoteCount: 377, durationSec: 227 },
  { id: "ano_band", title: "那個樂團", band: "結束樂團", bpm: 95, noteCount: 887, normalNoteCount: 355, durationSec: 214 },
  { id: "hitoribocchi_tokyo", title: "孤身一人的東京", band: "結束樂團", bpm: 96, noteCount: 963, normalNoteCount: 385, durationSec: 232 },
  { id: "seiza_ni_naretara", title: "若能化為星座", band: "結束樂團", bpm: 123, noteCount: 1073, normalNoteCount: 429, durationSec: 258 },
  { id: "distortion", title: "破音!!", band: "結束樂團", bpm: 176, noteCount: 841, normalNoteCount: 336, durationSec: 204 },
  { id: "himitsu_kichi", title: "秘密基地", band: "結束樂團", bpm: 180, noteCount: 968, normalNoteCount: 387, durationSec: 232 },
  { id: "clamor", title: "紛亂嘈雜", band: "結束樂團", bpm: 95, noteCount: 1098, normalNoteCount: 439, durationSec: 265 },
  { id: "reminiscence", title: "追憶", band: "結束樂團", bpm: 154, noteCount: 1143, normalNoteCount: 457, durationSec: 276 },
  { id: "love_song", title: "唱不出情歌", band: "結束樂團", bpm: 185, noteCount: 787, normalNoteCount: 315, durationSec: 189 },
  { id: "wasurete_yaranai", title: "絕不會忘記", band: "結束樂團", bpm: 184, noteCount: 923, normalNoteCount: 369, durationSec: 223 },
  { id: "korogaru_iwa", title: "翻轉岩石,晨光灑落你身", band: "結束樂團", bpm: 149, noteCount: 1131, normalNoteCount: 452, durationSec: 272 },
  { id: "inmu_king", title: "INMU KING", band: "AI", bpm: 133, noteCount: 1028, normalNoteCount: 411, durationSec: 247 },
  { id: "stray_in_chaos", title: "在混亂中迷失", band: "Las Vegas", bpm: 197, noteCount: 939, normalNoteCount: 375, durationSec: 226 },
  { id: "jump_around", title: "蹦蹦跳跳", band: "Las Vegas", bpm: 200, noteCount: 853, normalNoteCount: 341, durationSec: 206 },
  { id: "just_awake", title: "正要清醒", band: "Las Vegas", bpm: 191, noteCount: 906, normalNoteCount: 362, durationSec: 219 },
  { id: "let_me_hear", title: "讓我聽見", band: "Las Vegas", bpm: 184, noteCount: 938, normalNoteCount: 374, durationSec: 227 },
  { id: "faint", title: "昏厥", band: "聯合公園", bpm: 135, noteCount: 693, normalNoteCount: 277, durationSec: 167 },
  { id: "numb", title: "麻木感", band: "聯合公園", bpm: 110, noteCount: 775, normalNoteCount: 310, durationSec: 186 },
  { id: "new_divide", title: "新界", band: "聯合公園", bpm: 118, noteCount: 1113, normalNoteCount: 445, durationSec: 268 },
  // BABYMETAL pair added 2026-12-18 from files 玩家 supplied,
  // charted at both difficulties in one go per the standing rule
  // (RATATATA 140 BPM offset 0.011s, tail silence trimmed to
  // 215s; PA PA YA!! 118.5 BPM offset 0.058s, trimmed to
  // 234.4s; both re-encoded 192kbps like the rest, offsets
  // measured on the shipped files).
  { id: "ratatata", title: "RATATATA", band: "BABYMETAL", bpm: 140, noteCount: 890, normalNoteCount: 356, durationSec: 215 },
  { id: "pa_pa_ya", title: "PA PA YA!!", band: "BABYMETAL", bpm: 118.5, noteCount: 970, normalNoteCount: 388, durationSec: 234 },
  // 狐狸假面 142 BPM constant but sections re-anchor by whole
  // 16ths, and 抗爭之路 is the 205 BPM live take (506s after
  // trimming outro crowd) whose sections re-anchor too — both
  // use multi-segment charts like the Las Vegas songs.
  { id: "megitsune", title: "狐狸假面", band: "BABYMETAL", bpm: 142, noteCount: 1016, normalNoteCount: 406, durationSec: 246 },
  { id: "road_of_resistance", title: "抗爭之路", band: "BABYMETAL", bpm: 205, noteCount: 2100, normalNoteCount: 840, durationSec: 506 },
  // 甩頭狂熱者 (185 BPM live take, 9s near-silent intro trimmed,
  // sections re-anchor) and 失真 (195 BPM, clean single grid),
  // added the same day; all six BABYMETAL files loudness-
  // normalised to ~-8.5 LUFS like the rest of the catalog.
  { id: "headbangeeeeerrrrr", title: "甩頭狂熱者", band: "BABYMETAL", bpm: 185, noteCount: 1044, normalNoteCount: 418, durationSec: 252 },
  { id: "distortion_bm", title: "失真", band: "BABYMETAL", bpm: 195, noteCount: 764, normalNoteCount: 306, durationSec: 185 },
  { id: "light_and_darkness", title: "光與黑暗", band: "BABYMETAL", bpm: 128, noteCount: 988, normalNoteCount: 396, durationSec: 239 },
];

export const RHYTHM_FIRST_CLEAR_COINS = 100;
export const RHYTHM_FIRST_CLEAR_DIAMONDS = 100;

// 吉他 settlement bonus (2026-12-15): FC rolls 5~20, AP rolls
// 15~30 (AP replaces the FC roll, never stacks with it), anything
// else rolls nothing. The returned gain is the actual amount to
// add: the roll trimmed to the room left under the 9,999 cap, so
// it can be smaller than the range (or 0 at the cap). rand is
// injectable for the logic checks.
export const RHYTHM_FC_GUITAR_MIN = 5;
export const RHYTHM_FC_GUITAR_MAX = 20;
export const RHYTHM_AP_GUITAR_MIN = 15;
export const RHYTHM_AP_GUITAR_MAX = 30;

export function rhythmGuitarGain(
  fc: boolean,
  ap: boolean,
  currentGuitar: number,
  cap: number,
  rand: () => number = Math.random,
): number {
  const range = ap
    ? { min: RHYTHM_AP_GUITAR_MIN, max: RHYTHM_AP_GUITAR_MAX }
    : fc
      ? { min: RHYTHM_FC_GUITAR_MIN, max: RHYTHM_FC_GUITAR_MAX }
      : null;
  if (!range) return 0;
  const roll = range.min + Math.floor(rand() * (range.max - range.min + 1));
  return Math.max(0, Math.min(roll, cap - currentGuitar));
}

export type RhythmRecord = {
  cleared: boolean;
  fc: boolean;
  ap: boolean;
  bestCombo: number;
  plays: number;
  rewardClaimed: boolean;
};

const EMPTY_RECORD: RhythmRecord = {
  cleared: false,
  fc: false,
  ap: false,
  bestCombo: 0,
  plays: 0,
  rewardClaimed: false,
};

export function parseRhythmRecords(
  raw: string | null,
): Record<string, RhythmRecord> {
  if (!raw) return {};
  try {
    const v: unknown = JSON.parse(raw);
    if (!v || typeof v !== "object") return {};
    const out: Record<string, RhythmRecord> = {};
    for (const [id, rec] of Object.entries(v as Record<string, unknown>)) {
      if (!rec || typeof rec !== "object") continue;
      const r = rec as Partial<RhythmRecord>;
      out[id] = {
        cleared: r.cleared === true,
        fc: r.fc === true,
        ap: r.ap === true,
        bestCombo: Math.max(0, Math.floor(r.bestCombo ?? 0)),
        plays: Math.max(0, Math.floor(r.plays ?? 0)),
        rewardClaimed: r.rewardClaimed === true,
      };
    }
    return out;
  } catch {
    return {};
  }
}

export function rhythmForRoom(raw: string | null) {
  const records = parseRhythmRecords(raw);
  const view = (song: RhythmSong, difficulty: RhythmDifficulty) => {
    const rec =
      records[rhythmRecordKey(song.id, difficulty)] ?? EMPTY_RECORD;
    return {
      noteCount: rhythmNoteCount(song, difficulty),
      cleared: rec.cleared,
      fc: rec.fc,
      ap: rec.ap,
      bestCombo: rec.bestCombo,
      plays: rec.plays,
      rewardClaimed: rec.rewardClaimed,
    };
  };
  return {
    firstClearCoins: RHYTHM_FIRST_CLEAR_COINS,
    firstClearDiamonds: RHYTHM_FIRST_CLEAR_DIAMONDS,
    songs: RHYTHM_SONGS.map((song) => ({
      id: song.id,
      title: song.title,
      band: song.band,
      bpm: song.bpm,
      durationSec: song.durationSec,
      normal: view(song, "normal"),
      hard: view(song, "hard"),
    })),
  };
}
