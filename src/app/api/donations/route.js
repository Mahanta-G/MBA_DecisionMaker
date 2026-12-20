import { isSameOriginRequest, readJsonBody } from "@/utils/apiRequest";
import { consumeRateLimit, getClientIp } from "@/utils/serverRateLimit";
import { getWriteClient } from "@/utils/serverSupabase";
import { INPUT_LIMITS } from "@/utils/validation";

const DONATION_WINDOW_MS = 10 * 60 * 1000;
const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return Response.json(body, {
    status,
    headers: { ...NO_STORE_HEADERS, ...extraHeaders },
  });
}

export async function POST(request) {
  if (!isSameOriginRequest(request)) {
    return jsonResponse({ message: "Invalid donation request." }, 403);
  }

  const parsed = await readJsonBody(request, 8 * 1024);
  if (!parsed.ok) {
    return jsonResponse(
      {
        message:
          parsed.status === 413
            ? "Donation request is too large."
            : "Invalid donation request.",
      },
      parsed.status,
    );
  }
  const body = parsed.body;

  const donorName =
    typeof body?.donorName === "string" ? body.donorName.trim() : "";
  if (!donorName) {
    return jsonResponse(
      { message: "Enter the name to display with this donation." },
      400,
    );
  }
  if (donorName.length > INPUT_LIMITS.donationName) {
    return jsonResponse(
      {
        message: `Name must be ${INPUT_LIMITS.donationName} characters or fewer.`,
      },
      400,
    );
  }

  let message = "";
  if (body?.message !== undefined && body?.message !== null) {
    if (typeof body.message !== "string") {
      return jsonResponse({ message: "Message must be text." }, 400);
    }
    message = body.message.trim();
  }
  if (message.length > INPUT_LIMITS.donationMessage) {
    return jsonResponse(
      {
        message: `Message must be ${INPUT_LIMITS.donationMessage} characters or fewer.`,
      },
      400,
    );
  }

  const rawAmount =
    typeof body?.amount === "number" ? body.amount : Number(body?.amount);
  if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
    return jsonResponse(
      { message: "Enter a donation amount greater than 0." },
      400,
    );
  }
  if (rawAmount > INPUT_LIMITS.donationMaxAmount) {
    return jsonResponse(
      {
        message: `Donation amount must be at most ${INPUT_LIMITS.donationMaxAmount.toLocaleString("en-IN")}.`,
      },
      400,
    );
  }
  const amount = Math.round(rawAmount * 100) / 100;
  if (amount <= 0) {
    return jsonResponse(
      { message: "Enter a donation amount greater than 0." },
      400,
    );
  }

  const ipLimit = consumeRateLimit(`donation:ip:${getClientIp(request)}`, {
    limit: 3,
    windowMs: DONATION_WINDOW_MS,
  });
  if (!ipLimit.allowed) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil(ipLimit.retryAfterMs / 1000),
    );
    return jsonResponse(
      {
        message:
          "Too many donation submissions. Please wait a few minutes and try again.",
        retryAfterSeconds,
      },
      429,
      { "Retry-After": String(retryAfterSeconds) },
    );
  }

  const client = getWriteClient();
  if (!client) {
    return jsonResponse(
      {
        message:
          "Online data services are unavailable, so donations cannot be recorded right now.",
      },
      503,
    );
  }

  const { error } = await client.from("donations").insert({
    donor_name: donorName,
    amount,
    message: message || null,
    show_on_website: false,
    submitted_at: new Date().toISOString(),
  });

  if (error) {
    console.error("[api/donations] Insert failed:", error.message);
    return jsonResponse(
      { message: "The donation could not be recorded. Please try again." },
      503,
    );
  }

  return jsonResponse({ ok: true }, 201);
}
