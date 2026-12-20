import { isSameOriginRequest, readJsonBody } from "@/utils/apiRequest";
import {
  EMPTY_SITE_STATS,
  getSiteStatsCached,
  incrementSiteVisit,
} from "@/utils/siteStatsServer";
import { consumeRateLimit, getClientIp } from "@/utils/serverRateLimit";

const VISIT_WINDOW_MS = 30 * 60 * 1000;
const VISITOR_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;
const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

async function currentStats() {
  try {
    return await getSiteStatsCached();
  } catch {
    return EMPTY_SITE_STATS;
  }
}

export async function POST(request) {
  if (!isSameOriginRequest(request)) {
    return Response.json(
      { error: "forbidden" },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const parsed = await readJsonBody(request, 2 * 1024);
  if (!parsed.ok) {
    return Response.json(
      { error: parsed.error },
      { status: parsed.status, headers: NO_STORE_HEADERS },
    );
  }
  const body = parsed.body;

  const visitorId =
    typeof body?.visitorId === "string" ? body.visitorId.trim() : "";
  if (!VISITOR_ID_PATTERN.test(visitorId)) {
    return Response.json(
      { error: "invalid_visitor" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const visitorLimit = consumeRateLimit(`visit:visitor:${visitorId}`, {
    limit: 1,
    windowMs: VISIT_WINDOW_MS,
  });
  if (!visitorLimit.allowed) {
    return Response.json(
      { ...(await currentStats()), counted: false },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  }

  const ipLimit = consumeRateLimit(`visit:ip:${getClientIp(request)}`, {
    limit: 120,
    windowMs: VISIT_WINDOW_MS,
  });
  if (!ipLimit.allowed) {
    return Response.json(
      { ...(await currentStats()), counted: false },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const stats = await incrementSiteVisit(visitorId);
    return Response.json(
      { ...stats, counted: true },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    console.error(
      "[api/site-stats/visit] Failed to record visit:",
      error?.message ?? error,
    );
    return Response.json(
      { error: "visit_failed" },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }
}
