// 練團室 interrupted-run record + memory diagnostics.
//
// Split out of rhythmUi.tsx in the 2026-12-17 瘦身 (code splitting):
// App.tsx reads this record on room entry to report an interrupted
// run, and importing it from rhythmUi would pull the whole rhythm
// game (charts included) back into the entry bundle. This module is
// deliberately tiny and dependency-free so the room entry stays lean;
// rhythmUi.tsx writes the record, App.tsx consumes it.
//
// One small localStorage record describing the latest 練團室 run.
// It is written when a song starts loading, when play begins, when
// the page is hidden / page-hidden / frozen, and when the run ends
// normally (finished / quit / load error) — never per frame, so it
// costs nothing during gameplay. If the phone reclaims the page
// mid-song, no cleanup runs and the record stays in an active state
// stamped with the dead page's performance.timeOrigin; the next
// room entry (App.tsx) consumes it and tells 玩家 the run was
// interrupted. It must not say he switched to the background:
// hidden/pagehide/freeze fire just the same when the system
// reclaims, freezes or reloads the page on its own (2026-12-17,
// {name}： 我明明沒有切背景，系統卻說我切到背景 — the old toast
// blamed the background whenever the last event was hidden or
// pagehide, and freeze was even recorded as pagehide). The raw
// last event stays in the record for diagnosis only. The record
// is kept after reporting (state "reported") so the interruption
// is on file, and the next run overwrites it.
//
// 瘦身 diagnostics (2026-12-17, 玩家核准「照這樣瘦身」…順便加紀錄
// 確認）: each write also stamps the JS heap, how many KB of JS the
// page has actually fetched so far (entry + whichever feature chunks
// were opened — the number that proves unused features stayed
// unloaded), and how the song is being fed (direct stream /
// on-device cache / downloaded Blob). If a run still gets reclaimed,
// the record shows exactly how heavy the page was and which path the
// song took.

export type RhythmRunState =
  | "loading"
  | "playing"
  | "paused"
  | "hidden"
  | "pagehide"
  | "freeze"
  | "finished"
  | "quit"
  | "load-error"
  | "reported";

/** How the current song reaches the <audio> element. */
export type RhythmSongSource = "stream" | "cache" | "download";

interface RhythmRunRecord {
  state: RhythmRunState;
  songId: string;
  title: string;
  startedAt: number;
  updatedAt: number;
  /** performance.timeOrigin of the page that wrote the record. */
  pageTimeOrigin: number;
  lastEvent: RhythmRunState;
  songTimeSec?: number;
  /** JS heap at the last write, when the browser exposes it. */
  heapMB?: number;
  /** navigator.deviceMemory (GB), when exposed. */
  deviceMemoryGB?: number;
  /** KB of JS fetched by this page so far (entry + opened chunks). */
  jsFetchedKB?: number;
  /** Song feed path for this run, once known. */
  songSource?: RhythmSongSource;
}

const RHYTHM_RUN_KEY = "kita-rhythm-run-v1";
const RHYTHM_ACTIVE_STATES: ReadonlySet<RhythmRunState> = new Set([
  "loading",
  "playing",
  "paused",
  "hidden",
  "pagehide",
  "freeze",
]);

function rhythmMemorySnapshot(): Pick<
  RhythmRunRecord,
  "heapMB" | "deviceMemoryGB" | "jsFetchedKB"
> {
  const snapshot: Pick<
    RhythmRunRecord,
    "heapMB" | "deviceMemoryGB" | "jsFetchedKB"
  > = {};
  try {
    const memory = (
      performance as Performance & { memory?: { usedJSHeapSize?: number } }
    ).memory;
    if (memory && typeof memory.usedJSHeapSize === "number") {
      snapshot.heapMB = Math.round(memory.usedJSHeapSize / 1_048_576);
    }
  } catch {
    // Best-effort diagnostics only.
  }
  try {
    const deviceMemory = (navigator as Navigator & { deviceMemory?: number })
      .deviceMemory;
    if (typeof deviceMemory === "number") snapshot.deviceMemoryGB = deviceMemory;
  } catch {
    // Best-effort diagnostics only.
  }
  try {
    // Sum the transfer sizes of every script this page fetched:
    // after the 瘦身 split this stays near the entry+room size until
    // a feature is actually opened. transferSize is 0 for
    // cache-served entries on some browsers; fall back to the
    // decoded body size so the number still means "JS on board".
    let bytes = 0;
    for (const entry of performance.getEntriesByType("resource")) {
      const resource = entry as PerformanceResourceTiming;
      if (resource.initiatorType !== "script" && !/\.js($|\?)/.test(resource.name)) {
        continue;
      }
      bytes += resource.transferSize > 0
        ? resource.transferSize
        : resource.decodedBodySize;
    }
    if (bytes > 0) snapshot.jsFetchedKB = Math.round(bytes / 1024);
  } catch {
    // Best-effort diagnostics only.
  }
  return snapshot;
}

