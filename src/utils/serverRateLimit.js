const BUCKETS_KEY = "__catHelperRateLimitBuckets";
const CLEANUP_STATE_KEY = "__catHelperRateLimitCleanup";

const globalState = globalThis;

function getBuckets() {
  if (!globalState[BUCKETS_KEY]) {
    globalState[BUCKETS_KEY] = new Map();
  }
  return globalState[BUCKETS_KEY];
}

function getCleanupState() {
  if (!globalState[CLEANUP_STATE_KEY]) {
    globalState[CLEANUP_STATE_KEY] = { lastCleanupAt: 0 };
  }
  return globalState[CLEANUP_STATE_KEY];
}

function cleanupBuckets(now) {
  const cleanup = getCleanupState();
  if (now - cleanup.lastCleanupAt < 60_000) return;
  cleanup.lastCleanupAt = now;

  const buckets = getBuckets();
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }

  // Bound memory usage even under a large number of unique keys.
  if (buckets.size > 10_000) {
    const keys = buckets.keys();
    for (let index = 0; index < 1_000; index += 1) {
      const next = keys.next();
      if (next.done) break;
      buckets.delete(next.value);
    }
  }
}

/**
 * Simple fixed-window in-memory rate limiter.
 * Good for a single Next.js server process; replace with a shared store such
 * as Upstash Redis if deploying across multiple serverless instances.
 */
export function consumeRateLimit(key, { limit, windowMs, now = Date.now() }) {
  cleanupBuckets(now);
  const buckets = getBuckets();
  let bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }

  if (bucket.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterMs: Math.max(0, bucket.resetAt - now),
      resetAt: bucket.resetAt,
    };
  }

  bucket.count += 1;
  return {
    allowed: true,
    remaining: limit - bucket.count,
    retryAfterMs: 0,
    resetAt: bucket.resetAt,
  };
}

export function getClientIp(request) {
  const headers = request?.headers;
  if (!headers) return "unknown";

  const candidates = [
    headers.get("cf-connecting-ip"),
    headers.get("x-real-ip"),
    headers.get("x-forwarded-for")?.split(",")[0],
  ];

  for (const candidate of candidates) {
    const value = typeof candidate === "string" ? candidate.trim() : "";
    if (value) return value.slice(0, 64);
  }

  return "unknown";
}
