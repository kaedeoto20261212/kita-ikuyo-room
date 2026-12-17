// 練團室 rhythm game (2026-12-15): song catalog + per-song records.
//
// One expert chart per song （{name} asked for a single, hard
// difficulty). The chart itself lives on the client
// (client/src/assets/charts/<songId>.chart, loaded by
// client/src/rhythmChart.ts) next to the audio file 玩家 supplied;
// the server keeps the catalog metadata the song list shows
// (title + band only, no cover) and the player's records: cleared,
// FC (full combo, green badge) / AP (all perfect, red badge), best
// combo and play count. The first clear of a song pays 100 coins +
// 100 diamonds exactly once — rewardClaimed is the guard, so
// replaying never pays again. On top of that (2026-12-15, 玩家):
// every FULL COMBO settlement adds a random 5~20 to 吉他 and every
// ALL PERFECT adds a random 15~30 — AP is also an FC but only the
// AP range applies, never both — and this pays on every qualifying
// run, not just the first clear. 吉他 stays capped at 9,999, so
// near the cap the actual gain is whatever room is left.
//
// Charting rule ({name}）: 250 notes per minute of song length ±10%
// (raised 2026-12-17 from the 200 set 2026-12-15, itself halved
// from 400 because dense charts lagged), taps only — 單點 /
// 連點 / 雙押， NO hold notes （長按）: holds were brought back
// 2026-12-17 after being removed on 2026-12-15 for feel, the
// tail judgement was made tap-like the same day, and the feel
// still bothered 玩家 （尾判還是難以形容）, so holds were removed
// for good later that day and all 22 charts rewritten to the
// 250/minute standard. Every FUTURE song added to the 練團室
// is charted the same way (250/minute, no holds). Records were
// kept across the rewrite.

export type RhythmSong = {
  id: string;
  title: string;
  band: string;
  bpm: number;
  noteCount: number;
  durationSec: number;
};

// noteCount is round(audio file duration * 250 / 60) for every
// song (2026-12-17 baseline rewrite, taps only) and must match
// the note count in client/src/assets/charts/<songId>.chart
// — finishRhythm validates perfect+good+miss against it. bpm
// and durationSec are measured from each recording 玩家
// supplied (durationSec rounded; the Las Vegas / 聯合公園 files
// are silence-trimmed and three Las Vegas songs change tempo
// mid-song — see rhythmChart.ts); the song list itself only
// shows title + band.
export const RHYTHM_SONGS: RhythmSong[] = [
  { id: "seisyun_complex", title: "青春情結", band: "結束樂團", bpm: 190, noteCount: 855, durationSec: 205 },
  { id: "chiisana_umi", title: "小小海洋", band: "結束樂團", bpm: 94, noteCount: 933, durationSec: 224 },
  { id: "guitar_to_kodoku", title: "吉他,孤獨與藍色星球", band: "結束樂團", bpm: 193, noteCount: 954, durationSec: 229 },
  { id: "nani_ga_warui", title: "有什麼不好", band: "結束樂團", bpm: 122, noteCount: 948, durationSec: 227 },
  { id: "ano_band", title: "那個樂團", band: "結束樂團", bpm: 95, noteCount: 891, durationSec: 214 },
  { id: "hitoribocchi_tokyo", title: "孤身一人的東京", band: "結束樂團", bpm: 96, noteCount: 968, durationSec: 232 },
  { id: "seiza_ni_naretara", title: "若能化為星座", band: "結束樂團", bpm: 123, noteCount: 1076, durationSec: 258 },
  { id: "distortion", title: "破音!!", band: "結束樂團", bpm: 176, noteCount: 848, durationSec: 204 },
  { id: "himitsu_kichi", title: "秘密基地", band: "結束樂團", bpm: 180, noteCount: 968, durationSec: 232 },
  { id: "clamor", title: "紛亂嘈雜", band: "結束樂團", bpm: 95, noteCount: 1105, durationSec: 265 },
  { id: "reminiscence", title: "追憶", band: "結束樂團", bpm: 154, noteCount: 1148, durationSec: 276 },
  { id: "love_song", title: "唱不出情歌", band: "結束樂團", bpm: 185, noteCount: 788, durationSec: 189 },
  { id: "wasurete_yaranai", title: "絕不會忘記", band: "結束樂團", bpm: 184, noteCount: 931, durationSec: 223 },
  { id: "korogaru_iwa", title: "翻轉岩石,晨光灑落你身", band: "結束樂團", bpm: 149, noteCount: 1133, durationSec: 272 },
  { id: "inmu_king", title: "INMU KING", band: "AI", bpm: 133, noteCount: 1030, durationSec: 247 },
  { id: "stray_in_chaos", title: "在混亂中迷失", band: "Las Vegas", bpm: 197, noteCount: 943, durationSec: 226 },
  { id: "jump_around", title: "蹦蹦跳跳", band: "Las Vegas", bpm: 200, noteCount: 857, durationSec: 206 },
  { id: "just_awake", title: "正要清醒", band: "Las Vegas", bpm: 191, noteCount: 913, durationSec: 219 },
  { id: "let_me_hear", title: "讓我聽見", band: "Las Vegas", bpm: 184, noteCount: 947, durationSec: 227 },
  { id: "faint", title: "昏厥", band: "聯合公園", bpm: 135, noteCount: 697, durationSec: 167 },
  { id: "numb", title: "麻木感", band: "聯合公園", bpm: 110, noteCount: 777, durationSec: 186 },
  { id: "new_divide", title: "新界", band: "聯合公園", bpm: 118, noteCount: 1115, durationSec: 268 },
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
  return {
    firstClearCoins: RHYTHM_FIRST_CLEAR_COINS,
    firstClearDiamonds: RHYTHM_FIRST_CLEAR_DIAMONDS,
    songs: RHYTHM_SONGS.map((song) => {
      const rec = records[song.id] ?? EMPTY_RECORD;
      return {
        id: song.id,
        title: song.title,
        band: song.band,
        bpm: song.bpm,
        noteCount: song.noteCount,
        durationSec: song.durationSec,
        cleared: rec.cleared,
        fc: rec.fc,
        ap: rec.ap,
        bestCombo: rec.bestCombo,
        plays: rec.plays,
        rewardClaimed: rec.rewardClaimed,
      };
    }),
  };
}
