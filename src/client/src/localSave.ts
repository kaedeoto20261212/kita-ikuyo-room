// Public-version local save layer.
//
// The original room keeps its state in a server database; the public
// web version runs the exact same game logic in the browser and keeps
// each player's save in their own localStorage, starting from zero.
// The save is encrypted (AES-GCM with a PBKDF2-derived key) so casual
// hand-editing of localStorage fails authentication: a tampered or
// corrupted primary save falls back to the previous good copy, and
// only if both are unreadable does a fresh save start. This raises
// the bar against hand edits; it is not absolute protection against
// someone reading the page source, and the UI says so plainly.
//
// Export/import uses the same encrypted envelope, so a save code or
// file can move between devices/browsers without exposing raw numbers.

export interface WeatherPlace {
  label: string;
  lat: number;
  lon: number;
  geo: boolean; // true when chosen via the player's own location
}

export interface SaveMeta {
  playerName: string | null;
  weatherPlace: WeatherPlace;
  createdAt: string;
  // Set once the 2026-12-18 rank-curve grandfathering below has run
  // for this save, so it never re-snapshots under the new curve.
  rankCurve20261218?: boolean;
}

export const TAICHUNG: WeatherPlace = {
  label: "臺中市",
  lat: 24.137,
  lon: 120.686,
  geo: false,
};

type Row = Record<string, unknown>;

interface Store {
  petState: Row | null;
  logs: Row[];
  nextLogId: number;
  meta: SaveMeta;
}

const PRIMARY_KEY = "kita-room-public-save-v1";
const BACKUP_KEY = "kita-room-public-save-v1-backup";
const DATE_FIELDS = new Set([
  "weatherAt", "lastEventAt", "feedAt", "guitarAt", "restAt", "chatAt",
  "walkAt", "visitAt", "battleAt", "battleChargeAt", "updatedAt",
  "createdAt",
]);

function freshStore(): Store {
  return {
    petState: null,
    logs: [],
    nextLogId: 1,
    meta: {
      playerName: null,
      weatherPlace: { ...TAICHUNG },
      createdAt: new Date().toISOString(),
    },
  };
}

let store: Store = freshStore();
let ready = false;
// Set when the stored save could not be read and we recovered (from
// the backup copy or a fresh start); the UI surfaces this once.
export let saveRecoveryNotice: string | null = null;

// ---- crypto helpers -------------------------------------------------------

// The passphrase is assembled from parts so it does not sit in the
// bundle as one searchable string. Obfuscation only — see header.
function passphrase(): string {
  const parts = ["kita", "ikuyo", "room", "public", "save", "v1", "guitar", "star"];
  return parts.map((p, i) => `${p}#${(i * 7 + 3) % 13}`).join("-");
}

const enc = new TextEncoder();
const dec = new TextDecoder();

function toB64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(s);
}

function fromB64(b64: string): Uint8Array {
  const s = atob(b64);
  const bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
  return bytes;
}

async function deriveKey(salt: Uint8Array): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey(
    "raw",
    enc.encode(passphrase()),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: 120_000, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

interface Envelope {
  v: 1;
  alg: "AES-GCM";
  salt: string;
  iv: string;
  data: string;
}

async function encryptStore(s: Store): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(salt);
  const plain = enc.encode(
    JSON.stringify({ v: 1, savedAt: new Date().toISOString(), store: s }),
  );
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv as BufferSource },
    key,
    plain as BufferSource,
  );
  const envelope: Envelope = {
    v: 1,
    alg: "AES-GCM",
    salt: toB64(salt),
    iv: toB64(iv),
    data: toB64(new Uint8Array(cipher)),
  };
  return JSON.stringify(envelope);
}

function reviveDates(row: Row | null): Row | null {
  if (!row) return row;
  for (const key of Object.keys(row)) {
    if (DATE_FIELDS.has(key) && typeof row[key] === "string") {
      row[key] = new Date(row[key] as string);
    }
  }
  return row;
}

