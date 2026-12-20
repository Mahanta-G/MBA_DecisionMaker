"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const VISIT_SESSION_KEY = "cat_helper_site_visit_counted";
const VISITOR_STORAGE_KEY = "cat_helper_visitor_id";
const STATS_REFRESH_MS = 120000;
let memoryVisitCounted = false;
let memoryVisitorId = "";

const EMPTY_STATS = {
  totalUsers: 0,
  totalVisits: 0,
  totalUniqueVisits: 0,
  predictorRuns: 0,
  loading: true,
  error: "",
};

const noopRecordPredictorRun = async () => null;

const SiteStatsContext = createContext({
  ...EMPTY_STATS,
  recordPredictorRun: noopRecordPredictorRun,
});

function parseCount(value) {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.floor(parsed);
}

function emptyParsedStats() {
  return {
    totalUsers: null,
    totalVisits: null,
    totalUniqueVisits: null,
    predictorRuns: null,
  };
}

function parseStats(data) {
  if (typeof data === "number" || typeof data === "string") {
    const numeric = parseCount(data);
    if (numeric !== null) {
      return { ...emptyParsedStats(), totalVisits: numeric };
    }
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") {
    return emptyParsedStats();
  }

  return {
    totalUsers: parseCount(row.total_users ?? row.totalUsers ?? row.users),
    totalVisits: parseCount(
      row.total_visits ?? row.totalVisits ?? row.visits,
    ),
    totalUniqueVisits: parseCount(
      row.total_unique_visits ??
        row.totalUniqueVisits ??
        row.unique_visits ??
        row.uniqueVisits,
    ),
    predictorRuns: parseCount(
      row.predictor_runs ?? row.predictorRuns ?? row.predictions,
    ),
  };
}

function createVisitorId() {
  try {
    if (
      typeof crypto !== "undefined" &&
      typeof crypto.randomUUID === "function"
    ) {
      return `v_${crypto.randomUUID().replace(/-/g, "")}`;
    }
  } catch {
    // Fall through to the timestamp-based identifier below.
  }
  return `v_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

function getVisitorId() {
  try {
    const existing = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing && /^[A-Za-z0-9_-]{8,64}$/.test(existing)) return existing;
    const generated = createVisitorId();
    window.localStorage.setItem(VISITOR_STORAGE_KEY, generated);
    return generated;
  } catch {
    if (!memoryVisitorId) memoryVisitorId = createVisitorId();
    return memoryVisitorId;
  }
}

function shouldIncrementVisitOnce() {
  try {
    if (window.sessionStorage.getItem(VISIT_SESSION_KEY) === "1") {
      memoryVisitCounted = true;
      return false;
    }
    window.sessionStorage.setItem(VISIT_SESSION_KEY, "1");
    memoryVisitCounted = true;
    return true;
  } catch {
    const shouldIncrement = !memoryVisitCounted;
    memoryVisitCounted = true;
    return shouldIncrement;
  }
}

async function fetchStats() {
  const response = await fetch("/api/site-stats", {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Stats request failed (${response.status}).`);
  }
  return parseStats(await response.json());
}

export function SiteStatsProvider({ children }) {
  const [stats, setStats] = useState(EMPTY_STATS);

  const recordPredictorRun = useCallback(async () => {
    try {
      const response = await fetch("/api/site-stats/predictor", {
        method: "POST",
        headers: { Accept: "application/json" },
      });
      if (!response.ok) {
        if (response.status >= 500) {
          console.warn(
            "[site-stats] Predictor analytics unavailable:",
            response.status,
          );
        }
        return null;
      }

      const next = parseStats(await response.json());
      if (next.predictorRuns !== null) {
        setStats((previous) => ({
          ...previous,
          predictorRuns: Math.max(
            previous.predictorRuns ?? 0,
            next.predictorRuns,
          ),
        }));
      }
      return next;
    } catch (error) {
      console.warn(
        "[site-stats] Predictor analytics failed:",
        error?.message ?? error,
      );
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;

    const applyStats = (next, errorMessage = "") => {
      if (!active) return;
      setStats((previous) => ({
        totalUsers: next.totalUsers ?? previous.totalUsers ?? 0,
        totalVisits: next.totalVisits ?? previous.totalVisits ?? 0,
        totalUniqueVisits:
          next.totalUniqueVisits ?? previous.totalUniqueVisits ?? 0,
        predictorRuns: next.predictorRuns ?? previous.predictorRuns ?? 0,
        loading: false,
        error: errorMessage,
      }));
    };

    const refreshOnly = async () => {
      try {
        const next = await fetchStats();
        applyStats(next, "");
      } catch (error) {
        applyStats(emptyParsedStats(), error?.message ?? "Unable to refresh site stats.");
      }
    };

    const initialize = async () => {
      const errors = [];
      let next = emptyParsedStats();

      if (shouldIncrementVisitOnce()) {
        try {
          const response = await fetch("/api/site-stats/visit", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify({ visitorId: getVisitorId() }),
          });
          if (response.ok) {
            next = parseStats(await response.json());
          } else {
            errors.push(`Visit request failed (${response.status}).`);
          }
        } catch (error) {
          errors.push(error?.message ?? "Unable to record site visit.");
        }
      }

      if (
        next.totalUsers === null ||
        next.totalVisits === null ||
        next.totalUniqueVisits === null ||
        next.predictorRuns === null
      ) {
        try {
          const fallback = await fetchStats();
          next = {
            totalUsers: next.totalUsers ?? fallback.totalUsers,
            totalVisits: next.totalVisits ?? fallback.totalVisits,
            totalUniqueVisits:
              next.totalUniqueVisits ?? fallback.totalUniqueVisits,
            predictorRuns: next.predictorRuns ?? fallback.predictorRuns,
          };
        } catch (error) {
          errors.push(error?.message ?? "Unable to load site stats.");
        }
      }

      applyStats(next, errors[0] ?? "");
    };

    initialize();

    const interval = window.setInterval(refreshOnly, STATS_REFRESH_MS);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") refreshOnly();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  const value = useMemo(
    () => ({ ...stats, recordPredictorRun }),
    [stats, recordPredictorRun],
  );

  return (
    <SiteStatsContext.Provider value={value}>
      {children}
    </SiteStatsContext.Provider>
  );
}

export function useSiteStats() {
  return useContext(SiteStatsContext);
}
