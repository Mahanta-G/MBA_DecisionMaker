import { formatCurrency, formatInteger } from "@/utils/format";

const isPresent = (value) =>
  value !== null && value !== undefined && value !== "";

export const toNumberOrNull = (value) => {
  if (!isPresent(value)) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export const toTextOrNull = (value) => {
  if (!isPresent(value)) return null;
  const text = String(value).trim();
  return text || null;
};

export const RANKING_ANNOUNCEMENT =
  "Any important information I receive from you all and need to be out there for others to know I'll add them here—so just put the message in the contribution page using the message option :p ...";

export function formatDateTime(value) {
  if (!isPresent(value)) return "N/A";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "N/A";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function toTimestamp(value) {
  if (!isPresent(value)) return 0;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function firstText(...values) {
  for (const value of values) {
    const text = toTextOrNull(value);
    if (text) return text;
  }
  return "";
}

function parseExtraDetails(row) {
  const raw = row?.extra_details;
  if (raw && typeof raw === "object" && !Array.isArray(raw)) return raw;
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? parsed
        : {};
    } catch {
      return {};
    }
  }
  return {};
}

export const CONTRIBUTION_FIELDS = [
  "fees",
  "intake",
  "intake_diversity",
  "placement_percentage_2022",
  "avg_stipend_2022",
  "median_stipend_2022",
  "placement_percentage_2023",
  "avg_stipend_2023",
  "median_stipend_2023",
  "placement_percentage_2024",
  "avg_stipend_2024",
  "median_stipend_2024",
  "placement_percentage_2025",
  "avg_stipend_2025",
  "median_stipend_2025",
  "cat_cutoff_percentile",
  "composite_cutoff",
  "weightage_notes",
  "slab_notes",
  "diversity_notes",
  "interview_questions",
  "notes",
  "source",
];

export function buildDonationRankings(rows) {
  const map = new Map();
  (Array.isArray(rows) ? rows : []).forEach((row) => {
    const name = toTextOrNull(row?.donor_name) ?? "Anonymous";
    const key = name.toLowerCase();
    const parsedAmount = Number(row?.amount ?? 0);
    const amount = Number.isFinite(parsedAmount) ? parsedAmount : 0;
    const submittedAt = row?.submitted_at ?? null;
    const message = toTextOrNull(row?.message);

    let entry = map.get(key);
    if (!entry) {
      entry = {
        name,
        amount: 0,
        hasAmount: true,
        donationCount: 0,
        message: "",
        messageAt: null,
        submittedAt,
      };
      map.set(key, entry);
    }

    entry.donationCount += 1;
    entry.amount += amount;
    if (
      message &&
      (!entry.message ||
        toTimestamp(submittedAt) >= toTimestamp(entry.messageAt))
    ) {
      entry.message = message;
      entry.messageAt = submittedAt;
    }
    if (toTimestamp(submittedAt) > toTimestamp(entry.submittedAt)) {
      entry.submittedAt = submittedAt;
    }
  });

  return [...map.values()]
    .map((entry) => ({
      ...entry,
      message: entry.message || "—",
    }))
    .sort(
      (left, right) =>
        right.amount - left.amount ||
        right.donationCount - left.donationCount ||
        toTimestamp(right.submittedAt) - toTimestamp(left.submittedAt),
    );
}

function hasContentValue(value) {
  if (value === null || value === undefined) return false;
  if (typeof value === "string") return value.trim() !== "";
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "object") return Object.keys(value).length > 0;
  return true;
}

function countNonEmptyContributionFields(row, extra) {
  const fields = new Set();
  CONTRIBUTION_FIELDS.forEach((field) => {
    if (hasContentValue(row?.[field])) fields.add(field);
  });
  if (hasContentValue(row?.institute_name)) fields.add("institute_name");

  Object.entries(extra).forEach(([key, value]) => {
    if (
      [
        "username",
        "display_name",
        "contributions",
        "contribution_amount",
        "contributionAmount",
      ].includes(key)
    ) {
      return;
    }
    if (hasContentValue(value)) fields.add(key);
  });

  return fields.size;
}

export function buildContributionRankings(rows) {
  const map = new Map();
  (Array.isArray(rows) ? rows : []).forEach((row) => {
    const extra = parseExtraDetails(row);
    const username =
      firstText(extra.username, extra.display_name, row?.submitter_email) ||
      "Contributor";
    const key = username.toLowerCase();
    const fallbackCount = countNonEmptyContributionFields(row, extra);
    const date = row?.updated_at ?? row?.created_at ?? null;
    const contribution =
      firstText(extra.contributions, row?.notes, row?.institute_name) ||
      "Community Entry";
    const explicitAmount = toNumberOrNull(
      extra.contribution_amount ??
        extra.contributionAmount ??
        row?.contribution_amount,
    );
    const contributionAmount =
      explicitAmount !== null && explicitAmount >= 0
        ? explicitAmount
        : fallbackCount > 0
          ? fallbackCount
          : 1;

    let entry = map.get(key);
    if (!entry) {
      entry = {
        username,
        entryCount: 0,
        detailCount: 0,
        contributionAmount: 0,
        contributions: new Set(),
        hasPlaceholderContribution: false,
        latestDate: date,
        institutes: new Set(),
        sources: new Set(),
      };
      map.set(key, entry);
    }

    entry.entryCount += 1;
    entry.detailCount += fallbackCount;
    entry.contributionAmount += contributionAmount;
    if (contribution && contribution !== "Community Entry") {
      entry.contributions.add(contribution);
    } else {
      entry.hasPlaceholderContribution = true;
    }
    if (toTimestamp(date) > toTimestamp(entry.latestDate)) {
      entry.latestDate = date;
    }
    const institute = toTextOrNull(row?.institute_name);
    if (institute) entry.institutes.add(institute);
    const source = toTextOrNull(row?.source);
    if (source) entry.sources.add(source);
  });

  return [...map.values()]
    .map((entry) => {
      const contributions = [...entry.contributions];
      return {
        username: entry.username,
        submitter: entry.username,
        entryCount: entry.entryCount,
        detailCount: entry.detailCount,
        contributionAmount: entry.contributionAmount,
        contributions: contributions.length
          ? contributions.join(" · ")
          : "Community Entry",
        institutes: [...entry.institutes],
        sources: [...entry.sources],
      };
    })
    .sort(
      (left, right) =>
        right.contributionAmount - left.contributionAmount ||
        right.entryCount - left.entryCount ||
        toTimestamp(right.latestDate) - toTimestamp(left.latestDate),
    );
}

export function buildCommunityMessages(rows) {
  return (Array.isArray(rows) ? rows : [])
    .map((row) => {
      const username = toTextOrNull(row?.username) ?? "Aspirant";
      const displayName = toTextOrNull(row?.display_name);
      return {
        id: row?.id,
        author: displayName || username,
        username,
        message: toTextOrNull(row?.message) ?? "",
        createdAt: row?.created_at ?? null,
      };
    })
    .filter((row) => row.message)
    .sort((left, right) => toTimestamp(right.createdAt) - toTimestamp(left.createdAt));
}

export function formatDonationAmount(hasAmount, amount) {
  void hasAmount;
  const parsed = Number(amount ?? 0);
  return formatCurrency(Number.isFinite(parsed) ? parsed : 0);
}

export function formatContributionCount(count) {
  return formatInteger(count);
}
