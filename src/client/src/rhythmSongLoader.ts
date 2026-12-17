// 練團室 song byte loading (2026-12-15 loading fix A+B).
//
// A: songs are only fetched after the player taps 演奏 (the song
// list itself requests no audio — no more preloading 青春情結 and
// stealing bandwidth from the song actually picked). The download
// is streamed so the 演奏 button can show an integer percent, and
// a 15-second stall timer (reset by every chunk, no total-duration
// cap) aborts a stuck download so the button can offer 重新載入.
//
// B: downloaded songs persist on the device so replays skip the
// network: Cache Storage first ("kita-rhythm-songs-v1", keyed by
// the hashed bundle URL, so a replaced song file is a different
// key and never plays a stale copy), then IndexedDB (same caps),
// then the one prepared song kept in rhythmUi.tsx plus
// fetch cache:"force-cache". At most 5 songs / 32MB persist (trimmed
// from 8 / 48MB in the 2026-12-17 lag fix — fewer retained songs,
// less memory/storage pressure on phones), LRU evicted, and keys
// from older bundle hashes are pruned. Only a complete download is
// stored (never a partial body); the caller defers the write until
// the run ends so it never competes with gameplay, and every cache
// operation is best-effort: any failure just falls through to the
// network.
//
// Direct streaming (2026-12-17 瘦身）: a song that is NOT in the
// persistent cache no longer downloads into an ArrayBuffer + Blob
// before play — rhythmUi streams it straight from its asset URL
// through the <audio> element, so neither the compressed bytes nor
// a Blob copy sit in memory during the run. loadCachedSongBytes()
// below is the cache-only probe for that path; after a streamed run
// ends, persistSongFromNetwork() fetches the bytes in the background
// and stores them, so the NEXT play of that song is a local cache
// hit exactly as before. fetchSongBytes() (download-then-Blob)
// remains as the fallback when direct streaming fails to prepare.

export type SongLoadProgress =
  | { phase: "loading"; percent: number | null }
  | { phase: "preparing" };

export type SongBytesSource = "cache" | "indexeddb" | "network";

export interface SongBytesResult {
  bytes: ArrayBuffer;
  contentType: string;
  source: SongBytesSource;
  /** Background best-effort persist; null when already persistent. */
  persist: (() => Promise<void>) | null;
  /** Remove this song from every persistent store (corrupt copy). */
  invalidate: () => Promise<void>;
}

export const SONG_CACHE_NAME = "kita-rhythm-songs-v1";
const IDB_NAME = "kita-rhythm-songs-v1";
const IDB_SONGS_STORE = "songs";
const IDB_META_STORE = "meta";
const META_STORAGE_KEY = "kita-rhythm-songs-v1-meta";
const IDB_USED_STORAGE_KEY = "kita-rhythm-songs-v1-idb-used";
export const MAX_PERSISTENT_SONGS = 5;
// Decimal MB so the cap holds under either reading of "32MB".
export const MAX_PERSISTENT_BYTES = 32_000_000;
const STALL_MS = 15_000;
const CACHE_READ_TIMEOUT_MS = 5_000;

type ProgressFn = (progress: SongLoadProgress) => void;

interface SongMeta {
  size: number;
  lastUsed: number;
}
type MetaMap = Record<string, SongMeta>;

interface PersistentEntry {
  backend: "cache" | "indexeddb";
  url: string;
  size: number;
  lastUsed: number;
}

interface IdbSongRecord {
  url: string;
  bytes: ArrayBuffer;
  contentType: string;
}
interface IdbMetaRecord extends SongMeta {
  url: string;
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function absoluteUrl(url: string): string {
  try {
    return new URL(url, window.location.href).href;
  } catch {
    return url;
  }
}

function report(onProgress: ProgressFn | undefined, progress: SongLoadProgress): void {
  try {
    onProgress?.(progress);
  } catch {
    // A broken progress listener must never break the download.
  }
}

function throwIfAborted(signal: AbortSignal | undefined): void {
  if (signal?.aborted) {
    throw signal.reason instanceof Error
      ? signal.reason
      : new Error("song load aborted");
  }
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("song cache timeout")), ms);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

function storageGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function readMeta(): MetaMap {
  try {
    const raw = storageGet(META_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const meta: MetaMap = {};
    for (const [url, value] of Object.entries(parsed)) {
      if (!value || typeof value !== "object") continue;
      const { size, lastUsed } = value as Partial<SongMeta>;
      if (typeof size === "number" && typeof lastUsed === "number") {
        meta[url] = { size, lastUsed };
      }
    }
    return meta;
  } catch {
    return {};
  }
}

function writeMeta(meta: MetaMap): boolean {
  try {
    return storageSet(META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    return false;
  }
}

function idbUsed(): boolean {
  return storageGet(IDB_USED_STORAGE_KEY) === "1";
}

function markIdbUsed(): void {
  storageSet(IDB_USED_STORAGE_KEY, "1");
}

// ---------------------------------------------------------------------------
// LRU eviction planning (pure, so the caps are easy to verify)
// ---------------------------------------------------------------------------

export interface EvictionCandidate {
  key: string;
  size: number;
  lastUsed: number;
}

/**
 * Keys to evict, oldest first, until count and bytes fit the caps.
 * Protected keys are never evicted; extraCount/extraBytes reserve
 * room for an incoming song that is not stored yet.
 */
export function planEvictions(
  entries: readonly EvictionCandidate[],
  options: {
    maxCount?: number;
    maxBytes?: number;
    protectKeys?: ReadonlySet<string>;
    extraCount?: number;
    extraBytes?: number;
  } = {},
): string[] {
  const maxCount = options.maxCount ?? MAX_PERSISTENT_SONGS;
  const maxBytes = options.maxBytes ?? MAX_PERSISTENT_BYTES;
  const protect = options.protectKeys ?? new Set<string>();
  let count = entries.length + (options.extraCount ?? 0);
  let bytes =
    entries.reduce((sum, e) => sum + Math.max(0, e.size), 0) +
    (options.extraBytes ?? 0);
  const oldestFirst = [...entries].sort(
    (a, b) => a.lastUsed - b.lastUsed || b.size - a.size || a.key.localeCompare(b.key),
  );
  const evict: string[] = [];
  for (const entry of oldestFirst) {
    if (count <= maxCount && bytes <= maxBytes) break;
    if (protect.has(entry.key)) continue;
    evict.push(entry.key);
    count -= 1;
    bytes -= Math.max(0, entry.size);
  }
  return evict;
}

// ---------------------------------------------------------------------------
// Persistent stores
// ---------------------------------------------------------------------------

// All persistent mutations run through one queue so background
// writes, LRU touches, pruning and eviction cannot interleave and
// resurrect an evicted song or double-count the caps.
let mutationQueue: Promise<void> = Promise.resolve();
function enqueueMutation<T>(fn: () => Promise<T>): Promise<T> {
  const run = mutationQueue.then(fn, fn);
  mutationQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function openSongCache(): Promise<Cache | null> {
  try {
    if (typeof caches === "undefined") return null;
    return await withTimeout(caches.open(SONG_CACHE_NAME), CACHE_READ_TIMEOUT_MS);
  } catch {
    return null;
  }
}

let dbPromise: Promise<IDBDatabase | null> | null = null;
function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    let settled = false;
    const finish = (db: IDBDatabase | null) => {
      if (settled) {
        db?.close();
        return;
      }
      settled = true;
      if (!db) dbPromise = null;
      resolve(db);
    };
    try {
      if (typeof indexedDB === "undefined") {
        finish(null);
        return;
      }
      const request = indexedDB.open(IDB_NAME, 1);
      const timer = setTimeout(() => finish(null), CACHE_READ_TIMEOUT_MS);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IDB_SONGS_STORE)) {
          db.createObjectStore(IDB_SONGS_STORE, { keyPath: "url" });
        }
        if (!db.objectStoreNames.contains(IDB_META_STORE)) {
          db.createObjectStore(IDB_META_STORE, { keyPath: "url" });
        }
      };
      request.onsuccess = () => {
        clearTimeout(timer);
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        finish(db);
      };
      request.onerror = () => {
        clearTimeout(timer);
        finish(null);
      };
      request.onblocked = () => {
        clearTimeout(timer);
        finish(null);
      };
    } catch {
      finish(null);
    }
  });
  return dbPromise;
}

