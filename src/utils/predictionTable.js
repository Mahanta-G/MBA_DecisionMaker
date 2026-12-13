import { piCallScore, toFiniteNumber } from "@/utils/format";

export const DIFFICULTY_RANK = {
  Toddler: 0,
  Easy: 1,
  Normal: 2,
  Hard: 3,
  Hell: 4,
  Unreachable: 5,
};

export function latestAvgStipend(institute) {
  for (const year of [2025, 2024, 2023, 2022]) {
    const value = toFiniteNumber(institute?.[`avg_stipend_${year}`]);
    if (value !== null) return value;
  }
  return null;
}

export function latestMedianStipend(institute) {
  for (const year of [2025, 2024, 2023, 2022]) {
    const value = toFiniteNumber(institute?.[`median_stipend_${year}`]);
    if (value !== null) return value;
  }
  return null;
}

const SORT_ACCESSORS = {
  institute: {
    type: "string",
    get: (item) => item?.institute?.institute_name,
  },
  chance: {
    type: "number",
    get: (item) => item?.chancePercentage,
  },
  sectionals: {
    type: "number",
    get: (item) => (item?.clearedSectionals ? 1 : 0),
  },
  piCall: {
    type: "number",
    get: (item) => piCallScore(item),
  },
  gdpi: {
    type: "number",
    get: (item) => item?.requiredGdPiPercentage,
  },
  difficulty: {
    type: "number",
    get: (item) => DIFFICULTY_RANK[item?.difficultyTier] ?? null,
  },
  fees: {
    type: "number",
    get: (item) => item?.institute?.fees,
  },
  placement: {
    type: "number",
    get: (item) => latestAvgStipend(item?.institute),
  },
  cutoff: {
    type: "number",
    get: (item) => item?.targetPiCutoff,
  },
  csCutoff: {
    type: "number",
    get: (item) => item?.targetCsCutoff,
  },
};

function compareNullableNumbers(left, right, direction = "asc") {
  if (left === null && right === null) return 0;
  if (left === null) return 1;
  if (right === null) return -1;
  return direction === "asc" ? left - right : right - left;
}

function compareText(left, right, direction = "asc") {
  const leftText = String(left ?? "").trim();
  const rightText = String(right ?? "").trim();
  if (!leftText && !rightText) return 0;
  if (!leftText) return 1;
  if (!rightText) return -1;
  const result = leftText.localeCompare(rightText, undefined, {
    sensitivity: "base",
  });
  return direction === "asc" ? result : -result;
}

/**
 * Header-driven table sorting. Text columns use case-insensitive
 * localeCompare; numeric columns use numeric comparison. Null/NaN/empty
 * values are always placed at the bottom.
 */
export function sortPredictionsByColumn(items, key, direction = "asc") {
  const accessor = SORT_ACCESSORS[key];
  if (!accessor) return Array.isArray(items) ? [...items] : [];
  const list = Array.isArray(items) ? [...items] : [];
  const safeDirection = direction === "desc" ? "desc" : "asc";

  return list.sort((left, right) => {
    const leftValue = accessor.get(left);
    const rightValue = accessor.get(right);
    if (accessor.type === "string") {
      return compareText(leftValue, rightValue, safeDirection);
    }
    return compareNullableNumbers(
      toFiniteNumber(leftValue),
      toFiniteNumber(rightValue),
      safeDirection,
    );
  });
}
