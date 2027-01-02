// Message board (留言板， 2026-12-17): players post feedback or
// game questions under their chosen nickname; only the author can
// reply or delete, using the BOARD_SECRET worker secret (the
// player page contains no admin entry or secret; the author's own
// room calls these endpoints cross-origin in a later batch, hence
// CORS on /__board/* — admin endpoints still require the secret).
//
//   GET    /__board/messages?limit=20&before=<id>  list, newest first
//   POST   /__board/messages                       {name, body}
//     With the BOARD_SECRET bearer the post is the author's own:
//     name is forced to 喜多郁代 and is_author=1, so players cannot
//     impersonate her by choosing that nickname (2027-01-02: the
//     author display name changed from 作者 to 喜多郁代； older
//     author posts stored as 作者 are also returned as 喜多郁代）.
//   POST   /__board/messages/<id>/reply            {body}  (secret)
//   DELETE /__board/messages/<id>                          (secret)
//
// Plain text only, body ≤ 300 chars, links are rejected outright
// (anti-spam). Rate limit per daily-salted IP+UA hash (same scheme
// as the visit stats; no raw IP/UA or personal data stored):
// 3 posts/minute and 20 posts/hour. Author replies hang under
// their message and are labelled 作者回覆 by the client.
//
// Private visit statistics for 喜多郁代的一天 (2026-12-17).
//
// The page sends one silent beacon per browser session to
// POST /__stats/visit. We count, per Asia/Taipei day:
//   visits  — beacons received that day (≈ sessions)
//   played  — distinct visitors who actually played that day
//             (2026-12-19: session stayed 60s or made 5 pointer/key
//             interactions; one POST /__stats/played per session,
//             same daily-salted hash, counted once per day)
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
    tablesReady = (async () => {
      await db.batch([
      db.prepare(
        "CREATE TABLE IF NOT EXISTS days (day TEXT PRIMARY KEY, visits INTEGER NOT NULL DEFAULT 0, uniques INTEGER NOT NULL DEFAULT 0)",
      ),
      db.prepare(
        "CREATE TABLE IF NOT EXISTS markers (day TEXT NOT NULL, hash TEXT NOT NULL, PRIMARY KEY (day, hash))",
      ),
      db.prepare(
        "CREATE TABLE IF NOT EXISTS played_markers (day TEXT NOT NULL, hash TEXT NOT NULL, PRIMARY KEY (day, hash))",
      ),
      db.prepare(
        "CREATE TABLE IF NOT EXISTS board_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, body TEXT NOT NULL, created_at INTEGER NOT NULL, hash TEXT NOT NULL, is_author INTEGER NOT NULL DEFAULT 0)",
      ),
      db.prepare(
        "CREATE INDEX IF NOT EXISTS board_messages_hash_time ON board_messages (hash, created_at)",
      ),
      db.prepare(
        "CREATE TABLE IF NOT EXISTS board_replies (id INTEGER PRIMARY KEY AUTOINCREMENT, message_id INTEGER NOT NULL, body TEXT NOT NULL, created_at INTEGER NOT NULL)",
      ),
        db.prepare(
          "CREATE INDEX IF NOT EXISTS board_replies_message ON board_replies (message_id, id)",
        ),
      ]);
      // board_messages shipped before is_author existed
      // (2026-12-17, same evening): add the column to the live
      // table; on a fresh table it already exists and this throws.
      try {
        await db
          .prepare(
            "ALTER TABLE board_messages ADD COLUMN is_author INTEGER NOT NULL DEFAULT 0",
          )
          .run();
      } catch {
        // Column already present.
      }
      // days.played added 2026-12-19 for the "actually played"
      // counter; same add-if-missing pattern as is_author above.
      try {
        await db
          .prepare(
            "ALTER TABLE days ADD COLUMN played INTEGER NOT NULL DEFAULT 0",
          )
          .run();
      } catch {
        // Column already present.
      }
    })();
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

async function countPlayed(request, env) {
  const db = env.STATS_DB;
  await ensureTables(db);
  const date = taipeiDate();
  const ip = request.headers.get("cf-connecting-ip") || "";
  const ua = request.headers.get("user-agent") || "";
  const hash = (
    await sha256Hex(`${env.STATS_SECRET || ""}|${date}|${ip}|${ua}`)
  ).slice(0, 32);
  const inserted = await db
    .prepare("INSERT OR IGNORE INTO played_markers (day, hash) VALUES (?1, ?2)")
    .bind(date, hash)
    .run();
  const isNew = inserted.meta.changes > 0 ? 1 : 0;
  await db.batch([
    db
      .prepare(
        "INSERT INTO days (day, visits, uniques, played) VALUES (?1, 0, 0, ?2) " +
          "ON CONFLICT(day) DO UPDATE SET played = played + ?2",
      )
      .bind(date, isNew),
    db
      .prepare(
        "INSERT INTO days (day, visits, uniques, played) VALUES ('__total__', 0, 0, ?1) " +
          "ON CONFLICT(day) DO UPDATE SET played = played + ?1",
      )
      .bind(isNew),
    db
      .prepare("DELETE FROM played_markers WHERE day < date(?1, '-2 days')")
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
    "SELECT day, visits, uniques, played FROM days WHERE day IN (?1, '__total__')",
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
    played: byDay[date]?.played ?? 0,
    totalPlayedApprox: byDay["__total__"]?.played ?? 0,
  });
}