async function idbMayExist(): Promise<boolean> {
  if (idbUsed()) return true;
  try {
    const factory = indexedDB as IDBFactory & {
      databases?: () => Promise<{ name?: string }[]>;
    };
    if (!factory.databases) return false;
    const dbs = await withTimeout(factory.databases(), 1_000);
    return dbs.some((db) => db.name === IDB_NAME);
  } catch {
    return false;
  }
}

function idbRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("indexeddb error"));
  });
}

function idbTransactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("indexeddb error"));
    tx.onabort = () => reject(tx.error ?? new Error("indexeddb aborted"));
  });
}

async function idbGetSong(db: IDBDatabase, url: string): Promise<IdbSongRecord | null> {
  const tx = db.transaction(IDB_SONGS_STORE, "readonly");
  const record = await withTimeout(
    idbRequest(tx.objectStore(IDB_SONGS_STORE).get(url) as IDBRequest<IdbSongRecord | undefined>),
    CACHE_READ_TIMEOUT_MS,
  );
  return record ?? null;
}

async function idbGetAllMeta(db: IDBDatabase): Promise<IdbMetaRecord[]> {
  const tx = db.transaction(IDB_META_STORE, "readonly");
  return idbRequest(
    tx.objectStore(IDB_META_STORE).getAll() as IDBRequest<IdbMetaRecord[]>,
  );
}

async function idbPutSong(
  db: IDBDatabase,
  record: IdbSongRecord,
  meta: IdbMetaRecord,
): Promise<void> {
  const tx = db.transaction([IDB_SONGS_STORE, IDB_META_STORE], "readwrite");
  tx.objectStore(IDB_SONGS_STORE).put(record);
  tx.objectStore(IDB_META_STORE).put(meta);
  await idbTransactionDone(tx);
}

async function idbPutMeta(db: IDBDatabase, meta: IdbMetaRecord): Promise<void> {
  const tx = db.transaction(IDB_META_STORE, "readwrite");
  tx.objectStore(IDB_META_STORE).put(meta);
  await idbTransactionDone(tx);
}

async function idbDeleteSongs(db: IDBDatabase, urls: readonly string[]): Promise<void> {
  if (urls.length === 0) return;
  const tx = db.transaction([IDB_SONGS_STORE, IDB_META_STORE], "readwrite");
  for (const url of urls) {
    tx.objectStore(IDB_SONGS_STORE).delete(url);
    tx.objectStore(IDB_META_STORE).delete(url);
  }
  await idbTransactionDone(tx);
}

interface CollectedEntries {
  entries: PersistentEntry[];
  cache: Cache | null;
  db: IDBDatabase | null;
  meta: MetaMap;
}

/** Snapshot both stores (IndexedDB only when it may hold songs). */
async function collectEntries(includeIdb: boolean): Promise<CollectedEntries> {
  const entries: PersistentEntry[] = [];
  const meta = readMeta();
  const cache = await openSongCache();
  if (cache) {
    try {
      const keys = await cache.keys();
      for (let i = 0; i < keys.length; i++) {
        const request = keys[i];
        if (!request) continue;
        const url = request.url;
        let size = meta[url]?.size;
        let lastUsed = meta[url]?.lastUsed;
        if (size === undefined || lastUsed === undefined) {
          // Metadata lost (e.g. localStorage cleared): rebuild from
          // the headers stored with the response.
          try {
            const stored = await cache.match(request);
            if (stored) {
              const headerSize = Number(stored.headers.get("x-kita-song-size"));
              const headerUsed = Number(stored.headers.get("x-kita-song-last-used"));
              const length = Number(stored.headers.get("content-length"));
              if (size === undefined) {
                size = Number.isFinite(headerSize) && headerSize > 0
                  ? headerSize
                  : Number.isFinite(length) && length > 0
                    ? length
                    : 0;
              }
              if (lastUsed === undefined) {
                lastUsed = Number.isFinite(headerUsed) && headerUsed > 0 ? headerUsed : i;
              }
              void stored.body?.cancel().catch(() => undefined);
            }
          } catch {
            // Header rebuild is best-effort; size 0 only weakens
            // the byte cap for that entry until it is rewritten.
          }
        }
        entries.push({
          backend: "cache",
          url,
          size: size ?? 0,
          lastUsed: lastUsed ?? i,
        });
      }
    } catch {
      // Listing failed: treat the store as empty for eviction.
    }
  }
  let db: IDBDatabase | null = null;
  if (includeIdb) {
    db = await openDb();
    if (db) {
      try {
        for (const record of await idbGetAllMeta(db)) {
          entries.push({
            backend: "indexeddb",
            url: record.url,
            size: record.size,
            lastUsed: record.lastUsed,
          });
        }
      } catch {
        // Same best-effort rule as above.
      }
    }
  }
  return { entries, cache, db, meta };
}

