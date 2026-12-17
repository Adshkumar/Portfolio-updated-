import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const workerSource = await readFile(
  new URL("../visitor-counter/worker.js", import.meta.url),
  "utf8"
);
const { default: worker, VisitorCounter } = await import(
  `data:text/javascript;base64,${Buffer.from(workerSource).toString("base64")}`
);

function createCounter() {
  const visitorHashes = new Set();
  const dailyVisitors = new Map();
  const dailyPageViews = new Map();
  let total = 0;
  const sql = {
    exec(query, ...params) {
      if (query.startsWith("INSERT OR IGNORE INTO visitors")) {
        const [visitorHash] = params;
        if (!visitorHashes.has(visitorHash)) {
          visitorHashes.add(visitorHash);
          total += 1;
        }
      }

      if (query.startsWith("INSERT OR IGNORE INTO daily_visitors")) {
        const [visitDate, visitorHash] = params;
        dailyVisitors.set(`${visitDate}|${visitorHash}`, { visitDate, visitorHash });
      }

      if (query.startsWith("INSERT INTO daily_page_views")) {
        const [visitDate, path] = params;
        const key = `${visitDate}|${path}`;
        const current = dailyPageViews.get(key);
        dailyPageViews.set(key, {
          visitDate,
          path,
          pageViews: (current?.pageViews || 0) + 1,
        });
      }

      if (query.startsWith("DELETE FROM daily_visitors")) {
        const [retentionStart] = params;
        for (const [key, visitor] of dailyVisitors) {
          if (visitor.visitDate < retentionStart) dailyVisitors.delete(key);
        }
      }

      if (query.startsWith("DELETE FROM daily_page_views")) {
        const [retentionStart] = params;
        for (const [key, page] of dailyPageViews) {
          if (page.visitDate < retentionStart) dailyPageViews.delete(key);
        }
      }

      if (query.startsWith("SELECT total FROM visitor_total")) {
        return { toArray: () => [{ total }] };
      }

      if (query.startsWith("SELECT COUNT(DISTINCT visitor_hash)")) {
        const [since] = params;
        const visitors = new Set(
          [...dailyVisitors.values()]
            .filter(({ visitDate }) => visitDate >= since)
            .map(({ visitorHash }) => visitorHash)
        );
        return { toArray: () => [{ visitors: visitors.size }] };
      }

      if (query.startsWith("SELECT COALESCE(SUM(page_views)")) {
        const [since] = params;
        const pageViews = [...dailyPageViews.values()]
          .filter(({ visitDate }) => visitDate >= since)
          .reduce((sum, page) => sum + page.pageViews, 0);
        return { toArray: () => [{ page_views: pageViews }] };
      }

      if (query.startsWith("SELECT visit_date, COUNT(*)")) {
        const [since] = params;
        const counts = new Map();
        for (const { visitDate } of dailyVisitors.values()) {
          if (visitDate >= since) counts.set(visitDate, (counts.get(visitDate) || 0) + 1);
        }
        return {
          toArray: () =>
            [...counts].map(([visit_date, visitors]) => ({ visit_date, visitors })),
        };
      }

      if (query.startsWith("SELECT visit_date, SUM(page_views)")) {
        const [since] = params;
        const counts = new Map();
        for (const { visitDate, pageViews } of dailyPageViews.values()) {
          if (visitDate >= since) {
            counts.set(visitDate, (counts.get(visitDate) || 0) + pageViews);
          }
        }
        return {
          toArray: () =>
            [...counts].map(([visit_date, page_views]) => ({
              visit_date,
              page_views,
            })),
        };
      }

      if (query.startsWith("SELECT path, SUM(page_views)")) {
        const [since] = params;
        const counts = new Map();
        for (const { visitDate, path, pageViews } of dailyPageViews.values()) {
          if (visitDate >= since) {
            counts.set(path, (counts.get(path) || 0) + pageViews);
          }
        }
        return {
          toArray: () =>
            [...counts]
              .map(([path, page_views]) => ({ path, page_views }))
              .sort(
                (left, right) =>
                  right.page_views - left.page_views ||
                  left.path.localeCompare(right.path)
              )
              .slice(0, 8),
        };
      }

      return { toArray: () => [] };
    },
  };
  const durableObject = new VisitorCounter({ storage: { sql } });
  const env = {
    ALLOWED_ORIGINS: "https://adshkumar.is-a.dev",
    COUNTER: {
      idFromName: (name) => name,
      get: () => ({
        fetch: (url, init) => durableObject.fetch(new Request(url, init)),
      }),
    },
  };

  return { env, visitorHashes, worker };
}

