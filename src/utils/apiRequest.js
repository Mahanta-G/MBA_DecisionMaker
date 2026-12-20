const DEFAULT_MAX_JSON_BYTES = 16 * 1024;

/**
 * Reject browser requests sent from a different origin while still allowing
 * same-origin fetches and non-browser server-to-server calls (no Origin header).
 */
export function isSameOriginRequest(request) {
  const origin = request?.headers?.get("origin");
  if (!origin) return true;

  let originHost;
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return false;
  }

  const hostHeader =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
  const host = hostHeader.split(",")[0].trim().toLowerCase();
  return !host || originHost === host;
}

/**
 * Read a JSON request body with a strict content-type check and byte cap.
 */
export async function readJsonBody(request, maxBytes = DEFAULT_MAX_JSON_BYTES) {
  const contentType = request?.headers?.get("content-type") ?? "";
  if (contentType.split(";")[0].trim().toLowerCase() !== "application/json") {
    return { ok: false, status: 415, error: "unsupported_media_type" };
  }

  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    return { ok: false, status: 413, error: "payload_too_large" };
  }

  let text;
  try {
    text = await request.text();
  } catch {
    return { ok: false, status: 400, error: "invalid_json" };
  }

  if (new TextEncoder().encode(text).length > maxBytes) {
    return { ok: false, status: 413, error: "payload_too_large" };
  }

  try {
    return { ok: true, body: JSON.parse(text) };
  } catch {
    return { ok: false, status: 400, error: "invalid_json" };
  }
}