function readRhythmRun(): RhythmRunRecord | null {
  try {
    const raw = localStorage.getItem(RHYTHM_RUN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RhythmRunRecord>;
    if (
      typeof parsed.state !== "string" ||
      typeof parsed.songId !== "string" ||
      typeof parsed.title !== "string" ||
      typeof parsed.startedAt !== "number" ||
      typeof parsed.updatedAt !== "number" ||
      typeof parsed.pageTimeOrigin !== "number"
    ) {
      return null;
    }
    return parsed as RhythmRunRecord;
  } catch {
    return null;
  }
}

function writeRhythmRun(record: RhythmRunRecord): void {
  try {
    localStorage.setItem(RHYTHM_RUN_KEY, JSON.stringify(record));
  } catch {
    // Storage unavailable: the game still plays, just unrecorded.
  }
}

export function beginRhythmRun(
  song: { id: string; title: string },
  state: "loading" | "playing",
): void {
  const now = Date.now();
  const existing = readRhythmRun();
  // Loading → playing is the same run: keep its original start
  // (and the song source recorded while loading).
  const sameRun =
    existing !== null &&
    existing.songId === song.id &&
    RHYTHM_ACTIVE_STATES.has(existing.state) &&
    Math.abs(existing.pageTimeOrigin - performance.timeOrigin) < 1;
  writeRhythmRun({
    state,
    songId: song.id,
    title: song.title,
    startedAt: sameRun ? existing.startedAt : now,
    updatedAt: now,
    pageTimeOrigin: performance.timeOrigin,
    lastEvent: state,
    ...(sameRun && existing.songSource
      ? { songSource: existing.songSource }
      : {}),
    ...rhythmMemorySnapshot(),
  });
}

export function updateRhythmRun(
  state: RhythmRunState,
  songTimeSec?: number,
): void {
  const existing = readRhythmRun();
  if (!existing) return;
  writeRhythmRun({
    ...existing,
    state,
    lastEvent: state,
    updatedAt: Date.now(),
    pageTimeOrigin: performance.timeOrigin,
    ...(typeof songTimeSec === "number" && Number.isFinite(songTimeSec)
      ? { songTimeSec: Math.round(songTimeSec * 10) / 10 }
      : {}),
    ...rhythmMemorySnapshot(),
  });
}

/** Stamp how this run's song is fed, once the loader decides. */
export function setRhythmRunSongSource(source: RhythmSongSource): void {
  const existing = readRhythmRun();
  if (!existing || existing.songSource === source) return;
  writeRhythmRun({
    ...existing,
    songSource: source,
    updatedAt: Date.now(),
    ...rhythmMemorySnapshot(),
  });
}

/**
 * Called once when the room loads. Returns the interrupted run
 * when the record is still active but was written by a previous
 * page (this page is a reload — the old one was reclaimed, closed
 * or crashed mid-run), and marks it reported so it shows once.
 */
export function consumeInterruptedRhythmRun(): {
  title: string;
  state: RhythmRunState;
  lastEvent: RhythmRunState;
} | null {
  const record = readRhythmRun();
  if (!record || !RHYTHM_ACTIVE_STATES.has(record.state)) return null;
  // Same page (the run belongs to this load) or a newer page wrote
  // it: not an interruption this entry should report.
  if (record.pageTimeOrigin >= performance.timeOrigin - 1) return null;
  writeRhythmRun({
    ...record,
    state: "reported",
    updatedAt: Date.now(),
  });
  return { title: record.title, state: record.state, lastEvent: record.lastEvent };
}
