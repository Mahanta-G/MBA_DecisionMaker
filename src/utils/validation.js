export const INPUT_LIMITS = Object.freeze({
  usernameMin: 3,
  usernameMax: 30,
  displayName: 60,
  email: 254,
  passwordMin: 6,
  passwordMax: 72,
  donationName: 80,
  donationMessage: 500,
  donationMaxAmount: 100000000,
  communityMessage: 2000,
  submissionText: 5000,
  submissionSource: 1000,
  instituteName: 160,
});

export function validateMaxLength(label, value, max) {
  if (typeof value !== "string") return "";
  const length = value.trim().length;
  if (length <= max) return "";
  return `${label} must be ${max.toLocaleString("en-IN")} characters or fewer.`;
}

export function isSafeHttpUrl(value, maxLength = INPUT_LIMITS.submissionSource) {
  if (typeof value !== "string") return false;
  const text = value.trim();
  if (!text || text.length > maxLength) return false;
  if (/[\s\u0000-\u001f\u007f]/.test(text)) return false;
  try {
    const parsed = new URL(text);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }
    return Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function validateOptionalHttpUrl(
  label,
  value,
  maxLength = INPUT_LIMITS.submissionSource,
) {
  if (typeof value !== "string" || !value.trim()) return "";
  if (value.trim().length > maxLength) {
    return `${label} must be ${maxLength.toLocaleString("en-IN")} characters or fewer.`;
  }
  if (!isSafeHttpUrl(value, maxLength)) {
    return `${label} must be a valid http:// or https:// web address.`;
  }
  return "";
}

export function validateRange(label, value, { min, max } = {}) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return "";
  if (typeof min === "number" && parsed < min) {
    return `${label} must be at least ${min}.`;
  }
  if (typeof max === "number" && parsed > max) {
    return `${label} must be at most ${max.toLocaleString("en-IN")}.`;
  }
  return "";
}
