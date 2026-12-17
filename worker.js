// Private visit statistics for 喜多郁代的一天 (2026-12-17).
//
// The page sends one silent beacon per browser session to
// POST /__stats/visit. We count, per Asia/Taipei day:
//   visits  — beacons received that day (≈ sessions)
//   uniques — distinct SHA-256(secret | date | IP | user-agent)
//             hashes seen that day (≈ visitors; the daily salt in
//             the hash means the same person hashes differently
//             every day, and marker rows are deleted after 2 days)
// plus running totals in D1 (atomic upserts; KV's eventual
// consistency made same-day unique detection unreliable).
// Cumulative uniques are the sum of daily uniques (an
// approximation: a returning visitor counts once per day they
// visit). No raw IP, user-agent, or any personal data is stored —
// only counters and short-lived hash markers.
//
// Reading the numbers requires the STATS_SECRET worker secret:
//   GET /__stats/read?date=YYYY-MM-DD   (Authorization: Bearer …)
// Everything else is served from the static assets binding.

function taipeiDate(now = new Date()) {
  // Asia/Taipei is UTC+8 year-round (no DST).
  return new Date(now.getTime() + 8 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

let tablesReady = null;
function ensureTables(db) {
  if (!tablesReady) {
    tablesReady = db.batch([
      db.prepare(
        "CREATE TABLE IF NOT EXISTS days (day TEXT PRIMARY KEY, visits INTEGER NOT NULL DEFAULT 0, uniques INTEGER NOT NULL DEFAULT 0)",
      ),
      db.prepare(
        "CREATE TABLE IF NOT EXISTS markers (day TEXT NOT NULL, hash TEXT NOT NULL, PRIMARY KEY (day, hash))",
      ),
    ]);
  }
  return tablesReady;
}

async function countVisit(request, env) {
  const db = env.STATS_DB;
  await ensureTables(db);
  const date = taipeiDate();
  const ip = request.headers.get("cf-connecting-ip") || "";
  const ua = request.headers.get("user-agent") || "";
  const hash = (
    await sha256Hex(`${env.STATS_SECRET || ""}|${date}|${ip}|${ua}`)
  ).slice(0, 32);
  const inserted = await db
    .prepare("INSERT OR IGNORE INTO markers (day, hash) VALUES (?1, ?2)")
    .bind(date, hash)
    .run();
  const isUnique = inserted.meta.changes > 0 ? 1 : 0;
  await db.batch([
    db
      .prepare(
        "INSERT INTO days (day, visits, uniques) VALUES (?1, 1, ?2) " +
          "ON CONFLICT(day) DO UPDATE SET visits = visits + 1, uniques = uniques + ?2",
      )
      .bind(date, isUnique),
    db
      .prepare(
        "INSERT INTO days (day, visits, uniques) VALUES ('__total__', 1, ?1) " +
          "ON CONFLICT(day) DO UPDATE SET visits = visits + 1, uniques = uniques + ?1",
      )
      .bind(isUnique),
    db
      .prepare("DELETE FROM markers WHERE day < date(?1, '-2 days')")
      .bind(date),
  ]);
  return new Response(null, { status: 204 });
}

async function readStats(request, env) {
  const url = new URL(request.url);
  const auth = request.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!env.STATS_SECRET || token !== env.STATS_SECRET) {
    return new Response("unauthorized", { status: 401 });
  }
  const date = url.searchParams.get("date") || taipeiDate();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return new Response("bad date", { status: 400 });
  }
  await ensureTables(env.STATS_DB);
  const rows = await env.STATS_DB.prepare(
    "SELECT day, visits, uniques FROM days WHERE day IN (?1, '__total__')",
  )
    .bind(date)
    .all();
  const byDay = Object.fromEntries(rows.results.map((r) => [r.day, r]));
  return Response.json({
    date,
    visits: byDay[date]?.visits ?? 0,
    uniques: byDay[date]?.uniques ?? 0,
    totalVisits: byDay["__total__"]?.visits ?? 0,
    totalUniquesApprox: byDay["__total__"]?.uniques ?? 0,
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/__stats/visit" && request.method === "POST") {
      try {
        return await countVisit(request, env);
      } catch {
        return new Response(null, { status: 204 });
      }
    }
    if (url.pathname === "/__stats/read" && request.method === "GET") {
      return readStats(request, env);
    }
    return env.STATIC_ASSETS.fetch(request);
  },
};
