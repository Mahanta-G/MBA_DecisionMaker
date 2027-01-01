import { isSameOriginRequest, readJsonBody } from "@/utils/apiRequest";
import { getServerAuthUser } from "@/utils/serverAuth";
import { getWriteClient } from "@/utils/serverSupabase";
import {
  consumeRateLimit,
  getClientIp,
} from "@/utils/serverRateLimit";
import { getCommunityUsername } from "@/utils/communityServer";
import { buildSubmissionRecord } from "@/utils/communityPayload";

const WINDOW_MS = 10 * 60 * 1000;
const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return Response.json(body, {
    status,
    headers: { ...NO_STORE_HEADERS, ...extraHeaders },
  });
}

export async function POST(request) {
  if (!isSameOriginRequest(request)) {
    return jsonResponse({ message: "Invalid submission request." }, 403);
  }

  const parsed = await readJsonBody(request, 48 * 1024);
  if (!parsed.ok) {
    return jsonResponse(
      {
        message:
          parsed.status === 413
            ? "This submission is too large."
            : "Invalid submission request.",
      },
      parsed.status,
    );
  }

  const user = await getServerAuthUser();
  if (!user) {
    return jsonResponse(
      { message: "Please sign in again before sharing college details." },
      401,
    );
  }

  const userLimit = consumeRateLimit(`community:submission:user:${user.id}`, {
    limit: 5,
    windowMs: WINDOW_MS,
  });
  const ipLimit = consumeRateLimit(
    `community:submission:ip:${getClientIp(request)}`,
    { limit: 12, windowMs: WINDOW_MS },
  );
  if (!userLimit.allowed || !ipLimit.allowed) {
    const retryAfterMs = Math.max(
      userLimit.allowed ? 0 : userLimit.retryAfterMs,
      ipLimit.allowed ? 0 : ipLimit.retryAfterMs,
    );
    return jsonResponse(
      {
        message:
          "You have sent several submissions recently. Please wait a few minutes and try again.",
      },
      429,
      { "Retry-After": String(Math.max(1, Math.ceil(retryAfterMs / 1000))) },
    );
  }

  const username = await getCommunityUsername(user);
  const built = buildSubmissionRecord(parsed.body, username);
  if (built.error) {
    return jsonResponse({ message: built.error }, 400);
  }

  const client = getWriteClient();
  if (!client) {
    return jsonResponse(
      { message: "Sharing is unavailable right now. Please try again shortly." },
      503,
    );
  }

  const { error } = await client.from("community_submissions").insert({
    ...built.record,
    user_id: user.id,
  });
  if (error) {
    console.error("[api/community/submissions] Insert failed:", error.message);
    return jsonResponse(
      { message: "The submission could not be saved. Please try again." },
      503,
    );
  }

  return jsonResponse({ ok: true }, 201);
}
