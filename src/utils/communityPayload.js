import { INPUT_LIMITS, isSafeHttpUrl } from "@/utils/validation";

export const SUBMISSION_NUMBER_FIELDS = Object.freeze([
  "institute_id",
  "data_year",
  "fees",
  "intake",
  "intake_diversity",
  ...["2022", "2023", "2024", "2025"].flatMap((year) => [
    `placement_percentage_${year}`,
    `avg_stipend_${year}`,
    `median_stipend_${year}`,
  ]),
  "cat_cutoff_percentile",
  "composite_cutoff",
]);

export const SUBMISSION_TEXT_FIELDS = Object.freeze({
  display_name: INPUT_LIMITS.displayName,
  institute_name: INPUT_LIMITS.instituteName,
  category: 16,
  weightage_notes: INPUT_LIMITS.submissionText,
  slab_notes: INPUT_LIMITS.submissionText,
  diversity_notes: INPUT_LIMITS.submissionText,
  interview_questions: INPUT_LIMITS.submissionText,
  notes: INPUT_LIMITS.submissionText,
});

const ALLOWED_CATEGORIES = new Set(["", "GEN", "OBC", "EWS", "SC", "ST", "PWD"]);

const REQUIRED_DATA_FIELDS = Object.freeze([
  "fees",
  "intake",
  "intake_diversity",
  ...["2022", "2023", "2024", "2025"].flatMap((year) => [
    `placement_percentage_${year}`,
    `avg_stipend_${year}`,
    `median_stipend_${year}`,
  ]),
  "cat_cutoff_percentile",
  "composite_cutoff",
  "weightage_notes",
  "slab_notes",
  "diversity_notes",
  "interview_questions",
  "notes",
  "source",
]);

function cleanText(value) {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text || null;
}

function cleanNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

export function buildSubmissionRecord(body, username) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Invalid submission." };
  }

  const record = {};
  for (const [field, maxLength] of Object.entries(SUBMISSION_TEXT_FIELDS)) {
    const value = cleanText(body[field]);
    if (value && value.length > maxLength) {
      return { error: `${field.replaceAll("_", " ")} is too long.` };
    }
    record[field] = value;
  }

  if (!ALLOWED_CATEGORIES.has((record.category ?? "").toUpperCase())) {
    return { error: "Choose a valid category." };
  }
  record.category = record.category ? record.category.toUpperCase() : null;

  for (const field of SUBMISSION_NUMBER_FIELDS) {
    const value = cleanNumber(body[field]);
    if (value === undefined) {
      return { error: `${field.replaceAll("_", " ")} must be a number.` };
    }
    record[field] = value;
  }

  const source = cleanText(body.source);
  if (source) {
    if (!isSafeHttpUrl(source)) {
      return { error: "Source link must be a valid http:// or https:// web address." };
    }
  }
  record.source = source;

  const hasData = REQUIRED_DATA_FIELDS.some(
    (field) =>
      record[field] !== null &&
      record[field] !== undefined &&
      record[field] !== "",
  );
  if (!hasData) {
    return { error: "Add at least one metric, note, or source before submitting." };
  }

  if (
    record.institute_id !== null &&
    (!Number.isInteger(record.institute_id) || record.institute_id <= 0)
  ) {
    return { error: "Choose a valid institute." };
  }
  if (
    record.data_year !== null &&
    (!Number.isInteger(record.data_year) ||
      record.data_year < 2000 ||
      record.data_year > 2100)
  ) {
    return { error: "Enter a valid data year." };
  }

  return {
    record: {
      ...record,
      username: username || null,
      status: "pending",
      review_flag: false,
    },
  };
}

export function buildMessageRecord(body, username) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Invalid message." };
  }
  const message = cleanText(body.message);
  if (!message) return { error: "Write a message before sending it to the board." };
  if (message.length > INPUT_LIMITS.communityMessage) {
    return { error: "Message must be 2,000 characters or fewer." };
  }
  const displayName = cleanText(body.display_name);
  if (displayName && displayName.length > INPUT_LIMITS.displayName) {
    return { error: "Display name must be 60 characters or fewer." };
  }
  return {
    record: {
      username: username || "Aspirant",
      display_name: displayName,
      message,
      show_on_website: false,
    },
  };
}