async function deleteEntries(
  collected: CollectedEntries,
  toDelete: readonly PersistentEntry[],
): Promise<void> {
  if (toDelete.length === 0) return;
  const cacheUrls = toDelete.filter((e) => e.backend === "cache").map((e) => e.url);
  const idbUrls = toDelete.filter((e) => e.backend === "indexeddb").map((e) => e.url);
  if (collected.cache) {
    for (const url of cacheUrls) {
      try {
        await collected.cache.delete(url);
      } catch {
        // Best-effort.
      }
      delete collected.meta[url];
    }
    writeMeta(collected.meta);
  }
  if (collected.db && idbUrls.length > 0) {
    try {
      await idbDeleteSongs(collected.db, idbUrls);
    } catch {
      // Best-effort.
    }
  }
}

/**
 * Prune stale bundle-hash keys and evict LRU excess so the stored
 * songs fit the caps (5 songs / 32MB), optionally reserving room
 * for an incoming song. Runs inside the mutation queue.
 */
async function enforceCaps(
  currentUrls: ReadonlySet<string>,
  options: {
    protectUrl?: string;
    incoming?: { url: string; size: number };
    includeIdb: boolean;
  },
): Promise<void> {
  const collected = await collectEntries(options.includeIdb);
  const stale = collected.entries.filter(
    (e) => !currentUrls.has(e.url) && e.url !== options.protectUrl,
  );
  await deleteEntries(collected, stale);
  const remaining = collected.entries.filter(
    (e) =>
      currentUrls.has(e.url) &&
      // The incoming song replaces any stored copy of itself.
      e.url !== options.incoming?.url,
  );
  const protectKeys = new Set<string>();
  if (options.protectUrl) {
    protectKeys.add(`cache:${options.protectUrl}`);
    protectKeys.add(`indexeddb:${options.protectUrl}`);
  }
  const evictKeys = new Set(
    planEvictions(
      remaining.map((e) => ({
        key: `${e.backend}:${e.url}`,
        size: e.size,
        lastUsed: e.lastUsed,
      })),
      {
        protectKeys,
        extraCount: options.incoming ? 1 : 0,
        extraBytes: options.incoming?.size ?? 0,
      },
    ),
  );
  await deleteEntries(
    collected,
    remaining.filter((e) => evictKeys.has(`${e.backend}:${e.url}`)),
  );
}

function songResponse(bytes: ArrayBuffer, contentType: string, lastUsed: number): Response {
  return new Response(bytes.slice(0), {
    status: 200,
    headers: {
      "content-type": contentType,
      "content-length": String(bytes.byteLength),
      "x-kita-song-size": String(bytes.byteLength),
      "x-kita-song-last-used": String(lastUsed),
    },
  });
}

/** Persist a complete, successfully prepared download. Background only. */
async function persistSongBytes(
  url: string,
  currentUrls: ReadonlySet<string>,
  bytes: ArrayBuffer,
  contentType: string,
): Promise<void> {
  await enqueueMutation(async () => {
    const size = bytes.byteLength;
    const lastUsed = Date.now();
    const cache = await openSongCache();
    if (cache) {
      try {
        await enforceCaps(currentUrls, {
          protectUrl: url,
          incoming: { url, size },
          includeIdb: idbUsed(),
        });
        await cache.put(url, songResponse(bytes, contentType, lastUsed));
        const meta = readMeta();
        meta[url] = { size, lastUsed };
        writeMeta(meta);
        await enforceCaps(currentUrls, { protectUrl: url, includeIdb: idbUsed() });
        return;
      } catch {
        // Quota / private mode / …: fall through to IndexedDB.
      }
    }
    const db = await openDb();
    if (!db) return;
    try {
      await enforceCaps(currentUrls, {
        protectUrl: url,
        incoming: { url, size },
        includeIdb: true,
      });
      await idbPutSong(
        db,
        { url, bytes: bytes.slice(0), contentType },
        { url, size, lastUsed },
      );
      markIdbUsed();
      await enforceCaps(currentUrls, { protectUrl: url, includeIdb: true });
    } catch {
      // Best-effort: the song still plays from memory this time.
    }
  });
}

