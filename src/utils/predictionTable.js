import { piCallScore, toFiniteNumber } from "@/utils/format";

const DIFFICULTY_RANK = {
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

export function roiRatioForInstitute(institute) {
  const fees = toFiniteNumber(institute?.fees);
  const stipend = latestAvgStipend(institute) ?? latestMedianStipend(institute);
  if (fees === null || fees <= 0 || stipend === null || stipend <= 0) {
    return null;
  }
  return (stipend * 100000) / fees;
}

/**
 * Combined ranking signal for the prediction explorer default order: half call
 * chance, half normalised ROI (a 2.0x stipend-to-fees ratio scores 100).
 * Missing inputs fall back to 0 for that half instead of producing NaN.
 */
function combinedRoiChanceScore(prediction) {
  const chance = toFiniteNumber(prediction?.chancePercentage);
  const safeChance =
    chance === null ? 0 : Math.min(100, Math.max(0, chance));
  const roi = roiRatioForInstitute(prediction?.institute);
  const roiScore =
    roi === null ? 0 : Math.min(100, Math.max(0, roi * 50));
  return safeChance * 0.5 + roiScore * 0.5;
}

function tierScoreForInstitute(institute) {
  const rawTier = String(institute?.tier ?? "");
  const match = rawTier.match(/tier\s*([0-9]+(?:\.[0-9]+)?)/i);
  if (!match) return 50;
  const tierNumber = Number(match[1]);
  if (!Number.isFinite(tierNumber) || tierNumber <= 0) return 50;
  return Math.max(0, Math.min(100, 100 - (tierNumber - 1) * 40));
}

export function isReachablePrediction(prediction) {
  if (!prediction) return false;
  const requiredGdpi = toFiniteNumber(prediction.requiredGdPiPercentage);
  return !(
    prediction.unreachable ||
    prediction.gdpiStatus === "Unreachable" ||
    prediction.difficultyTier === "Unreachable" ||
    prediction.chanceTier === "Ineligible" ||
    prediction.eligibleForCall === false ||
    (requiredGdpi !== null && requiredGdpi > 100)
  );
}

/**
 * Home-page shortlist score: tier is the primary factor (60%), followed by
 * lower required GD/PI (20%) and higher ROI (20%). Everything is normalised to
 * 0-100 so the components remain comparable.
 */
function homeRankingScore(prediction) {
  const tierScore = tierScoreForInstitute(prediction?.institute);
  const requiredGdpi = toFiniteNumber(prediction?.requiredGdPiPercentage);
  const gdpiScore =
    requiredGdpi === null
      ? prediction?.gdpiStatus === "Already meets cutoff"
        ? 100
        : 0
      : Math.min(100, Math.max(0, 100 - requiredGdpi));
  const roi = roiRatioForInstitute(prediction?.institute);
  const roiScore = roi === null ? 0 : Math.min(100, Math.max(0, roi * 50));
  return tierScore * 0.6 + gdpiScore * 0.2 + roiScore * 0.2;
}

export function compareHomeRanking(left, right) {
  const scoreDifference =
    homeRankingScore(right) - homeRankingScore(left);
  if (scoreDifference !== 0) return scoreDifference;

  const tierDifference =
    tierScoreForInstitute(right?.institute) -
    tierScoreForInstitute(left?.institute);
  if (tierDifference !== 0) return tierDifference;

  const leftGdpi = toFiniteNumber(left?.requiredGdPiPercentage);
  const rightGdpi = toFiniteNumber(right?.requiredGdPiPercentage);
  if (leftGdpi !== null && rightGdpi !== null && leftGdpi !== rightGdpi) {
    return leftGdpi - rightGdpi;
  }

  const leftRoi = roiRatioForInstitute(left?.institute) ?? -1;
  const rightRoi = roiRatioForInstitute(right?.institute) ?? -1;
  if (leftRoi !== rightRoi) return rightRoi - leftRoi;

  const leftStipend = latestAvgStipend(left?.institute) ?? -1;
  const rightStipend = latestAvgStipend(right?.institute) ?? -1;
  return rightStipend - leftStipend;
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
  conversionChance: {
    type: "number",
    get: (item) => item?.conversionChancePercentage,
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
  tier: {
    type: "number",
    get: (item) => {
      const rawTier = String(item?.institute?.tier ?? "");
      const match = rawTier.match(/tier\s*([0-9]+(?:\.[0-9]+)?)/i);
      if (!match) return null;
      const tierNumber = Number(match[1]);
      return Number.isFinite(tierNumber) && tierNumber > 0 ? tierNumber : null;
    },
  },
  roi: {
    type: "number",
    get: (item) => roiRatioForInstitute(item?.institute),
  },
  roiChance: {
    type: "number",
    get: (item) => combinedRoiChanceScore(item),
  },
  cutoff: {
    type: "number",
    get: (item) => item?.targetPiCutoff,
  },
  csCutoff: {
    type: "number",
    get: (item) => item?.targetCsCutoff,
  },
  targetCat: {
    type: "number",
    get: (item) => {
      const percentile = toFiniteNumber(item?.targetPercentile);
      if (percentile !== null) return percentile;
      const scaled = toFiniteNumber(item?.targetScaledScore);
      const expectedPercentile = toFiniteNumber(
        item?.targetPercentileEquivalent,
      );
      if (expectedPercentile !== null) {
        // Raw scores above the top anchor all cap at 99.99 expected percentile;
        // use the raw score as a small tie-breaker so high scores still sort
        // from lower to higher (and reverse cleanly).
        const rawTieBreak =
          scaled === null ? 0 : Math.min(Math.max(scaled, 0), 204) / 1_000_000;
        return expectedPercentile + rawTieBreak;
      }
      return scaled === null ? null : (scaled / 204) * 100;
    },
  },
  targetPercentile: {
    type: "number",
    get: (item) => item?.targetPercentile,
  },
  targetScore: {
    type: "number",
    get: (item) => item?.targetScaledScore,
  },
  targetCutoff: {
    type: "number",
    get: (item) => item?.targetCutoff,
  },
  targetSectional: {
    type: "number",
    get: (item) => item?.targetSectionalMax,
  },
  targetFlag: {
    type: "string",
    get: (item) => item?.targetFlag,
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

