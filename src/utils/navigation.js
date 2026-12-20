export function sanitizeNextPath(requestedPath, fallback = null) {
  if (typeof requestedPath !== "string") return fallback;
  const candidate = requestedPath.trim();
  if (!candidate || candidate.length > 512) return fallback;
  if (
    !candidate.startsWith("/") ||
    candidate.startsWith("//") ||
    candidate.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(candidate)
  ) {
    return fallback;
  }
  try {
    const origin = "http://localhost";
    const resolved = new URL(candidate, origin);
    if (resolved.origin !== origin) return fallback;
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return fallback;
  }
}