async function decryptToStore(text: string): Promise<Store> {
  const envelope = JSON.parse(text) as Envelope;
  if (envelope.v !== 1 || envelope.alg !== "AES-GCM") {
    throw new Error("unsupported save format");
  }
  const key = await deriveKey(fromB64(envelope.salt));
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromB64(envelope.iv) as BufferSource },
    key,
    fromB64(envelope.data) as BufferSource,
  );
  const parsed = JSON.parse(dec.decode(plain)) as { v: number; store: Store };
  if (parsed.v !== 1 || !parsed.store || typeof parsed.store !== "object") {
    throw new Error("unsupported save payload");
  }
  const s = parsed.store;
  s.petState = reviveDates(s.petState ?? null);
  s.logs = Array.isArray(s.logs) ? s.logs.map((r) => reviveDates(r) as Row) : [];
  s.nextLogId = typeof s.nextLogId === "number" ? s.nextLogId : s.logs.length + 1;
  const meta = (s.meta ?? {}) as Partial<SaveMeta>;
  s.meta = {
    playerName: typeof meta.playerName === "string" ? meta.playerName : null,
    weatherPlace:
      meta.weatherPlace &&
      typeof meta.weatherPlace.lat === "number" &&
      typeof meta.weatherPlace.lon === "number"
        ? meta.weatherPlace
        : { ...TAICHUNG },
    createdAt: meta.createdAt ?? new Date().toISOString(),
    rankCurve20261218: meta.rankCurve20261218 === true,
  };
  // 2026-12-18 rank curve redo: snapshot the rank held under the OLD
  // thresholds into rankFloor (max with any earlier floor) the first
  // time an existing save loads, so the new curve never demotes an
  // existing player — mirrors the main room's migration 0033.
  if (!s.meta.rankCurve20261218) {
    s.meta.rankCurve20261218 = true;
    if (s.petState) {
      const exp = typeof s.petState.battleExp === "number" ? s.petState.battleExp : 0;
      const rep = typeof s.petState.reputation === "number" ? s.petState.reputation : 0;
      const OLD_RANKS: Array<[number, number]> = [
        [0, 0], [67, 30], [224, 95], [565, 232], [1247, 500],
        [2799, 1089], [6074, 2292], [13293, 4864], [29336, 10394],
        [64772, 22218], [144838, 48087], [325858, 104714],
        [739429, 229969], [1693879, 509828], [3910516, 1139070],
        [9357427, 2635557], [23075380, 6283013], [57879780, 15239879],
        [151990201, 38674094], [409576598, 100744062],
        [1129729355, 268681244], [3388850672, 778225670],
        [11161781490, 2473681252], [321418504500, 67651905700],
      ];
      let idx = 0;
      OLD_RANKS.forEach(([e, r], i) => { if (exp >= e && rep >= r) idx = i; });
      const floor = typeof s.petState.rankFloor === "number" ? s.petState.rankFloor : 0;
      s.petState.rankFloor = Math.max(floor, idx);
    }
  }
  // 2026-12-24 festival-event once-per-festival: backfill
  // festivalEventDone from the newest completed festival event in
  // the interaction log (mirrors the main room's migration 0039),
  // so players who already saw this festival's event before the
  // update have the banner gone immediately. Old saves without
  // the field read as not-done; the log is capped (~41 rows), so
  // a festival completed long ago may not backfill — same limit
  // as the main room.
  if (s.petState && typeof s.petState.festivalEventDone !== "string") {
    const FESTIVAL_TITLES: Record<string, string> = {
      "事件：節日限定：新年快樂！": "newyear",
      "事件：節日限定：情人節巧克力": "valentine",
      "事件：節日限定：喜多郁代生日！": "kita_birthday",
      "事件：節日限定：夏日祭典": "summer_festival",
      "事件：節日限定：萬聖節派對": "halloween",
      "事件：節日限定：聖誕快樂！": "christmas",
    };
    for (let i = s.logs.length - 1; i >= 0; i--) {
      const line = s.logs[i].line;
      const festId = typeof line === "string" ? FESTIVAL_TITLES[line] : undefined;
      if (!festId) continue;
      const at = s.logs[i].createdAt;
      const when = at instanceof Date ? at : new Date(at as string);
      if (!Number.isNaN(when.getTime())) {
        const year = new Intl.DateTimeFormat("en-CA", {
          timeZone: "Asia/Taipei", year: "numeric",
        }).format(when);
        s.petState.festivalEventDone = `${festId}:${year}`;
      }
      break;
    }
  }
  // 2027-01-02 name badge replaces the weather badge: old saves
  // have no petState.userName — backfill from the chosen nickname
  // （主人 if never named) so the badge shows their name at once.
  if (s.petState && typeof s.petState.userName !== "string") {
    s.petState.userName = s.meta.playerName?.trim() || "主人";
  }
  return s;
}