// ---- 留言板 -------------------------------------------------------

const BOARD_CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
  "access-control-allow-headers": "content-type, authorization",
  "access-control-max-age": "86400",
};

function boardJson(data, status = 200, extraHeaders = {}) {
  return Response.json(data, {
    status,
    headers: { ...BOARD_CORS, ...extraHeaders },
  });
}

function boardError(message, status) {
  return boardJson({ error: message }, status);
}

const LINK_RE = /(https?:\/\/|www\.)/i;

function cleanBoardText(value, maxLen) {
  if (typeof value !== "string") return null;
  const text = value.replace(/\r\n?/g, "\n").trim();
  if (!text || [...text].length > maxLen) return null;
  return text;
}

function cleanBoardName(value) {
  if (typeof value !== "string") return "主人";
  const name = value.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 16);
  if (!name) return "主人";
  // Reserved: a player nickname that reads as 喜多郁代 / 作者 /
  // 作者回覆 (ignoring spaces and zero-width characters) would
  // impersonate the author, whose posts carry is_author and display
  // as 喜多郁代. Tag it as a player instead of rejecting, so that
  // nickname can still post.
  const normalized = name.replace(/[\s\u3000\u200b-\u200d\ufeff]/g, "");
  if (
    normalized === "喜多郁代" ||
    normalized === "作者" ||
    normalized === "作者回覆"
  ) {
    return `${name}（玩家）`;
  }
  return name;
}

function boardAuthorized(request, env) {
  const auth = request.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  return Boolean(env.BOARD_SECRET) && token === env.BOARD_SECRET;
}

async function boardHash(request, env) {
  const date = taipeiDate();
  const ip = request.headers.get("cf-connecting-ip") || "";
  const ua = request.headers.get("user-agent") || "";
  return (
    await sha256Hex(`${env.BOARD_SECRET || ""}|board|${date}|${ip}|${ua}`)
  ).slice(0, 32);
}

async function listBoardMessages(request, env) {
  const url = new URL(request.url);
  const limitRaw = Number.parseInt(url.searchParams.get("limit") || "20", 10);
  const limit = Number.isFinite(limitRaw)
    ? Math.min(50, Math.max(1, limitRaw))
    : 20;
  const beforeRaw = Number.parseInt(url.searchParams.get("before") || "", 10);
  const before = Number.isFinite(beforeRaw) && beforeRaw > 0 ? beforeRaw : null;
  await ensureTables(env.STATS_DB);
  const rows = (
    before
      ? await env.STATS_DB.prepare(
          "SELECT id, name, body, created_at, is_author FROM board_messages WHERE id < ?1 ORDER BY id DESC LIMIT ?2",
        )
          .bind(before, limit + 1)
          .all()
      : await env.STATS_DB.prepare(
          "SELECT id, name, body, created_at, is_author FROM board_messages ORDER BY id DESC LIMIT ?1",
        )
          .bind(limit + 1)
          .all()
  ).results;
  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  let repliesByMessage = {};
  if (page.length > 0) {
    const ids = page.map((r) => r.id);
    const placeholders = ids.map((_, i) => `?${i + 1}`).join(", ");
    const replyRows = (
      await env.STATS_DB.prepare(
        `SELECT id, message_id, body, created_at FROM board_replies WHERE message_id IN (${placeholders}) ORDER BY id ASC`,
      )
        .bind(...ids)
        .all()
    ).results;
    for (const r of replyRows) {
      (repliesByMessage[r.message_id] ??= []).push({
        id: r.id,
        body: r.body,
        createdAt: r.created_at,
      });
    }
  }
  // Short cache (2026-12-18 anti-spam): the list is identical for
  // every reader, so a 5s browser/CDN cache absorbs refresh spam
  // without hiding new posts for long. Posting limits unchanged.
  return boardJson(
    {
      messages: page.map((r) => ({
        id: r.id,
        // Author posts always display as 喜多郁代 (2027-01-02),
        // including older ones stored under the name 作者.
        name: r.is_author === 1 ? "喜多郁代" : r.name,
        body: r.body,
        createdAt: r.created_at,
        isAuthor: r.is_author === 1,
        replies: repliesByMessage[r.id] ?? [],
      })),
      hasMore,
    },
    200,
    { "cache-control": "public, max-age=5" },
  );
}