async function deletePersistentSong(url: string): Promise<void> {
  await enqueueMutation(async () => {
    const collected = await collectEntries(true);
    await deleteEntries(
      collected,
      collected.entries.filter((e) => e.url === url),
    );
    // A copy could exist without a meta record; delete directly too.
    if (collected.cache) {
      try {
        await collected.cache.delete(url);
      } catch {
        // Best-effort.
      }
      const meta = readMeta();
      if (meta[url]) {
        delete meta[url];
        writeMeta(meta);
      }
    }
    if (collected.db) {
      try {
        await idbDeleteSongs(collected.db, [url]);
      } catch {
        // Best-effort.
      }
    }
  });
}

function touchCacheEntry(url: string, bytes: ArrayBuffer, contentType: string): void {
  void enqueueMutation(async () => {
    const meta = readMeta();
    meta[url] = { size: bytes.byteLength, lastUsed: Date.now() };
    if (writeMeta(meta)) return;
    // No localStorage metadata: refresh the stored headers instead
    // so LRU order survives (background rewrite of the same key).
    const cache = await openSongCache();
    if (!cache) return;
    try {
      await cache.put(url, songResponse(bytes, contentType, Date.now()));
    } catch {
      // Best-effort.
    }
  }).catch(() => undefined);
}

function touchIdbEntry(url: string, size: number): void {
  void enqueueMutation(async () => {
    const db = await openDb();
    if (!db) return;
    try {
      await idbPutMeta(db, { url, size, lastUsed: Date.now() });
    } catch {
      // Best-effort.
    }
  }).catch(() => undefined);
}

// ---------------------------------------------------------------------------
// Network download with progress + stall timeout
// ---------------------------------------------------------------------------