// ---- persistence ----------------------------------------------------------

let writeQueue: Promise<void> = Promise.resolve();
let lastWritten: string | null = null;

export function persist(): Promise<void> {
  // Snapshot now; encrypt+write serially so rapid game actions cannot
  // interleave writes out of order.
  const snapshot: Store = JSON.parse(JSON.stringify(store)) as Store;
  writeQueue = writeQueue.then(async () => {
    try {
      const text = await encryptStore(snapshot);
      if (lastWritten && lastWritten !== text) {
        try {
          localStorage.setItem(BACKUP_KEY, lastWritten);
        } catch {
          // Backup is best-effort (quota); primary write still proceeds.
        }
      }
      localStorage.setItem(PRIMARY_KEY, text);
      lastWritten = text;
    } catch {
      // Storage full/blocked: the game keeps running in memory for
      // this session; export still works from the in-memory store.
    }
  });
  return writeQueue;
}

export async function initSave(): Promise<void> {
  if (ready) return;
  ready = true;
  let primary: string | null = null;
  let backup: string | null = null;
  try {
    primary = localStorage.getItem(PRIMARY_KEY);
    backup = localStorage.getItem(BACKUP_KEY);
  } catch {
    primary = null;
  }
  if (primary) {
    try {
      store = await decryptToStore(primary);
      lastWritten = primary;
      return;
    } catch {
      // Tampered or corrupted: fall through to the backup copy.
    }
    if (backup) {
      try {
        store = await decryptToStore(backup);
        lastWritten = backup;
        saveRecoveryNotice =
          "偵測到存檔被修改或損壞，已還原成上一個正常存檔。手改數值是行不通的喔！";
        void persist();
        return;
      } catch {
        // Both unreadable: fresh start below.
      }
    }
    store = freshStore();
    saveRecoveryNotice =
      "舊存檔無法讀取（可能被修改或損壞），已從頭開始新存檔。";
    void persist();
    return;
  }
  store = freshStore();
}

export function getMeta(): SaveMeta {
  return store.meta;
}

export function getPlayerName(): string {
  return store.meta.playerName?.trim() || "主人";
}

export function hasPlayerName(): boolean {
  return Boolean(store.meta.playerName?.trim());
}

export async function setPlayerName(name: string): Promise<void> {
  store.meta.playerName = name.trim().slice(0, 16) || "主人";
  await persist();
}

export async function setWeatherPlace(place: WeatherPlace): Promise<void> {
  store.meta.weatherPlace = place;
  // Force the next refresh to refetch for the new place.
  if (store.petState) store.petState.weatherAt = null;
  await persist();
}

// ---- export / import / reset ----------------------------------------------

const EXPORT_PREFIX = "KITA-ROOM-SAVE-v1.";

export async function exportSaveCode(): Promise<string> {
  await writeQueue;
  const text = await encryptStore(store);
  // Base64 of the envelope JSON, safe to copy/paste as one block.
  return EXPORT_PREFIX + toB64(enc.encode(text));
}

