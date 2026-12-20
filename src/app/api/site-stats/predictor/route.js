import { incrementPredictorRuns } from "@/utils/siteStatsServer";
import { isSameOriginRequest } from "@/utils/apiRequest";
import { consumeRateLimit, getClientIp } from "@/utils/serverRateLimit";

const PREDICTOR_WINDOW_MS = 60 * 1000;
const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function POST(request) {
  if (!isSameOriginRequest(request)) {
    return Response.json(
      { error: "forbidden" },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const ipLimit = consumeRateLimit(`predictor:ip:${getClientIp(request)}`, {
    limit: 10,
    windowMs: PREDICTOR_WINDOW_MS,
  });

  if (!ipLimit.allowed) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil(ipLimit.retryAfterMs / 1000),
    );
    return Response.json(
      { error: "rate_limited", retryAfterSeconds },
      {
        status: 429,
        headers: {
          ...NO_STORE_HEADERS,
          "Retry-After": String(retryAfterSeconds),
        },
      },
    );
  }

  try {
    const stats = await incrementPredictorRuns();
    return Response.json(stats, { status: 200, headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error(
      "[api/site-stats/predictor] Failed to record predictor run:",
      error?.message ?? error,
    );
    return Response.json(
      { error: "predictor_analytics_failed" },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }
}