async function fetchFromNetwork(
  url: string,
  cacheMode: RequestCache,
  onProgress: ProgressFn | undefined,
  signal: AbortSignal | undefined,
): Promise<{ bytes: ArrayBuffer; contentType: string }> {
  const controller = new AbortController();
  let stalled = false;
  let stallTimer: ReturnType<typeof setTimeout> | undefined;
  const armStallTimer = () => {
    if (stallTimer !== undefined) clearTimeout(stallTimer);
    stallTimer = setTimeout(() => {
      stalled = true;
      controller.abort(new Error("song download stalled"));
    }, STALL_MS);
  };
  const clearStallTimer = () => {
    if (stallTimer !== undefined) clearTimeout(stallTimer);
    stallTimer = undefined;
  };
  const forwardAbort = () => controller.abort(signal?.reason);
  if (signal) {
    if (signal.aborted) controller.abort(signal.reason);
    else signal.addEventListener("abort", forwardAbort, { once: true });
  }
  let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  let streamDone = false;
  try {
    armStallTimer();
    const response = await fetch(url, { cache: cacheMode, signal: controller.signal });
    // Headers arrived: that is progress, reset the stall window.
    armStallTimer();
    if (!response.ok) {
      void response.body?.cancel().catch(() => undefined);
      throw new Error(`song fetch ${response.status}`);
    }
    const contentType = response.headers.get("content-type") ?? "audio/mpeg";
    const total = Number(response.headers.get("content-length"));
    const body = response.body;
    if (!body || !Number.isFinite(total) || total <= 0) {
      // No stream or no length to measure against: plain read, the
      // button shows 載入中…. No stall timer here — without chunks
      // there is no progress signal to reset it, and a slow but
      // healthy download must not hit a total-duration cap.
      clearStallTimer();
      report(onProgress, { phase: "loading", percent: null });
      const bytes = await response.arrayBuffer();
      if (bytes.byteLength === 0) throw new Error("song fetch empty");
      return { bytes, contentType };
    }
    reader = body.getReader();
    // A content-length measured on compressed bytes cannot drive a
    // truthful percent of the decoded stream; stream anyway (stall
    // protection) and show 載入中… instead of a fake percent.
    const encoding = response.headers.get("content-encoding");
    const percentKnown = !encoding || encoding === "identity";
    report(onProgress, { phase: "loading", percent: percentKnown ? 0 : null });
    const chunks: Uint8Array[] = [];
    let received = 0;
    let lastPercent = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      // Every chunk resets the stall window; total time is uncapped.
      armStallTimer();
      if (value && value.byteLength > 0) {
        chunks.push(value);
        received += value.byteLength;
        if (percentKnown) {
          const percent = Math.min(100, Math.floor((received / total) * 100));
          if (percent !== lastPercent) {
            lastPercent = percent;
            report(onProgress, { phase: "loading", percent });
          }
        }
      }
    }
    streamDone = true;
    clearStallTimer();
    if (received === 0) throw new Error("song fetch empty");
    // A short body is a truncated download, never a cacheable song.
    // (received > total happens when the length was the compressed
    // size; the decoded bytes are what matters.)
    if (received < total && percentKnown) {
      throw new Error("song fetch truncated");
    }
    if (percentKnown && lastPercent !== 100) {
      report(onProgress, { phase: "loading", percent: 100 });
    }
    const bytes = new ArrayBuffer(received);
    const joined = new Uint8Array(bytes);
    let offset = 0;
    for (const chunk of chunks) {
      joined.set(chunk, offset);
      offset += chunk.byteLength;
    }
    // Release the streamed chunks once joined so the song is not
    // held twice (chunks + joined buffer).
    chunks.length = 0;
    return { bytes, contentType };
  } catch (err) {
    if (stalled) throw new Error("song download stalled");
    throw err;
  } finally {
    clearStallTimer();
    signal?.removeEventListener("abort", forwardAbort);
    if (reader) {
      if (!streamDone) void reader.cancel().catch(() => undefined);
      try {
        reader.releaseLock();
      } catch {
        // Already released.
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Direct-streaming support (2026-12-17 瘦身）
// ---------------------------------------------------------------------------

/**
 * Cache-only probe for the direct-streaming path: returns the
 * persistent copy when one exists (Cache Storage, then IndexedDB),
 * or null when the song should stream from its URL instead. Never
 * touches the network. Also prunes stale bundle-hash keys and
 * enforces the caps in the background, protecting this song.
 */
export async function loadCachedSongBytes(
  url: string,
  currentUrls: readonly string[],
  signal?: AbortSignal,
): Promise<SongBytesResult | null> {
  const absUrl = absoluteUrl(url);
  const current = new Set(currentUrls.map(absoluteUrl));
  current.add(absUrl);
  const invalidate = () => deletePersistentSong(absUrl);
  void enqueueMutation(() =>
    enforceCaps(current, { protectUrl: absUrl, includeIdb: idbUsed() }),
  ).catch(() => undefined);

  const cache = await openSongCache();
  throwIfAborted(signal);
  if (cache) {
    try {
      const stored = await withTimeout(cache.match(absUrl), CACHE_READ_TIMEOUT_MS);
      if (stored) {
        const bytes = await withTimeout(stored.arrayBuffer(), CACHE_READ_TIMEOUT_MS);
        throwIfAborted(signal);
        const contentType = stored.headers.get("content-type") ?? "audio/mpeg";
        touchCacheEntry(absUrl, bytes, contentType);
        return { bytes, contentType, source: "cache", persist: null, invalidate };
      }
    } catch (err) {
      throwIfAborted(signal);
      if (err instanceof Error && err.message === "song load aborted") throw err;
      // Corrupt/unreadable entry or timeout: treat as a miss; the
      // streamed play still works and the background persist below
      // overwrites the bad copy afterwards.
    }
  }
  if (!cache || (await idbMayExist())) {
    const db = await openDb();
    throwIfAborted(signal);
    if (db) {
      try {
        const record = await idbGetSong(db, absUrl);
        throwIfAborted(signal);
        if (record) {
          markIdbUsed();
          touchIdbEntry(absUrl, record.bytes.byteLength);
          return {
            bytes: record.bytes,
            contentType: record.contentType,
            source: "indexeddb",
            persist: null,
            invalidate,
          };
        }
      } catch {
        throwIfAborted(signal);
        // Miss: stream instead.
      }
    }
  }
  return null;
}

/**
 * Background persist after a streamed run: fetch the complete song
 * (HTTP cache may already hold it from streaming) and store it in
 * the persistent cache so the next play is local. Best-effort —
 * any failure just means the next play streams again. The caller
 * defers this until the run ends so it never competes with
 * gameplay, same as the download path's persist.
 */
export async function persistSongFromNetwork(
  url: string,
  currentUrls: readonly string[],
): Promise<void> {
  const absUrl = absoluteUrl(url);
  const current = new Set(currentUrls.map(absoluteUrl));
  current.add(absUrl);
  try {
    const { bytes, contentType } = await fetchFromNetwork(
      absUrl,
      "force-cache",
      undefined,
      undefined,
    );
    await persistSongBytes(absUrl, current, bytes, contentType);
  } catch {
    // Best-effort only.
  }
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

export async function fetchSongBytes(
  url: string,
  options: {
    /** Every current song URL, for stale-hash pruning + caps. */
    currentUrls: readonly string[];
    onProgress?: ProgressFn;
    signal?: AbortSignal;
    /** Skip persistent stores and refetch with cache:"reload". */
    forceReload?: boolean;
  },
): Promise<SongBytesResult> {
  const absUrl = absoluteUrl(url);
  const currentUrls = new Set(options.currentUrls.map(absoluteUrl));
  currentUrls.add(absUrl);
  const invalidate = () => deletePersistentSong(absUrl);

  // Prune old bundle hashes / enforce caps in the background; the
  // song being loaded is protected from eviction.
  void enqueueMutation(() =>
    enforceCaps(currentUrls, { protectUrl: absUrl, includeIdb: idbUsed() }),
  ).catch(() => undefined);

  let persistentAvailable = false;
  if (!options.forceReload) {
    // 1) Cache Storage.
    const cache = await openSongCache();
    throwIfAborted(options.signal);
    if (cache) {
      persistentAvailable = true;
      try {
        const stored = await withTimeout(cache.match(absUrl), CACHE_READ_TIMEOUT_MS);
        if (stored) {
          const bytes = await withTimeout(stored.arrayBuffer(), CACHE_READ_TIMEOUT_MS);
          throwIfAborted(options.signal);
          const contentType = stored.headers.get("content-type") ?? "audio/mpeg";
          touchCacheEntry(absUrl, bytes, contentType);
          return { bytes, contentType, source: "cache", persist: null, invalidate };
        }
      } catch (err) {
        throwIfAborted(options.signal);
        if (err instanceof Error && err.message === "song load aborted") throw err;
        // Corrupt/unreadable entry or timeout: fall through.
      }
    }
    // 2) IndexedDB, when Cache Storage is unavailable or a previous
    // write landed there.
    if (!cache || (await idbMayExist())) {
      const db = await openDb();
      throwIfAborted(options.signal);
      if (db) {
        persistentAvailable = true;
        try {
          const record = await idbGetSong(db, absUrl);
          throwIfAborted(options.signal);
          if (record) {
            markIdbUsed();
            touchIdbEntry(absUrl, record.bytes.byteLength);
            return {
              bytes: record.bytes,
              contentType: record.contentType,
              source: "indexeddb",
              persist: null,
              invalidate,
            };
          }
        } catch {
          throwIfAborted(options.signal);
          // Fall through to the network.
        }
      }
    }
  } else {
    // Reload after a corrupt persistent copy: still persist the
    // fresh download afterwards.
    persistentAvailable = true;
  }

  // 3) Network. With no persistent store available, lean on the
  // HTTP cache; a corrupt-copy reload bypasses it exactly once.
  throwIfAborted(options.signal);
  const cacheMode: RequestCache = options.forceReload
    ? "reload"
    : persistentAvailable
      ? "default"
      : "force-cache";
  const { bytes, contentType } = await fetchFromNetwork(
    absUrl,
    cacheMode,
    options.onProgress,
    options.signal,
  );
  return {
    bytes,
    contentType,
    source: "network",
    persist: () => persistSongBytes(absUrl, currentUrls, bytes, contentType),
    invalidate,
  };
}