async function postBoardMessage(request, env) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return boardError("留言格式不正確", 400);
  }
  const body = cleanBoardText(payload?.body, 300);
  if (!body) return boardError("留言不能空白，最多 300 字喔", 400);
  if (LINK_RE.test(body)) {
    return boardError("留言不能放連結喔，拿掉連結再送一次", 400);
  }
  // Author post: a bearer token that matches BOARD_SECRET marks
  // the message as the author's (name forced to 喜多郁代）; a wrong
  // token is rejected rather than silently posting as a player.
  const hasAuth = Boolean(request.headers.get("authorization"));
  const isAuthor = hasAuth && boardAuthorized(request, env);
  if (hasAuth && !isAuthor) return boardError("unauthorized", 401);
  const name = isAuthor ? "喜多郁代" : cleanBoardName(payload?.name);
  await ensureTables(env.STATS_DB);
  const hash = await boardHash(request, env);
  const now = Date.now();
  const counts = await env.STATS_DB.prepare(
    "SELECT SUM(created_at > ?2) AS last_minute, COUNT(*) AS last_hour " +
      "FROM board_messages WHERE hash = ?1 AND created_at > ?3",
  )
    .bind(hash, now - 60_000, now - 3_600_000)
    .first();
  if (!isAuthor && (counts?.last_minute ?? 0) >= 3) {
    return boardError("留言太快啦，休息一下再留喔", 429);
  }
  if (!isAuthor && (counts?.last_hour ?? 0) >= 20) {
    return boardError("這一小時留言夠多啦，晚點再來喔", 429);
  }
  const inserted = await env.STATS_DB.prepare(
    "INSERT INTO board_messages (name, body, created_at, hash, is_author) VALUES (?1, ?2, ?3, ?4, ?5)",
  )
    .bind(name, body, now, hash, isAuthor ? 1 : 0)
    .run();
  return boardJson(
    {
      message: {
        id: inserted.meta.last_row_id,
        name,
        body,
        createdAt: now,
        isAuthor,
        replies: [],
      },
    },
    201,
  );
}

async function replyBoardMessage(request, env, messageId) {
  if (!boardAuthorized(request, env)) {
    return boardError("unauthorized", 401);
  }
  let payload;
  try {
    payload = await request.json();
  } catch {
    return boardError("回覆格式不正確", 400);
  }
  const body = cleanBoardText(payload?.body, 1000);
  if (!body) return boardError("回覆不能空白，最多 1000 字", 400);
  await ensureTables(env.STATS_DB);
  const exists = await env.STATS_DB.prepare(
    "SELECT id FROM board_messages WHERE id = ?1",
  )
    .bind(messageId)
    .first();
  if (!exists) return boardError("找不到這則留言", 404);
  const now = Date.now();
  const inserted = await env.STATS_DB.prepare(
    "INSERT INTO board_replies (message_id, body, created_at) VALUES (?1, ?2, ?3)",
  )
    .bind(messageId, body, now)
    .run();
  return boardJson(
    { reply: { id: inserted.meta.last_row_id, body, createdAt: now } },
    201,
  );
}

async function deleteBoardMessage(request, env, messageId) {
  if (!boardAuthorized(request, env)) {
    return boardError("unauthorized", 401);
  }
  await ensureTables(env.STATS_DB);
  const deleted = await env.STATS_DB.batch([
    env.STATS_DB.prepare("DELETE FROM board_replies WHERE message_id = ?1").bind(
      messageId,
    ),
    env.STATS_DB.prepare("DELETE FROM board_messages WHERE id = ?1").bind(
      messageId,
    ),
  ]);
  if ((deleted[1].meta.changes ?? 0) === 0) {
    return boardError("找不到這則留言", 404);
  }
  return boardJson({ ok: true });
}

async function handleBoard(request, env, pathname) {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: BOARD_CORS });
  }
  try {
    if (pathname === "/__board/messages") {
      if (request.method === "GET") return listBoardMessages(request, env);
      if (request.method === "POST") return postBoardMessage(request, env);
    }
    const replyMatch = pathname.match(/^\/__board\/messages\/(\d+)\/reply$/);
    if (replyMatch && request.method === "POST") {
      return replyBoardMessage(request, env, Number(replyMatch[1]));
    }
    const deleteMatch = pathname.match(/^\/__board\/messages\/(\d+)$/);
    if (deleteMatch && request.method === "DELETE") {
      return deleteBoardMessage(request, env, Number(deleteMatch[1]));
    }
    return boardError("not found", 404);
  } catch {
    return boardError("留言板忙碌中，稍後再試", 500);
  }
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
    if (url.pathname === "/__stats/played" && request.method === "POST") {
      try {
        return await countPlayed(request, env);
      } catch {
        return new Response(null, { status: 204 });
      }
    }
    if (url.pathname === "/__stats/read" && request.method === "GET") {
      return readStats(request, env);
    }
    if (url.pathname.startsWith("/__board/")) {
      return handleBoard(request, env, url.pathname);
    }
    return env.STATIC_ASSETS.fetch(request);
  },
};
