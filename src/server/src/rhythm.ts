// 練團室 rhythm game (2026-12-15): song catalog + per-song records.
//
// Two difficulties per song since 2026-12-18 （玩家）: 普通
// (normal) ~100 notes/minute and 困難 (hard) ~250 notes/minute,
// both within -10%~+20% (90-120 / 225-300 per minute; tolerance
// widened 2026-12-19). Charting rule since 2026-12-21 （玩家，
// superseding the 2026-12-19 quarter+eighth-only rule): quarter
// + eighth + 16th notes （四分＋八分＋十六分）, NO 32nds or
// finer (slot16 integer), long streams frequent on 困難 (about
// one 23-note passage per 19 seconds: two bars of eighth stream
// with 16th fills, denser in the second bar, then a breather
// bar), 6-note mini-streams on 普通 (about one per 38 seconds),
// doubles/offbeats allowed, taps only （單點 / 連點 / 雙押，
// no 長按， no 滑鍵）. With 16ths back, slow songs also reach
// ~250/minute on 困難. EVERY FUTURE SONG gets BOTH charts in one go to
// this rule, and its audio is loudness-normalised to about
// -8.5 LUFS before shipping (see client/src/rhythmChart.ts
// header for the full adding-a-song flow). On BOTH difficulties
// the first 2 seconds of the music carry no notes （玩家
// 2026-12-18: first note at t >= 2.0s, prep time). The charts
// live on the client (client/src/assets/charts/<songId>.chart
// for 困難， <songId>_normal.chart for 普通， loaded by
// client/src/rhythmChart.ts) next to the audio file 玩家
// supplied; the server keeps the catalog metadata the song list
// shows (title + band only, no cover) and the player's records
// per difficulty: cleared, FC (full combo, green badge) / AP
// (all perfect, red badge), best combo and play count. The
// first clear of each song ON EACH DIFFICULTY pays 100 coins +
// 100 diamonds exactly once （玩家 2026-12-18: 普通和困難首次
// 過關各領一次） — rewardClaimed per difficulty is the guard,
// so replaying never pays again. On top of that (2026-12-15,
// 玩家): every FULL COMBO settlement adds a random 5~20 to
// 吉他 and every ALL PERFECT adds a random 15~30 — AP is also
// an FC but only the AP range applies, never both — and this
// pays on every qualifying run on either difficulty, not just
// the first clear. 吉他 stays capped at 9,999, so near the cap
// the actual gain is whatever room is left.
//
// Charting history: 困難's 250/minute (raised 2026-12-17 from
// the 200 set 2026-12-15, itself halved from 400 because dense
// charts lagged); holds were brought back 2026-12-17 after
// being removed on 2026-12-15 for feel, the tail judgement was
// made tap-like the same day, and the feel still bothered 玩家
// （尾判還是難以形容）, so holds were removed for good later
// that day and all charts rewritten to the 250/minute standard
// — that standard became 困難 when 普通 was added 2026-12-18.
// Slow songs charted on the 16th grid until 2026-12-19, when
// 青春情結 was re-charted quarter+eighth as a trial and the
// other songs followed; on 2026-12-21 玩家 asked for the
// original quarter+eighth+16th charting back （「練團室的音遊
// 譜面還是用你一開始的4/8/16分音符下去做好了，現有的譜面
// 也改一下」) and all 35 songs were re-charted to the rule
// above (16ths 17.1-37.3% on 困難, 11.6-13.4% on 普通）. Records were kept across every rewrite: the
// pre-difficulty record key is the bare song id and still reads
// as the 困難 record (see rhythmRecordKey), so nothing already
// earned (badges, best combo, claimed first-clear reward) is
// lost or re-payable; 普通 starts as a fresh record per song.

export type RhythmDifficulty = "normal" | "hard";

export const RHYTHM_DIFFICULTIES: RhythmDifficulty[] = ["normal", "hard"];

