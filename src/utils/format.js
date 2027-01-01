const isPresent = (value) => value !== null && value !== undefined && value !== "";

export function toFiniteNumber(value) {
  if (!isPresent(value)) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatNumber(value, digits = 2) {
  const parsed = toFiniteNumber(value);
  if (parsed === null) return "N/A";
  return parsed.toLocaleString("en-IN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatInteger(value) {
  const parsed = toFiniteNumber(value);
  if (parsed === null) return "N/A";
  return parsed.toLocaleString("en-IN", { maximumFractionDigits: 0 });
}

export function formatCompactNumber(value, digits = 1) {
  const parsed = toFiniteNumber(value);
  if (parsed === null) return "N/A";
  return parsed.toLocaleString("en-IN", { maximumFractionDigits: digits });
}

export function formatPercent(value, digits = 1) {
  const parsed = toFiniteNumber(value);
  if (parsed === null) return "N/A";
  return `${formatNumber(parsed, digits)}%`;
}

export function formatLpa(value, digits = 1) {
  const parsed = toFiniteNumber(value);
  if (parsed === null) return "N/A";
  return `₹${formatNumber(parsed, digits)} LPA`;
}

export function formatCurrency(value) {
  const parsed = toFiniteNumber(value);
  if (parsed === null) return "N/A";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(parsed);
}

export function displayText(value, fallback = "N/A") {
  if (!isPresent(value)) return fallback;
  return String(value);
}

export function clampPercent(value) {
  const parsed = toFiniteNumber(value);
  if (parsed === null) return 0;
  return Math.min(100, Math.max(0, parsed));
}

export function piCallLabel(result) {
  return result?.targetPiCutoffType === "percentile" ? "CAT percentile" : "CAT score";
}

export function currentScoreLabel(result) {
  return result?.targetPiCutoffType === "percentile"
    ? "Current percentile"
    : "Current score";
}

export function piCallScore(result) {
  return result?.targetPiCutoffType === "percentile"
    ? result?.piScoreForCutoff
    : result?.calculatedPiScore;
}
