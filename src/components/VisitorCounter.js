"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const counterUrl = process.env.NEXT_PUBLIC_VISITOR_COUNTER_URL;
const visitorIdKey = "portfolio-visitor-id:v1";
const refreshIntervalMs = 10_000;
const insightsUpdateEvent = "portfolio-insights-updated";

async function readCounterResponse(response) {
  if (!response.ok) {
    throw new Error(`Visitor counter returned HTTP ${response.status}`);
  }

  const data = await response.json();
  if (!Number.isSafeInteger(data.total) || data.total < 0) {
    throw new Error("Visitor counter returned an invalid total");
  }

  return data;
}

function publishInsights(data) {
  window.dispatchEvent(new CustomEvent(insightsUpdateEvent, { detail: data }));
}

function createVisitorId() {
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export default function VisitorCounter() {
  const [isExpanded, setIsExpanded] = useState(false);
  const pathname = usePathname() || "/";
  const lastTrackedPathRef = useRef(null);
  const [result, setResult] = useState({
    status: counterUrl ? "loading" : "unconfigured",
    total: null,
  });

  const loadCount = useCallback((path) => {
    if (!counterUrl) return Promise.resolve();

    return Promise.resolve()
      .then(() => {
        let visitorId = window.localStorage.getItem(visitorIdKey);
        if (!visitorId) {
          visitorId = createVisitorId();
          window.localStorage.setItem(visitorIdKey, visitorId);
        }

        return fetch(counterUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visitorId, path }),
          cache: "no-store",
        });
      })
      .then(readCounterResponse)
      .then((data) => {
        setResult({ status: "ready", total: data.total });
        publishInsights(data);
      })
      .catch((error) => {
        console.error("Unable to load the portfolio visitor count", error);
        setResult({ status: "error", total: null });
      });
  }, []);

  const refreshCount = useCallback(async () => {
    if (!counterUrl || document.visibilityState !== "visible") return;

    try {
      const response = await fetch(counterUrl, { cache: "no-store" });
      const data = await readCounterResponse(response);
      setResult((current) => ({
        status: "ready",
        total:
          current.total === null
            ? data.total
            : Math.max(current.total, data.total),
      }));
      publishInsights(data);
    } catch (error) {
      console.error("Unable to refresh the portfolio visitor count", error);
      setResult((current) =>
        current.total === null ? { status: "error", total: null } : current
      );
    }
  }, []);

  const retryLoadCount = useCallback(() => {
    setResult({ status: "loading", total: null });
    loadCount();
  }, [loadCount]);

  useEffect(() => {
    if (lastTrackedPathRef.current === pathname) return;
    lastTrackedPathRef.current = pathname;
    loadCount(pathname);
  }, [loadCount, pathname]);

  useEffect(() => {
    const intervalId = window.setInterval(refreshCount, refreshIntervalMs);
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") refreshCount();
    };

    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [refreshCount]);

  const message =
    result.status === "ready"
      ? `${result.total.toLocaleString()} unique visitors`
      : result.status === "loading"
        ? "Loading visitor count"
        : result.status === "unconfigured"
          ? "Visitor counter is not configured"
          : "Visitor count is unavailable";

  return (
    <aside
      className="visitorCounter"
      aria-label="Portfolio visitor count"
      data-expanded={isExpanded}
      title="Unique browsers counted once; updates every 10 seconds"
    >
      <i className="visitorCounterIcon fas fa-users" aria-hidden="true"></i>
      <button
        className="visitorCounterToggle"
        type="button"
        aria-expanded={isExpanded}
        aria-controls="visitorCounterContent"
        aria-label={`${isExpanded ? "Hide" : "Show"} visitor count`}
        onClick={() => setIsExpanded((expanded) => !expanded)}
      >
        <i className="fas fa-users" aria-hidden="true"></i>
      </button>
      <div className="visitorCounterContent" id="visitorCounterContent">
        <span className="visitorCounterLabel">Visitors</span>
        <strong aria-live="polite">
          {result.status === "ready" ? result.total.toLocaleString() : "—"}
        </strong>
        {result.status === "error" && (
          <button type="button" onClick={retryLoadCount} aria-label="Retry visitor count">
            Retry
          </button>
        )}
      </div>
      <span className="srOnly">{message}</span>
    </aside>
  );
}
