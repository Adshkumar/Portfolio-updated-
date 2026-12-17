"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./VisitorInsights.module.css";

const counterUrl = process.env.NEXT_PUBLIC_VISITOR_COUNTER_URL;
const insightsUpdateEvent = "portfolio-insights-updated";

function parseInsights(payload) {
  const insights = payload?.insights;
  const isCount = (value) => Number.isSafeInteger(value) && value >= 0;

  if (
    !insights ||
    !isCount(insights.visitors) ||
    !isCount(insights.pageViews) ||
    !Array.isArray(insights.days) ||
    insights.days.length !== 7 ||
    !insights.days.every(
      (day) =>
        typeof day.date === "string" &&
        isCount(day.visitors) &&
        isCount(day.pageViews)
    ) ||
    !Array.isArray(insights.popularPages) ||
    !insights.popularPages.every(
      (page) =>
        typeof page.path === "string" &&
        page.path.startsWith("/") &&
        isCount(page.pageViews)
    )
  ) {
    throw new Error("Visitor counter returned invalid insights");
  }

  return insights;
}

function chartPoints(days, key, maxValue) {
  const left = 12;
  const right = 588;
  const top = 14;
  const bottom = 106;

  return days
    .map((day, index) => {
      const x = left + (index * (right - left)) / (days.length - 1);
      const y = bottom - (day[key] / maxValue) * (bottom - top);
      return `${x},${y}`;
    })
    .join(" ");
}

function formatDay(date) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00.000Z`));
}

export default function VisitorInsights() {
  const [state, setState] = useState({
    status: counterUrl ? "loading" : "unconfigured",
    insights: null,
  });
  const latestUpdateRef = useRef(0);

  const loadInsights = useCallback(async () => {
    if (!counterUrl) {
      setState({ status: "unconfigured", insights: null });
      return;
    }

    const requestVersion = latestUpdateRef.current;

    try {
      const response = await fetch(counterUrl, { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`Visitor insights returned HTTP ${response.status}`);
      }

      const payload = await response.json();
      if (!payload?.insights) {
        if (Number.isSafeInteger(payload?.total) && payload.total >= 0) {
          if (requestVersion === latestUpdateRef.current) {
            setState({
              status: "worker-update-required",
              total: payload.total,
              insights: null,
            });
          }
          return;
        }

        throw new Error("Visitor counter returned neither a total nor insights");
      }

      const insights = parseInsights(payload);
      if (requestVersion === latestUpdateRef.current) {
        setState({ status: "ready", insights });
      }
    } catch (error) {
      console.error("Unable to load portfolio visitor insights", error);
      if (requestVersion === latestUpdateRef.current) {
        setState({ status: "error", insights: null });
      }
    }
  }, []);

  useEffect(() => {
    const applyInsightsUpdate = (event) => {
      try {
        latestUpdateRef.current += 1;
        if (
          !event.detail?.insights &&
          Number.isSafeInteger(event.detail?.total) &&
          event.detail.total >= 0
        ) {
          setState({
            status: "worker-update-required",
            total: event.detail.total,
            insights: null,
          });
          return;
        }

        setState({
          status: "ready",
          insights: parseInsights(event.detail),
        });
      } catch (error) {
        console.error("Unable to apply portfolio visitor insights", error);
      }
    };

    window.addEventListener(insightsUpdateEvent, applyInsightsUpdate);
    loadInsights();

    return () => {
      window.removeEventListener(insightsUpdateEvent, applyInsightsUpdate);
    };
  }, [loadInsights]);

  return (
    <section className={styles.card} aria-labelledby="visitorInsightsTitle">
      <header className={styles.header}>
        <div className={styles.heading}>
          <h2 id="visitorInsightsTitle">Insights</h2>
          <span>Last 7 days</span>
        </div>
        {state.status === "ready" && (
          <div className={styles.legend} aria-label="Chart legend">
            <span>
              <i className={styles.visitorKey} aria-hidden="true" />
              Visitors
            </span>
            <span>
              <i className={styles.pageViewKey} aria-hidden="true" />
              Page views
            </span>
          </div>
        )}
      </header>

      {state.status !== "ready" ? (
        state.status === "worker-update-required" ? (
          <div className={styles.legacyState}>
            <div className={styles.stat}>
              <span>Lifetime visitors</span>
              <strong>{state.total.toLocaleString()}</strong>
            </div>
            <p>
              Daily visitors and page views will appear after the existing
              counter Worker is updated.
            </p>
          </div>
        ) : (
          <div className={styles.message} role="status">
            <span>
              {state.status === "loading"
                ? "Loading visitor insights…"
                : state.status === "unconfigured"
                  ? process.env.NODE_ENV === "development"
                    ? "The local preview has no counter URL. The live site uses its existing visitor counter."
                    : "Visitor insights are not configured for this build."
                  : "Visitor insights are unavailable. Check the counter Worker deployment."}
            </span>
            {state.status === "error" && (
              <button type="button" className={styles.retry} onClick={loadInsights}>
                Retry
              </button>
            )}
          </div>
        )
      ) : (
        <>
          <div className={styles.stats}>
            <div className={styles.stat}>
              <span>Visitors</span>
              <strong>{state.insights.visitors.toLocaleString()}</strong>
            </div>
            <div className={styles.stat}>
              <span>Page views</span>
              <strong>{state.insights.pageViews.toLocaleString()}</strong>
            </div>
          </div>

          <div className={styles.chartWrap}>
            <svg
              className={styles.chart}
              viewBox="0 0 600 120"
              role="img"
              aria-label={`Daily visitors and page views from ${formatDay(
                state.insights.days[0].date
              )} to ${formatDay(state.insights.days[6].date)}`}
            >
              <line x1="8" y1="14" x2="592" y2="14" className={styles.gridLine} />
              <line x1="8" y1="60" x2="592" y2="60" className={styles.gridLine} />
              <line x1="8" y1="106" x2="592" y2="106" className={styles.gridLine} />
              <polyline
                points={chartPoints(
                  state.insights.days,
                  "pageViews",
                  Math.max(
                    1,
                    ...state.insights.days.map((day) => day.pageViews),
                    ...state.insights.days.map((day) => day.visitors)
                  )
                )}
                className={styles.pageViewLine}
              />
              <polyline
                points={chartPoints(
                  state.insights.days,
                  "visitors",
                  Math.max(
                    1,
                    ...state.insights.days.map((day) => day.pageViews),
                    ...state.insights.days.map((day) => day.visitors)
                  )
                )}
                className={styles.visitorLine}
              />
            </svg>
            <div className={styles.chartDates} aria-hidden="true">
              {state.insights.days.map((day) => (
                <span key={day.date}>{formatDay(day.date)}</span>
              ))}
            </div>
          </div>

          <section className={styles.popularPages} aria-labelledby="popularPagesTitle">
            <h3 id="popularPagesTitle">Most viewed pages</h3>
            {state.insights.popularPages.length > 0 ? (
              <ol>
                {state.insights.popularPages.slice(0, 5).map((page) => (
                  <li key={page.path}>
                    <a href={page.path}>{page.path}</a>
                    <span>
                      {page.pageViews.toLocaleString()}{" "}
                      {page.pageViews === 1 ? "view" : "views"}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p>No page views recorded yet.</p>
            )}
          </section>
        </>
      )}

      <p className={styles.privacyNote}>
        Public, aggregate traffic only — no individual browsing trails.
      </p>
    </section>
  );
}
