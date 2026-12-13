import {
  displayText,
  formatCurrency,
  formatInteger,
  formatLpa,
  formatNumber,
  formatPercent,
  toFiniteNumber,
} from "@/utils/format";
import { latestAvgStipend, latestMedianStipend } from "@/utils/predictionTable";

export const COMPARISON_YEARS = [2022, 2023, 2024, 2025];

export const COMPARISON_METRICS = {
  placement_trend: {
    label: "Placement percentage",
    shortLabel: "Placement %",
    kind: "multi",
    key: "placement_percentage",
    isPercent: true,
    unit: "%",
    format: formatPercent,
    supportsLine: true,
    reason: "",
  },
  avg_stipend_trend: {
    label: "Average stipend",
    shortLabel: "Avg stipend",
    kind: "multi",
    key: "avg_stipend",
    isPercent: false,
    unit: " LPA",
    format: formatLpa,
    supportsLine: true,
    reason: "",
  },
  median_stipend_trend: {
    label: "Median stipend",
    shortLabel: "Median stipend",
    kind: "multi",
    key: "median_stipend",
    isPercent: false,
    unit: " LPA",
    format: formatLpa,
    supportsLine: true,
    reason: "",
  },
  fees: {
    label: "Fees",
    kind: "single",
    format: formatCurrency,
    supportsLine: false,
    reason: "Fees is a single value per institute, so a multi-year line chart is not meaningful.",
  },
  intake: {
    label: "Intake",
    kind: "single",
    format: formatInteger,
    supportsLine: false,
    reason: "Intake is a single value per institute, so a multi-year line chart is not meaningful.",
  },
  intake_diversity: {
    label: "Intake diversity",
    kind: "single",
    format: formatPercent,
    supportsLine: false,
    reason: "Intake diversity is a single value per institute, so a multi-year line chart is not meaningful.",
  },
  pi_score: {
    label: "PI score",
    kind: "single",
    format: formatNumber,
    supportsLine: false,
    reason: "PI score is a single composite value, not a multi-year series.",
  },
  pi_cutoff: {
    label: "PI call cutoff",
    kind: "single",
    format: formatNumber,
    supportsLine: false,
    reason: "PI cutoff is a single threshold, not a multi-year series.",
  },
  pre_gdpi_cs: {
    label: "Pre-GD/PI composite",
    kind: "single",
    format: formatNumber,
    supportsLine: false,
    reason: "Pre-GD/PI composite is a single stage score, not a multi-year series.",
  },
  cs_cutoff: {
    label: "Final CS cutoff",
    kind: "single",
    format: formatNumber,
    supportsLine: false,
    reason: "Final CS cutoff is a single threshold, not a multi-year series.",
  },
  gdpi_required: {
    label: "GD/PI required",
    kind: "single",
    format: formatPercent,
    supportsLine: false,
    reason: "GD/PI required is a single stage requirement, not a multi-year series.",
  },
  call_chance: {
    label: "Call chance",
    kind: "single",
    format: formatPercent,
    supportsLine: false,
    reason: "Call chance is a single model output, not a multi-year series.",
  },
};

const formatRoi = (value) => {
  const parsed = toFiniteNumber(value);
  return parsed === null ? "N/A" : `${formatNumber(parsed, 2)}×`;
};

export const COMPARISON_TABLE_METRICS = {
  ...COMPARISON_METRICS,
  roi: {
    label: "ROI",
    shortLabel: "ROI",
    kind: "single",
    format: formatRoi,
    supportsLine: false,
    tableOnly: true,
    reason: "ROI is a table-only ratio, not a chartable multi-year series.",
  },
  difficulty: {
    label: "Difficulty tier",
    shortLabel: "Difficulty",
    kind: "single",
    format: displayText,
    supportsLine: false,
    tableOnly: true,
    reason: "Difficulty is a categorical tier, not a chartable numeric series.",
  },
};

