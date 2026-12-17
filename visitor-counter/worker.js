const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const INSIGHTS_WINDOW_DAYS = 7;
const INSIGHTS_RETENTION_DAYS = 30;

function shiftUtcDay(day, offset) {
  const date = new Date(`${day}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function getDateWindow() {
  const now = new Date();
  const today = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  )
    .toISOString()
    .slice(0, 10);

  return {
    today,
    since: shiftUtcDay(today, -(INSIGHTS_WINDOW_DAYS - 1)),
    retentionStart: shiftUtcDay(today, -(INSIGHTS_RETENTION_DAYS - 1)),
  };
}

function normalizePagePath(path) {
  if (
    typeof path !== "string" ||
    path.length > 200 ||
    !path.startsWith("/") ||
    path.startsWith("//")
  ) {
    return null;
  }

  try {
    const url = new URL(path, "https://portfolio.internal");
    return url.origin === "https://portfolio.internal" ? url.pathname : null;
  } catch {
    return null;
  }
}

function hasValidVisitorId(payload) {
  return (
    payload !== null &&
    typeof payload === "object" &&
    !Array.isArray(payload) &&
    typeof payload.visitorId === "string" &&
    UUID_PATTERN.test(payload.visitorId)
  );
}

function jsonResponse(body, status, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...headers,
    },
  });
}

function getCorsHeaders(request, env) {
  const origin = request.headers.get("Origin");
  const allowedOrigins = (env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  if (!origin || !allowedOrigins.includes(origin)) return null;

  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

const worker = {
  async fetch(request, env) {
    const corsHeaders = getCorsHeaders(request, env);
    if (!corsHeaders) return jsonResponse({ error: "Origin not allowed" }, 403);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const counterId = env.COUNTER.idFromName("portfolio-unique-visitors");
    const counter = env.COUNTER.get(counterId);

    if (request.method === "GET") {
      const response = await counter.fetch("https://counter.internal/count", {
        method: "GET",
      });
      return jsonResponse(await response.json(), response.status, corsHeaders);
    }

    if (request.method !== "POST") {
      return jsonResponse({ error: "Method not allowed" }, 405, corsHeaders);
    }

    let payload;
    try {
      payload = await request.json();
    } catch {
      return jsonResponse({ error: "Invalid JSON body" }, 400, corsHeaders);
    }

    if (!hasValidVisitorId(payload)) {
      return jsonResponse({ error: "Invalid visitor identifier" }, 400, corsHeaders);
    }

    const path =
      payload.path === undefined ? undefined : normalizePagePath(payload.path);
    if (payload.path !== undefined && !path) {
      return jsonResponse({ error: "Invalid page path" }, 400, corsHeaders);
    }

    const response = await counter.fetch("https://counter.internal/count", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        visitorId: payload.visitorId,
        ...(path ? { path } : {}),
      }),
    });
    return jsonResponse(await response.json(), response.status, corsHeaders);
  },
};

export default worker;

export class VisitorCounter {
  constructor(state) {
    this.sql = state.storage.sql;
    this.lastPrunedOn = null;
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS visitors (visitor_hash TEXT PRIMARY KEY) WITHOUT ROWID"
    );
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS visitor_total (id INTEGER PRIMARY KEY CHECK (id = 1), total INTEGER NOT NULL)"
    );
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS daily_visitors (visit_date TEXT NOT NULL, visitor_hash TEXT NOT NULL, PRIMARY KEY (visit_date, visitor_hash)) WITHOUT ROWID"
    );
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS daily_page_views (visit_date TEXT NOT NULL, path TEXT NOT NULL, page_views INTEGER NOT NULL, PRIMARY KEY (visit_date, path)) WITHOUT ROWID"
    );
    this.sql.exec("INSERT OR IGNORE INTO visitor_total (id, total) VALUES (1, 0)");
    this.sql.exec(`
      CREATE TRIGGER IF NOT EXISTS increment_visitor_total
      AFTER INSERT ON visitors
      BEGIN
        UPDATE visitor_total SET total = total + 1 WHERE id = 1;
      END
    `);
  }

  async fetch(request) {
    if (request.method === "GET") {
      return jsonResponse(this.getInsights(), 200);
    }

    if (request.method !== "POST") {
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    let payload;
    try {
      payload = await request.json();
    } catch {
      return jsonResponse({ error: "Invalid JSON body" }, 400);
    }

    if (!hasValidVisitorId(payload)) {
      return jsonResponse({ error: "Invalid visitor identifier" }, 400);
    }

    const path =
      payload.path === undefined ? undefined : normalizePagePath(payload.path);
    if (payload.path !== undefined && !path) {
      return jsonResponse({ error: "Invalid page path" }, 400);
    }

    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(payload.visitorId)
    );
    const visitorKey = `visitor:${Array.from(new Uint8Array(digest), (byte) =>
      byte.toString(16).padStart(2, "0")
    ).join("")}`;

    this.sql.exec("INSERT OR IGNORE INTO visitors (visitor_hash) VALUES (?)", visitorKey);

    if (path) {
      const { today } = getDateWindow();
      this.sql.exec(
        "INSERT OR IGNORE INTO daily_visitors (visit_date, visitor_hash) VALUES (?, ?)",
        today,
        visitorKey
      );
      this.sql.exec(
        "INSERT INTO daily_page_views (visit_date, path, page_views) VALUES (?, ?, 1) ON CONFLICT (visit_date, path) DO UPDATE SET page_views = page_views + 1",
        today,
        path
      );
    }

    return jsonResponse(this.getInsights(), 200);
  }

  getInsights() {
    const { today, since, retentionStart } = getDateWindow();
    if (this.lastPrunedOn !== today) {
      this.sql.exec(
        "DELETE FROM daily_visitors WHERE visit_date < ?",
        retentionStart
      );
      this.sql.exec(
        "DELETE FROM daily_page_views WHERE visit_date < ?",
        retentionStart
      );
      this.lastPrunedOn = today;
    }

    const [{ total }] = this.sql
      .exec("SELECT total FROM visitor_total WHERE id = 1")
      .toArray();
    const [{ visitors }] = this.sql
      .exec(
        "SELECT COUNT(DISTINCT visitor_hash) AS visitors FROM daily_visitors WHERE visit_date >= ?",
        since
      )
      .toArray();
    const [{ page_views: pageViews }] = this.sql
      .exec(
        "SELECT COALESCE(SUM(page_views), 0) AS page_views FROM daily_page_views WHERE visit_date >= ?",
        since
      )
      .toArray();
    const visitorDays = this.sql
      .exec(
        "SELECT visit_date, COUNT(*) AS visitors FROM daily_visitors WHERE visit_date >= ? GROUP BY visit_date",
        since
      )
      .toArray();
    const pageViewDays = this.sql
      .exec(
        "SELECT visit_date, SUM(page_views) AS page_views FROM daily_page_views WHERE visit_date >= ? GROUP BY visit_date",
        since
      )
      .toArray();
    const popularPages = this.sql
      .exec(
        "SELECT path, SUM(page_views) AS page_views FROM daily_page_views WHERE visit_date >= ? GROUP BY path ORDER BY page_views DESC, path ASC LIMIT 8",
        since
      )
      .toArray();

    const visitorsByDay = new Map(
      visitorDays.map(({ visit_date, visitors: count }) => [visit_date, count])
    );
    const pageViewsByDay = new Map(
      pageViewDays.map(({ visit_date, page_views: count }) => [visit_date, count])
    );
    const days = Array.from({ length: INSIGHTS_WINDOW_DAYS }, (_, index) => {
      const date = shiftUtcDay(since, index);
      return {
        date,
        visitors: visitorsByDay.get(date) || 0,
        pageViews: pageViewsByDay.get(date) || 0,
      };
    });

    return {
      total,
      insights: {
        since,
        through: today,
        visitors,
        pageViews,
        days,
        popularPages: popularPages.map(({ path, page_views: count }) => ({
          path,
          pageViews: count,
        })),
      },
    };
  }
}
