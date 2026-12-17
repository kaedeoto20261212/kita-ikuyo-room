// Private visit statistics for 喜多郁代的一天 (2026-12-17).
//
// The page sends one silent beacon per browser session to
// POST /__stats/visit. We count, per Asia/Taipei day:
//   visits  — beacons received that day (≈ sessions)
//   uniques — distinct SHA-256(secret | date | IP | user-agent)
//             hashes seen that day (≈ visitors; the daily salt in
//             the hash means the same person hashes differently
//             every day, and the marker keys expire after 48h)
// plus running totals. Cumulative uniques are the sum of daily
// uniques (an approximation: a returning visitor counts once per
// day they visit). No raw IP, user-agent, or any personal data is
// stored — only counters and expiring hash markers in KV.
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

async function bump(kv, key) {
  const current = Number((await kv.get(key)) || 0);
  await kv.put(key, String(current + 1));
  return current + 1;
}

async function countVisit(request, env) {
  const date = taipeiDate();
  const ip = request.headers.get("cf-connecting-ip") || "";
  const ua = request.headers.get("user-agent") || "";
  const hash = await sha256Hex(
    `${env.STATS_SECRET || ""}|${date}|${ip}|${ua}`,
  );
  const marker = `d:${date}:u:${hash.slice(0, 32)}`;
  const seen = await env.STATS.get(marker);
  await bump(env.STATS, `d:${date}:visits`);
  await bump(env.STATS, "total:visits");
  if (!seen) {
    await env.STATS.put(marker, "1", { expirationTtl: 48 * 60 * 60 });
    await bump(env.STATS, `d:${date}:uniques`);
    await bump(env.STATS, "total:uniquesApprox");
  }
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
  const get = async (key) => Number((await env.STATS.get(key)) || 0);
  const body = {
    date,
    visits: await get(`d:${date}:visits`),
    uniques: await get(`d:${date}:uniques`),
    totalVisits: await get("total:visits"),
    totalUniquesApprox: await get("total:uniquesApprox"),
  };
  return Response.json(body);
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