export async function importSaveCode(code: string): Promise<void> {
  const trimmed = code.trim().replace(/\s+/g, "");
  let envelopeText = trimmed;
  if (trimmed.startsWith(EXPORT_PREFIX)) {
    envelopeText = dec.decode(fromB64(trimmed.slice(EXPORT_PREFIX.length)));
  }
  const imported = await decryptToStore(envelopeText);
  store = imported;
  lastWritten = null;
  await persist();
}

export async function resetSave(): Promise<void> {
  store = freshStore();
  lastWritten = null;
  try {
    localStorage.removeItem(PRIMARY_KEY);
    localStorage.removeItem(BACKUP_KEY);
  } catch {
    // ignore
  }
  await persist();
}

// ---- tiny drizzle-shaped db shim -------------------------------------------
// Implements exactly the query shapes server/src/actions.ts uses:
// select().from(t).limit/offset/where/orderBy, insert().values()
// [.returning()], update().set().where(), delete().where().

export interface Column {
  __key: string;
  __table: string;
}

export interface Table {
  __name: string;
  __defaults: Row;
  [key: string]: unknown;
}

export function makeTable(name: string, defaults: Row, fields: string[]): Table {
  const table: Table = { __name: name, __defaults: defaults };
  for (const field of fields) {
    table[field] = { __key: field, __table: name } satisfies Column;
  }
  return table;
}

type Condition = { op: "eq" | "lt"; col: Column; value: unknown };
export const eq = (col: Column, value: unknown): Condition => ({ op: "eq", col, value });
export const lt = (col: Column, value: unknown): Condition => ({ op: "lt", col, value });
export const desc = (col: Column): { col: Column; dir: "desc" } => ({ col, dir: "desc" });

function rowsOf(table: Table): Row[] {
  if (table.__name === "pet_state") return store.petState ? [store.petState] : [];
  return store.logs;
}

function matches(row: Row, cond: Condition | null): boolean {
  if (!cond) return true;
  const v = row[cond.col.__key];
  if (cond.op === "eq") return v === cond.value;
  return typeof v === "number" && typeof cond.value === "number" && v < cond.value;
}

