import { getReadOnlyClient, getWriteClient } from "@/utils/serverSupabase";

export const EMPTY_SITE_STATS = Object.freeze({
  totalUsers: 0,
  totalVisits: 0,
  totalUniqueVisits: 0,
  predictorRuns: 0,
});

const STATS_CACHE_TTL_MS = 60 * 1000;

let statsCache = { data: null, fetchedAt: 0 };
let statsInFlight = null;

function parseCount(value) {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.floor(parsed);
}

export function normalizeSiteStats(data) {
  if (typeof data === "number" || typeof data === "string") {
    const numeric = parseCount(data);
    if (numeric !== null) {
      return {
        totalUsers: null,
        totalVisits: numeric,
        totalUniqueVisits: null,
        predictorRuns: null,
      };
    }
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") {
    return {
      totalUsers: null,
      totalVisits: null,
      totalUniqueVisits: null,
      predictorRuns: null,
    };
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

export function mergeSiteStats(previous, update) {
  const base = previous ?? EMPTY_SITE_STATS;
  return {
    totalUsers: update.totalUsers ?? base.totalUsers ?? 0,
    totalVisits: update.totalVisits ?? base.totalVisits ?? 0,
    totalUniqueVisits:
      update.totalUniqueVisits ?? base.totalUniqueVisits ?? 0,
    predictorRuns: update.predictorRuns ?? base.predictorRuns ?? 0,
  };
}

export function getCachedSiteStats() {
  return statsCache.data;
}

function applyMutationResult(data) {
  const parsed = normalizeSiteStats(data);
  const merged = mergeSiteStats(statsCache.data ?? EMPTY_SITE_STATS, parsed);
  statsCache = { data: merged, fetchedAt: Date.now() };
  return merged;
}

export async function getSiteStatsCached({
  maxAgeMs = STATS_CACHE_TTL_MS,
} = {}) {
  const now = Date.now();
  if (statsCache.data && now - statsCache.fetchedAt < maxAgeMs) {
    return statsCache.data;
  }

  if (!statsInFlight) {
    statsInFlight = (async () => {
      const client = getReadOnlyClient();
      if (!client) throw new Error("Online data services are not available.");

      const { data, error } = await client.rpc("get_site_stats");
      if (error) throw error;

      const parsed = normalizeSiteStats(data);
      const merged = mergeSiteStats(statsCache.data ?? EMPTY_SITE_STATS, parsed);
      statsCache = { data: merged, fetchedAt: Date.now() };
      return merged;
    })().finally(() => {
      statsInFlight = null;
    });
  }

  try {
    return await statsInFlight;
  } catch (error) {
    // Keep serving the last successful response rather than hitting Supabase again.
    if (statsCache.data) return statsCache.data;
    throw error;
  }
}

export async function incrementSiteVisit(visitorId) {
  const client = getWriteClient();
  if (!client) throw new Error("Online data services are not available.");

  const { data, error } = await client.rpc("increment_site_traffic", {
    p_visitor_id: visitorId,
  });
  if (error) throw error;
  return applyMutationResult(data);
}

export async function incrementPredictorRuns() {
  const client = getWriteClient();
  if (!client) throw new Error("Online data services are not available.");

  const { data, error } = await client.rpc("increment_predictor_usage");
  if (error) throw error;
  return applyMutationResult(data);
}
