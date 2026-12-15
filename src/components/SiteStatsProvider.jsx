"use client";

import {
  createContext,
  startTransition,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { supabase } from "@/utils/supabaseClient";

const VISIT_SESSION_KEY = "cat_helper_site_visit_counted";
let memoryVisitCounted = false;

const SiteStatsContext = createContext({
  totalUsers: 0,
  totalVisits: 0,
  loading: true,
  error: "",
});

function parseCount(value) {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.floor(parsed);
}

function parseStats(data) {
  if (typeof data === "number" || typeof data === "string") {
    const numeric = parseCount(data);
    if (numeric !== null) {
      return { totalUsers: null, totalVisits: numeric };
    }
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") {
    return { totalUsers: null, totalVisits: null };
  }

  return {
    totalUsers: parseCount(row.total_users ?? row.totalUsers ?? row.users),
    totalVisits: parseCount(
      row.total_visits ?? row.totalVisits ?? row.visits,
    ),
  };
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

export function SiteStatsProvider({ children }) {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalVisits: 0,
    loading: true,
    error: "",
  });

  useEffect(() => {
    let active = true;

    const applyStats = (next, errorMessage = "") => {
      if (!active) return;
      setStats((previous) => ({
        totalUsers: next.totalUsers ?? previous.totalUsers ?? 0,
        totalVisits: next.totalVisits ?? previous.totalVisits ?? 0,
        loading: false,
        error: errorMessage,
      }));
    };

    if (!supabase) {
      startTransition(() => {
        setStats({
          totalUsers: 0,
          totalVisits: 0,
          loading: false,
          error: "Supabase environment variables are not configured.",
        });
      });
      return () => {
        active = false;
      };
    }

    const refreshOnly = async () => {
      const errors = [];
      let next = { totalUsers: null, totalVisits: null };

      try {
        const { data, error } = await supabase.rpc("get_site_stats");
        if (error) errors.push(error.message);
        else next = parseStats(data);
      } catch (error) {
        errors.push(error?.message ?? "Unable to refresh site stats.");
      }

      applyStats(next, errors[0] ?? "");
    };

    const initialize = async () => {
      const errors = [];
      const increment = shouldIncrementVisitOnce();
      let next = { totalUsers: null, totalVisits: null };

      if (increment) {
        try {
          const { data, error } = await supabase.rpc("increment_site_traffic");
          if (error) errors.push(error.message);
          else next = parseStats(data);
        } catch (error) {
          errors.push(error?.message ?? "Unable to increment site traffic.");
        }
      }

      if (next.totalUsers === null || next.totalVisits === null) {
        try {
          const { data, error } = await supabase.rpc("get_site_stats");
          if (error) errors.push(error.message);
          else {
            const fallback = parseStats(data);
            next = {
              totalUsers: next.totalUsers ?? fallback.totalUsers,
              totalVisits: next.totalVisits ?? fallback.totalVisits,
            };
          }
        } catch (error) {
          errors.push(error?.message ?? "Unable to load site stats.");
        }
      }

      applyStats(next, errors[0] ?? "");
    };

    initialize();

    const interval = window.setInterval(refreshOnly, 60000);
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

  const value = useMemo(() => stats, [stats]);

  return (
    <SiteStatsContext.Provider value={value}>
      {children}
    </SiteStatsContext.Provider>
  );
}

export function useSiteStats() {
  return useContext(SiteStatsContext);
}