function makeRequest(visitorId, options = {}) {
  const headers = new Headers({
    Origin: options.origin || "https://adshkumar.is-a.dev",
  });
  const init = { method: options.method || "POST", headers };

  if (options.method !== "OPTIONS" && options.method !== "GET") {
    headers.set("Content-Type", "application/json");
    init.body = JSON.stringify({
      visitorId,
      ...(options.path === undefined ? {} : { path: options.path }),
    });
  }

  return new Request("https://counter.example/count", init);
}

test("counts each browser once and increments for a new browser", async () => {
  const { env } = createCounter();
  const firstVisitor = "00000000-0000-4000-8000-000000000001";
  const secondVisitor = "00000000-0000-4000-8000-000000000002";

  const first = await worker.fetch(makeRequest(firstVisitor), env);
  const reload = await worker.fetch(makeRequest(firstVisitor), env);
  const second = await worker.fetch(makeRequest(secondVisitor), env);

  assert.equal((await first.json()).total, 1);
  assert.equal((await reload.json()).total, 1);
  assert.equal((await second.json()).total, 2);
});

test("returns the latest total to open visitors without counting them again", async () => {
  const { env } = createCounter();
  const firstVisitor = "00000000-0000-4000-8000-000000000001";
  const secondVisitor = "00000000-0000-4000-8000-000000000002";

  await worker.fetch(makeRequest(firstVisitor), env);
  await worker.fetch(makeRequest(secondVisitor), env);
  const refresh = await worker.fetch(makeRequest(null, { method: "GET" }), env);

  assert.equal((await refresh.json()).total, 2);
});

test("reports unique visitors, daily page views, and popular pages", async () => {
  const { env } = createCounter();
  const firstVisitor = "00000000-0000-4000-8000-000000000001";
  const secondVisitor = "00000000-0000-4000-8000-000000000002";

  await worker.fetch(makeRequest(firstVisitor, { path: "/" }), env);
  await worker.fetch(makeRequest(firstVisitor, { path: "/articles" }), env);
  await worker.fetch(makeRequest(firstVisitor, { path: "/" }), env);
  await worker.fetch(makeRequest(secondVisitor, { path: "/articles" }), env);

  const response = await worker.fetch(
    makeRequest(null, { method: "GET" }),
    env
  );
  const { total, insights } = await response.json();

  assert.equal(total, 2);
  assert.equal(insights.visitors, 2);
  assert.equal(insights.pageViews, 4);
  assert.equal(insights.days.length, 7);
  assert.equal(insights.days[6].visitors, 2);
  assert.equal(insights.days[6].pageViews, 4);
  assert.deepEqual(insights.popularPages, [
    { path: "/", pageViews: 2 },
    { path: "/articles", pageViews: 2 },
  ]);
});

test("rejects invalid visitor IDs and unapproved origins", async () => {
  const { env } = createCounter();

  const invalidId = await worker.fetch(makeRequest("not-a-uuid"), env);
  const invalidOrigin = await worker.fetch(
    makeRequest("00000000-0000-4000-8000-000000000001", {
      origin: "https://unexpected.example",
    }),
    env
  );
  const invalidPath = await worker.fetch(
    makeRequest("00000000-0000-4000-8000-000000000001", {
      path: "//unexpected.example",
    }),
    env
  );
  const nullPayload = await worker.fetch(
    new Request("https://counter.example/count", {
      method: "POST",
      headers: {
        Origin: "https://adshkumar.is-a.dev",
        "Content-Type": "application/json",
      },
      body: "null",
    }),
    env
  );

  assert.equal(invalidId.status, 400);
  assert.equal(invalidOrigin.status, 403);
  assert.equal(invalidPath.status, 400);
  assert.equal(nullPayload.status, 400);
});

test("answers allowed CORS preflight requests", async () => {
  const { env } = createCounter();
  const response = await worker.fetch(
    makeRequest(null, { method: "OPTIONS" }),
    env
  );

  assert.equal(response.status, 204);
  assert.equal(
    response.headers.get("Access-Control-Allow-Origin"),
    "https://adshkumar.is-a.dev"
  );
});