export function metricValue(institute, prediction, metricKey) {
  switch (metricKey) {
    case "fees":
      return toFiniteNumber(institute?.fees);
    case "intake":
      return toFiniteNumber(institute?.intake);
    case "intake_diversity":
      return toFiniteNumber(institute?.intake_diversity);
    case "pi_score":
      return toFiniteNumber(prediction?.calculatedPiScore);
    case "pi_cutoff":
      return toFiniteNumber(prediction?.targetPiCutoff);
    case "pre_gdpi_cs":
      return toFiniteNumber(prediction?.calculatedCsScore);
    case "cs_cutoff":
      return toFiniteNumber(prediction?.targetCsCutoff);
    case "gdpi_required":
      return toFiniteNumber(prediction?.requiredGdPiPercentage);
    case "call_chance":
      return toFiniteNumber(prediction?.chancePercentage);
    default:
      return null;
  }
}

export function seededRandom(seed) {
  let value = Math.max(1, Math.floor(Number(seed) || 1)) % 2147483647;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

export function shuffleWithSeed(items, seed) {
  const list = Array.isArray(items) ? [...items] : [];
  const random = seededRandom(seed);
  for (let index = list.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [list[index], list[swapIndex]] = [list[swapIndex], list[index]];
  }
  return list;
}

export function randomInstituteIds(institutes, count, seed) {
  const shuffled = shuffleWithSeed(institutes, seed);
  return shuffled.slice(0, Math.max(0, count)).map((item) => String(item.institute_id));
}

export function randomInstituteSets(institutes, setCount, setSize, seed) {
  const shuffled = shuffleWithSeed(institutes, seed);
  if (!shuffled.length) return [];
  return Array.from({ length: Math.max(0, setCount) }, (_, setIndex) => {
    const ids = [];
    for (let slot = 0; slot < setSize; slot += 1) {
      const item = shuffled[(setIndex * setSize + slot) % shuffled.length];
      const id = String(item.institute_id);
      if (!ids.includes(id)) ids.push(id);
    }
    return ids;
  });
}

export function roiForInstitute(institute) {
  const fees = toFiniteNumber(institute?.fees);
  const average = latestAvgStipend(institute);
  const median = latestMedianStipend(institute);
  const stipend = average ?? median;
  const stipendSource =
    average !== null ? "Average stipend" : median !== null ? "Median stipend" : null;

  if (
    fees === null ||
    fees <= 0 ||
    stipend === null ||
    stipend <= 0 ||
    !stipendSource
  ) {
    return {
      ratio: null,
      fees,
      stipend,
      stipendSource,
      formula: "ROI needs a non-zero fee and stipend value.",
    };
  }

  return {
    ratio: (stipend * 100000) / fees,
    fees,
    stipend,
    stipendSource,
    formula: `${stipendSource} (₹${formatNumber(stipend, 2)} LPA) ÷ total fees (₹${formatInteger(fees)})`,
  };
}

export function intakeDiversitySlices(institute) {
  const total = toFiniteNumber(institute?.intake);
  const diversity = toFiniteNumber(institute?.intake_diversity);

  if (total === null || total <= 0 || diversity === null || diversity <= 0) {
    return null;
  }

  const diverseCountRaw =
    diversity <= 100 ? (total * diversity) / 100 : diversity;
  const diverseCount = Math.min(Math.max(diverseCountRaw, 0), total);
  const remainingCount = Math.max(0, total - diverseCount);
  const diversePercent = (diverseCount / total) * 100;

  return {
    total,
    diverseCount: Math.round(diverseCount),
    remainingCount: Math.round(remainingCount),
    diversePercent,
    remainingPercent: 100 - diversePercent,
    slices: [
      {
        label: "Diverse / non-male",
        value: diverseCount,
        count: Math.round(diverseCount),
        percent: diversePercent,
        color: "#4f46e5",
      },
      {
        label: "Remaining intake",
        value: remainingCount,
        count: Math.round(remainingCount),
        percent: 100 - diversePercent,
        color: "#cbd5e1",
      },
    ],
  };
}
