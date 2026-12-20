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