class SelectQuery implements PromiseLike<Row[]> {
  private table: Table | null = null;
  private cond: Condition | null = null;
  private order: { col: Column; dir: "desc" } | null = null;
  private limitN: number | null = null;
  private offsetN = 0;
  constructor(private cols?: Record<string, Column>) {}
  from(table: Table): this {
    this.table = table;
    return this;
  }
  where(cond: Condition): this {
    this.cond = cond;
    return this;
  }
  orderBy(order: { col: Column; dir: "desc" }): this {
    this.order = order;
    return this;
  }
  limit(n: number): this {
    this.limitN = n;
    return this;
  }
  offset(n: number): this {
    this.offsetN = n;
    return this;
  }
  private run(): Row[] {
    if (!this.table) return [];
    let rows = rowsOf(this.table).filter((r) => matches(r, this.cond));
    if (this.order) {
      const key = this.order.col.__key;
      rows = [...rows].sort((a, b) => {
        const av = a[key] as number;
        const bv = b[key] as number;
        return this.order?.dir === "desc" ? bv - av : av - bv;
      });
    }
    if (this.offsetN) rows = rows.slice(this.offsetN);
    if (this.limitN != null) rows = rows.slice(0, this.limitN);
    if (this.cols) {
      const cols = this.cols;
      return rows.map((r) => {
        const out: Row = {};
        for (const [alias, col] of Object.entries(cols)) out[alias] = r[col.__key];
        return out;
      });
    }
    // Return copies so callers' spreads never mutate the store row
    // behind the persistence layer's back.
    return rows.map((r) => ({ ...r }));
  }
  then<TResult1 = Row[], TResult2 = never>(
    onfulfilled?: ((value: Row[]) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return Promise.resolve(this.run()).then(onfulfilled, onrejected);
  }
}

class InsertQuery implements PromiseLike<Row[]> {
  private valuesObj: Row = {};
  constructor(private table: Table) {}
  values(v: Row): this {
    this.valuesObj = v;
    return this;
  }
  private run(): Row[] {
    const row: Row = { ...this.table.__defaults, ...this.valuesObj };
    if (this.table.__name === "pet_state") {
      store.petState = row;
    } else {
      if (row.id == null) row.id = store.nextLogId++;
      if (!row.createdAt) row.createdAt = new Date();
      store.logs.push(row);
    }
    void persist();
    return [{ ...row }];
  }
  returning(): Promise<Row[]> {
    return Promise.resolve(this.run());
  }
  then<TResult1 = Row[], TResult2 = never>(
    onfulfilled?: ((value: Row[]) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return Promise.resolve(this.run()).then(onfulfilled, onrejected);
  }
}

class UpdateQuery implements PromiseLike<void> {
  private setObj: Row = {};
  private cond: Condition | null = null;
  constructor(private table: Table) {}
  set(v: Row): this {
    this.setObj = v;
    return this;
  }
  where(cond: Condition): this {
    this.cond = cond;
    return this;
  }
  private run(): void {
    if (this.table.__name === "pet_state") {
      if (store.petState && matches(store.petState, this.cond)) {
        store.petState = { ...store.petState, ...this.setObj };
      }
    } else {
      store.logs = store.logs.map((r) =>
        matches(r, this.cond) ? { ...r, ...this.setObj } : r,
      );
    }
    void persist();
  }
  then<TResult1 = void, TResult2 = never>(
    onfulfilled?: ((value: void) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return Promise.resolve(this.run()).then(onfulfilled, onrejected);
  }
}

class DeleteQuery implements PromiseLike<void> {
  private cond: Condition | null = null;
  constructor(private table: Table) {}
  where(cond: Condition): this {
    this.cond = cond;
    return this;
  }
  private run(): void {
    if (this.table.__name === "pet_state") {
      if (store.petState && matches(store.petState, this.cond)) store.petState = null;
    } else {
      store.logs = store.logs.filter((r) => !matches(r, this.cond));
    }
    void persist();
  }
  then<TResult1 = void, TResult2 = never>(
    onfulfilled?: ((value: void) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return Promise.resolve(this.run()).then(onfulfilled, onrejected);
  }
}

export const localDb = {
  select: (cols?: Record<string, Column>) => new SelectQuery(cols),
  insert: (table: Table) => new InsertQuery(table),
  update: (table: Table) => new UpdateQuery(table),
  delete: (table: Table) => new DeleteQuery(table),
};

// ---- weather (Open-Meteo, no key, CORS-friendly) ----------------------------

const WEATHER_CODE_ZH: Record<number, string> = {
  0: "晴天", 1: "晴時多雲", 2: "晴時多雲", 3: "陰天",
  45: "起霧", 48: "起霧",
  51: "毛毛雨", 53: "毛毛雨", 55: "毛毛雨",
  56: "小雨", 57: "小雨",
  61: "小雨", 63: "下雨", 65: "下雨",
  66: "下雨", 67: "下雨",
  71: "下雪", 73: "下雪", 75: "下雪", 77: "下雪",
  80: "陣雨", 81: "陣雨", 82: "陣雨",
  85: "下雪", 86: "下雪",
  95: "雷雨", 96: "雷雨", 99: "雷雨",
};

export async function fetchLocalWeather(): Promise<{
  temperature: number;
  description: string;
}> {
  const place = store.meta.weatherPlace;
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${place.lat}` +
    `&longitude=${place.lon}&current=temperature_2m,weather_code&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`weather ${res.status}`);
  const data = (await res.json()) as {
    current?: { temperature_2m?: number; weather_code?: number };
  };
  const temperature = data.current?.temperature_2m;
  if (typeof temperature !== "number") throw new Error("weather missing");
  const code = data.current?.weather_code ?? 3;
  return { temperature, description: WEATHER_CODE_ZH[code] ?? "多雲" };
}