/** Notes-per-minute baseline per difficulty （玩家 2026-12-18;
 * -10%~+20% tolerance since 2026-12-19; quarter+eighth+16th
 * grid since 2026-12-21 — see the file header). */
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
  /** 困難 note count: ~250/minute of audio duration within
   * -10%~+20% (quarter+eighth+16th grid — 2026-12-21). */
  noteCount: number;
  /** 普通 note count: ~100/minute within -10%~+20%. */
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
// itself only shows title + band. All 42 songs sit on the
// quarter+eighth+16th grid since 2026-12-21 (no 32nds; counts
// below are the re-charted ones — slow songs are back to
// ~250/minute on 困難 thanks to the 16ths).
export const RHYTHM_SONGS: RhythmSong[] = [
  { id: "seisyun_complex", title: "青春情結", band: "結束樂團", bpm: 190, noteCount: 854, normalNoteCount: 342, durationSec: 205 },
  { id: "chiisana_umi", title: "小小海洋", band: "結束樂團", bpm: 94, noteCount: 933, normalNoteCount: 373, durationSec: 224 },
  { id: "guitar_to_kodoku", title: "吉他,孤獨與藍色星球", band: "結束樂團", bpm: 193, noteCount: 954, normalNoteCount: 382, durationSec: 229 },
  { id: "nani_ga_warui", title: "有什麼不好", band: "結束樂團", bpm: 122, noteCount: 946, normalNoteCount: 378, durationSec: 227 },
  { id: "ano_band", title: "那個樂團", band: "結束樂團", bpm: 95, noteCount: 892, normalNoteCount: 357, durationSec: 214 },
  { id: "hitoribocchi_tokyo", title: "孤身一人的東京", band: "結束樂團", bpm: 96, noteCount: 967, normalNoteCount: 387, durationSec: 232 },
  { id: "seiza_ni_naretara", title: "若能化為星座", band: "結束樂團", bpm: 123, noteCount: 1075, normalNoteCount: 430, durationSec: 258 },
  { id: "distortion", title: "破音!!", band: "結束樂團", bpm: 176, noteCount: 850, normalNoteCount: 340, durationSec: 204 },
  { id: "himitsu_kichi", title: "秘密基地", band: "結束樂團", bpm: 180, noteCount: 967, normalNoteCount: 387, durationSec: 232 },
  { id: "clamor", title: "紛亂嘈雜", band: "結束樂團", bpm: 95, noteCount: 1104, normalNoteCount: 442, durationSec: 265 },
  { id: "reminiscence", title: "追憶", band: "結束樂團", bpm: 154, noteCount: 1150, normalNoteCount: 460, durationSec: 276 },
  { id: "love_song", title: "唱不出情歌", band: "結束樂團", bpm: 185, noteCount: 788, normalNoteCount: 315, durationSec: 189 },
  { id: "wasurete_yaranai", title: "絕不會忘記", band: "結束樂團", bpm: 184, noteCount: 929, normalNoteCount: 372, durationSec: 223 },
  { id: "korogaru_iwa", title: "翻轉岩石,晨光灑落你身", band: "結束樂團", bpm: 149, noteCount: 1133, normalNoteCount: 453, durationSec: 272 },
  { id: "inmu_king", title: "INMU KING", band: "AI", bpm: 133, noteCount: 1029, normalNoteCount: 412, durationSec: 247 },
  { id: "stray_in_chaos", title: "在混亂中迷失", band: "Las Vegas", bpm: 197, noteCount: 942, normalNoteCount: 377, durationSec: 226 },
  { id: "jump_around", title: "蹦蹦跳跳", band: "Las Vegas", bpm: 200, noteCount: 858, normalNoteCount: 343, durationSec: 206 },
  { id: "just_awake", title: "正要清醒", band: "Las Vegas", bpm: 191, noteCount: 912, normalNoteCount: 365, durationSec: 219 },
  { id: "let_me_hear", title: "讓我聽見", band: "Las Vegas", bpm: 184, noteCount: 946, normalNoteCount: 378, durationSec: 227 },
  { id: "faint", title: "昏厥", band: "聯合公園", bpm: 135, noteCount: 696, normalNoteCount: 278, durationSec: 167 },
  { id: "numb", title: "麻木感", band: "聯合公園", bpm: 110, noteCount: 775, normalNoteCount: 310, durationSec: 186 },
  { id: "new_divide", title: "新界", band: "聯合公園", bpm: 118, noteCount: 1117, normalNoteCount: 447, durationSec: 268 },
  // BABYMETAL pair added 2026-12-18 from files 玩家 supplied,
  // charted at both difficulties in one go per the standing rule
  // (RATATATA 140 BPM offset 0.011s, tail silence trimmed to
  // 215s; PA PA YA!! 118.5 BPM offset 0.058s, trimmed to
  // 234.4s; both re-encoded 192kbps like the rest, offsets
  // measured on the shipped files).
  { id: "ratatata", title: "RATATATA", band: "BABYMETAL", bpm: 140, noteCount: 896, normalNoteCount: 358, durationSec: 215 },
  { id: "pa_pa_ya", title: "PA PA YA!!", band: "BABYMETAL", bpm: 118.5, noteCount: 975, normalNoteCount: 390, durationSec: 234 },
  // 狐狸假面 142 BPM constant but sections re-anchor by whole
  // 16ths, and 抗爭之路 is the 205 BPM live take (506s after
  // trimming outro crowd) whose sections re-anchor too — both
  // use multi-segment charts like the Las Vegas songs.
  { id: "megitsune", title: "狐狸假面", band: "BABYMETAL", bpm: 142, noteCount: 1025, normalNoteCount: 410, durationSec: 246 },
  { id: "road_of_resistance", title: "抗爭之路", band: "BABYMETAL", bpm: 205, noteCount: 2108, normalNoteCount: 843, durationSec: 506 },
  // 甩頭狂熱者 (185 BPM live take, 9s near-silent intro trimmed,
  // sections re-anchor) and 失真 (195 BPM, clean single grid),
  // added the same day; all six BABYMETAL files loudness-
  // normalised to ~-8.5 LUFS like the rest of the catalog.
  { id: "headbangeeeeerrrrr", title: "甩頭狂熱者", band: "BABYMETAL", bpm: 185, noteCount: 1050, normalNoteCount: 420, durationSec: 252 },
  { id: "distortion_bm", title: "失真", band: "BABYMETAL", bpm: 195, noteCount: 771, normalNoteCount: 308, durationSec: 185 },
  { id: "light_and_darkness", title: "光與黑暗", band: "BABYMETAL", bpm: 128, noteCount: 996, normalNoteCount: 398, durationSec: 239 },
  // μ's+Awoki pair added 2026-12-20 from files 玩家 supplied,
  // charted at both difficulties in one go per the standing rule
  // (如今的我們 196 BPM offset 0.146s, 273s; 甜心黑豹+龍族
  // 183 BPM offset 0.146s, 284s; both loudness-normalised to
  // ~-8.5 LUFS via global_gain -4 steps, no re-encode).
  { id: "bokura_wa_ima", title: "如今的我們", band: "μ's+Awoki", bpm: 196, noteCount: 1138, normalNoteCount: 455, durationSec: 273 },
  { id: "cutie_panther", title: "甜心黑豹+龍族", band: "μ's+Awoki", bpm: 183, noteCount: 1183, normalNoteCount: 473, durationSec: 284 },
  // 精彩衝刺 added the same day from a file 玩家 supplied
  // (169 BPM offset 0.048s, 294s, global_gain -1 step to
  // -8.09 LUFS, no re-encode), both difficulties as above.
  { id: "wonderful_rush", title: "精彩衝刺", band: "μ's+Awoki", bpm: 169, noteCount: 1225, normalNoteCount: 490, durationSec: 294 },
  // 我們的LIVE added the same day from a file 玩家 supplied
  // (210 BPM offset 0.012s, 323s, global_gain -3 steps to
  // -9.23 LUFS, no re-encode), both difficulties as above.
  { id: "bokura_no_live", title: "我們的LIVE", band: "μ's+Awoki", bpm: 210, noteCount: 1346, normalNoteCount: 538, durationSec: 323 },
  // 孤獨的天堂 added the same day from a file 玩家 supplied
  // (144 BPM offset 0.128s, 275s, global_gain -1 step to
  // -8.43 LUFS, no re-encode), both difficulties as above.
  { id: "heaven", title: "孤獨的天堂", band: "μ's+Awoki", bpm: 144, noteCount: 1146, normalNoteCount: 458, durationSec: 275 },
  // 雪色光暈 added the same day from a file 玩家 supplied
  // (173 BPM offset 0.554s, 182s, already -8.40 LUFS so
  // global_gain 0 steps, no re-encode), both difficulties as above.
  { id: "snow_halation", title: "雪色光暈", band: "μ's+Awoki", bpm: 173, noteCount: 758, normalNoteCount: 303, durationSec: 182 },
  // YOASOBI pair added 2026-12-23 from files 玩家 supplied,
  // charted at both difficulties in one go per the standing rule
  // (怪物 170 BPM offset 0.308s, 208s, global_gain -1 step to
  // -8.35 LUFS; 祝福 170 BPM offset 0.052s, 198s, global_gain
  // -1 step to -7.90 LUFS; no re-encode either).
  { id: "kaibutsu", title: "怪物", band: "YOASOBI", bpm: 170, noteCount: 867, normalNoteCount: 347, durationSec: 208 },
  { id: "shukufuku", title: "祝福", band: "YOASOBI", bpm: 170, noteCount: 825, normalNoteCount: 330, durationSec: 198 },
  // 群青 + 三原色 added the same day from files 玩家 supplied,
  // both difficulties as above (群青 135 BPM offset 0.02s, 262s,
  // -7.99 LUFS; 三原色 200 BPM offset 0.28s, 226s, -8.33 LUFS;
  // global_gain steps, no re-encode).
  { id: "gunjou", title: "群青", band: "YOASOBI", bpm: 135, noteCount: 1092, normalNoteCount: 437, durationSec: 262 },
  { id: "sangenshoku", title: "三原色", band: "YOASOBI", bpm: 200, noteCount: 942, normalNoteCount: 377, durationSec: 226 },
  // 勇者 + 或許 + 亡靈 added the same day from files 玩家 supplied,
  // both difficulties as above (勇者 210 BPM offset 0.16s, 204s,
  // -9.21 LUFS; 或許 182 BPM offset 0.086s, 263s, -8.78 LUFS
  // unadjusted; 亡靈 145 BPM offset 0.01s, 186s, -8.43 LUFS;
  // global_gain steps, no re-encode).
  { id: "yuusha", title: "勇者", band: "YOASOBI", bpm: 210, noteCount: 850, normalNoteCount: 340, durationSec: 204 },
  { id: "tabun", title: "或許", band: "YOASOBI", bpm: 182, noteCount: 1096, normalNoteCount: 438, durationSec: 263 },
  { id: "undead", title: "亡靈", band: "YOASOBI", bpm: 145, noteCount: 775, normalNoteCount: 310, durationSec: 186 },
  // 偶像 + 幽靈東京 added the same day from files 玩家 supplied
  // (幽靈東京's singer shown as YOASOBI per 玩家), both
  // difficulties as above (偶像 166 BPM offset 0.04s, 226s,
  // -8.53 LUFS; 幽靈東京 124 BPM offset 0.12s, 209s, -8.52 LUFS;
  // global_gain steps, no re-encode). Catalog now 44 songs,
  // YOASOBI nine, grouped together by sortedRhythmSongs below.
  { id: "idol", title: "偶像", band: "YOASOBI", bpm: 166, noteCount: 942, normalNoteCount: 377, durationSec: 226 },
  { id: "yurei_tokyo", title: "幽靈東京", band: "YOASOBI", bpm: 124, noteCount: 871, normalNoteCount: 348, durationSec: 209 },
  // 飛天 added the same day from a file 玩家 supplied, both
  // difficulties as above (130 BPM offset 0.07s, 184s, -7.70 LUFS
  // via global_gain steps, no re-encode). Catalog now 45 songs,
  // YOASOBI ten, grouped together by sortedRhythmSongs below.
  { id: "hiten", title: "飛天", band: "YOASOBI", bpm: 130, noteCount: 767, normalNoteCount: 307, durationSec: 184 },
  // 腦漿炸裂女孩 + 太陽系迪斯可 added 2026-12-30 from files 玩家
  // supplied (singer shown as 初音+Re:ply per 玩家), both
  // difficulties as above (腦漿炸裂女孩 155 BPM offset 0.136s,
  // 200s, -2.82 -> -8.74 LUFS; 太陽系迪斯可 150 BPM offset
  // 0.078s, 210s, -5.92 -> -8.74 LUFS; volume-adjusted
  // re-encode, offset revalidated). Catalog now 47 songs,
  // 初音+Re:ply two, grouped together by sortedRhythmSongs below.
  { id: "noushou", title: "腦漿炸裂女孩", band: "初音+Re:ply", bpm: 155, noteCount: 833, normalNoteCount: 333, durationSec: 200 },
  { id: "taiyoukei_disco", title: "太陽系迪斯可", band: "初音+Re:ply", bpm: 150, noteCount: 875, normalNoteCount: 350, durationSec: 210 },
  // 砂之惑星 + 千本櫻 added the same day from files 玩家
  // supplied (singer shown as 初音+Re:ply per 玩家), both
  // difficulties as above (砂之惑星 95 BPM offset 0.084s,
  // 257s, -6.66 -> -8.75 LUFS; 千本櫻 154 BPM offset
  // 0.168s, 251s, -3.67 -> -8.74 LUFS; volume-adjusted
  // re-encode, offset revalidated). Catalog now 49 songs,
  // 初音+Re:ply four, grouped together by sortedRhythmSongs below.
  { id: "suna_no_wakusei", title: "砂之惑星", band: "初音+Re:ply", bpm: 95, noteCount: 1071, normalNoteCount: 428, durationSec: 257 },
  { id: "senbonzakura", title: "千本櫻", band: "初音+Re:ply", bpm: 154, noteCount: 1046, normalNoteCount: 418, durationSec: 251 },
  // 外星人外星人 + 洛基 added the same day from files 玩家
  // supplied (singer shown as 初音+Re:ply per 玩家), both
  // difficulties as above (外星人外星人 152 BPM offset 0.092s,
  // 186s, -4.98 -> -8.74 LUFS; 洛基 150 BPM offset 0.07s,
  // 231s, -6.00 -> -8.74 LUFS; volume-adjusted re-encode,
  // offset revalidated). Catalog now 51 songs, 初音+Re:ply
  // six, grouped together by sortedRhythmSongs below.
  { id: "alien_alien", title: "外星人外星人", band: "初音+Re:ply", bpm: 152, noteCount: 775, normalNoteCount: 310, durationSec: 186 },
  { id: "roki", title: "洛基", band: "初音+Re:ply", bpm: 150, noteCount: 962, normalNoteCount: 385, durationSec: 231 },
  // 夏露露 added the same day from a file 玩家 supplied
  // (singer shown as Re:ply+翻唱 per 玩家, a new band group
  // after 初音+Re:ply), both difficulties as above (145 BPM
  // offset 0.008s, 234s, -4.42 -> -8.74 LUFS; volume-
  // adjusted re-encode, offset revalidated). Catalog now
  // 52 songs, grouped by sortedRhythmSongs below.
  { id: "charles", title: "夏露露", band: "Re:ply+翻唱", bpm: 145, noteCount: 975, normalNoteCount: 390, durationSec: 234 },
  // 幽靈守則 added the same day from a file 玩家 supplied
  // (singer shown as Re:ply+翻唱 per 玩家), both difficulties
  // as above (210 BPM offset 0.094s, 215s, -4.47 -> -8.74
  // LUFS; volume-adjusted re-encode, offset revalidated).
  // Catalog now 53 songs, Re:ply+翻唱 two grouped together
  // by sortedRhythmSongs below.
  { id: "ghost_rule", title: "幽靈守則", band: "Re:ply+翻唱", bpm: 210, noteCount: 896, normalNoteCount: 358, durationSec: 215 },
  // 破壞現狀 added the same day from a file 玩家 supplied
  // (singer shown as Re:ply+翻唱 per 玩家), both difficulties
  // as above (194 BPM offset 0.232s, 91s, -5.58 -> -8.74
  // LUFS; volume-adjusted re-encode, offset revalidated).
  // Catalog now 54 songs, Re:ply+翻唱 three grouped together
  // by sortedRhythmSongs below.
  { id: "genjou_destruction", title: "破壞現狀", band: "Re:ply+翻唱", bpm: 194, noteCount: 379, normalNoteCount: 152, durationSec: 91 },
  // 新寶島 + unravel added the same day from files 玩家
  // supplied (singer shown as Re:ply+翻唱 per 玩家), both
  // difficulties as above (新寶島 158 BPM offset 0.008s,
  // 304s, -6.03 -> -8.74 LUFS; unravel 135 BPM offset
  // 0.164s, 233s, -6.18 -> -8.74 LUFS; volume-adjusted
  // re-encode, offset revalidated). Catalog now 56 songs,
  // Re:ply+翻唱 five grouped together by sortedRhythmSongs.
  { id: "shintakara", title: "新寶島", band: "Re:ply+翻唱", bpm: 158, noteCount: 1267, normalNoteCount: 507, durationSec: 304 },
  { id: "unravel", title: "unravel", band: "Re:ply+翻唱", bpm: 135, noteCount: 971, normalNoteCount: 388, durationSec: 233 },
  // 前前前世 added the same day from a file 玩家 supplied
  // (singer shown as Re:ply+翻唱 per 玩家), both difficulties
  // as above (190 BPM offset 0.088s, 283s, -5.36 -> -8.74
  // LUFS; volume-adjusted re-encode, offset revalidated).
  // Catalog now 57 songs, Re:ply+翻唱 six grouped together
  // by sortedRhythmSongs below.
  { id: "zenzenzense", title: "前前前世", band: "Re:ply+翻唱", bpm: 190, noteCount: 1179, normalNoteCount: 472, durationSec: 283 },
  // 幽靈戰船 + III added the same day from files 玩家
  // supplied (singer shown as 寶鐘瑪琳 per 玩家, a new band
  // group last), both difficulties as above (幽靈戰船 160
  // BPM offset 0.17s, 275s, -5.68 -> -8.74 LUFS; III 134
  // BPM offset 0.08s, 194s, -5.02 -> -8.74 LUFS; volume-
  // adjusted re-encode, offset revalidated). Catalog now
  // 59 songs, 寶鐘瑪琳 two grouped together at the end by
  // sortedRhythmSongs below.
  { id: "yuureisensen", title: "幽靈戰船", band: "寶鐘瑪琳", bpm: 160, noteCount: 1146, normalNoteCount: 458, durationSec: 275 },
  { id: "iii", title: "III", band: "寶鐘瑪琳", bpm: 134, noteCount: 808, normalNoteCount: 323, durationSec: 194 },
  // 寶鐘海賊團 + 美少女無罪 added the same day from files
  // 玩家 supplied (singer shown as 寶鐘瑪琳 per 玩家), both
  // difficulties as above (寶鐘海賊團 170 BPM offset 0.256s,
  // 110s, -7.05 -> -8.74 LUFS; 美少女無罪 170 BPM offset
  // 0.046s, 219s, -6.06 -> -8.74 LUFS; volume-adjusted
  // re-encode, offset revalidated). Catalog now 61 songs,
  // 寶鐘瑪琳 four grouped together by sortedRhythmSongs.
  { id: "ahoy", title: "寶鐘海賊團", band: "寶鐘瑪琳", bpm: 170, noteCount: 458, normalNoteCount: 183, durationSec: 110 },
  { id: "bishoujo_muzai", title: "美少女無罪", band: "寶鐘瑪琳", bpm: 170, noteCount: 912, normalNoteCount: 365, durationSec: 219 },
  // Unison added the same day from a file 玩家 supplied
  // (singer shown as 寶鐘瑪琳 per 玩家), both difficulties as
  // above (160 BPM offset 0.036s, 246s, -14.37 -> about
  // -8.5 LUFS gain+limiter). Catalog now 62 songs,
  // 寶鐘瑪琳 five grouped together by sortedRhythmSongs.
  { id: "unison", title: "Unison", band: "寶鐘瑪琳", bpm: 160, noteCount: 1025, normalNoteCount: 410, durationSec: 246 },
];

/**
 * Song-list order （玩家 2026-12-23): 結束樂團 always on top,
 * every other band's songs grouped together (bands in
 * first-appearance order in the catalog, original order kept
 * inside each band), so future additions never scatter a band
 * across the list. Stable sort on (band rank, catalog index).
 */
export function sortedRhythmSongs(): RhythmSong[] {
  const bandRank = new Map<string, number>();
  for (const song of RHYTHM_SONGS) {
    if (!bandRank.has(song.band)) bandRank.set(song.band, bandRank.size);
  }
  const rank = (song: RhythmSong) =>
    song.band === "結束樂團" ? -1 : (bandRank.get(song.band) ?? 0);
  return RHYTHM_SONGS.map((song, index) => ({ song, index }))
    .sort((a, b) => rank(a.song) - rank(b.song) || a.index - b.index)
    .map(({ song }) => song);
}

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
    songs: sortedRhythmSongs().map((song) => ({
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
