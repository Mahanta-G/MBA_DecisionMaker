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
    label: "Total fees",
    shortLabel: "Fees",
    kind: "single",
    format: formatCurrency,
    supportsLine: false,
    reason: "Fees is one value per college, so a multi-year line does not make sense.",
  },
  intake: {
    label: "Total seats",
    shortLabel: "Seats",
    kind: "single",
    format: formatInteger,
    supportsLine: false,
    reason: "Total seats is one value per college, so a multi-year line does not make sense.",
  },
  intake_diversity: {
    label: "Diversity intake (%)",
    shortLabel: "Diversity %",
    kind: "single",
    format: formatPercent,
    supportsLine: false,
    reason: "Diversity intake is one value per college, so a multi-year line does not make sense.",
  },
  pi_score: {
    label: "CAT score used for the call",
    shortLabel: "CAT score",
    kind: "single",
    format: formatNumber,
    supportsLine: false,
    reason: "This is a single score, not a multi-year trend.",
  },
  pi_cutoff: {
    label: "CAT call cutoff",
    shortLabel: "Call cutoff",
    kind: "single",
    format: formatNumber,
    supportsLine: false,
    reason: "This is one cutoff value, not a multi-year trend.",
  },
  pre_gdpi_cs: {
    label: "Score before GD/PI",
    shortLabel: "Pre-GD/PI score",
    kind: "single",
    format: formatNumber,
    supportsLine: false,
    reason: "This is a single score for one stage, not a multi-year trend.",
  },
  cs_cutoff: {
    label: "Final cutoff score",
    shortLabel: "Final cutoff",
    kind: "single",
    format: formatNumber,
    supportsLine: false,
    reason: "This is one cutoff value, not a multi-year trend.",
  },
  gdpi_required: {
    label: "GD/PI score needed",
    shortLabel: "GD/PI needed",
    kind: "single",
    format: formatPercent,
    supportsLine: false,
    reason: "This is one requirement for one stage, not a multi-year trend.",
  },
  call_chance: {
    label: "Chance of a call",
    shortLabel: "Call chance",
    kind: "single",
    format: formatPercent,
    supportsLine: false,
    reason: "Call chance is one estimate, not a multi-year trend.",
  },
};

const formatRoi = (value) => {
  const parsed = toFiniteNumber(value);
  return parsed === null ? "N/A" : `${formatNumber(parsed, 2)}×`;
};

export const COMPARISON_TABLE_METRICS = {
  ...COMPARISON_METRICS,
  roi: {
    label: "Return on investment",
    shortLabel: "ROI",
    kind: "single",
    format: formatRoi,
    supportsLine: false,
    tableOnly: true,
    reason: "Return on investment is shown in the table only, not across years.",
  },
  difficulty: {
    label: "Difficulty level",
    shortLabel: "Difficulty",
    kind: "single",
    format: displayText,
    supportsLine: false,
    tableOnly: true,
    reason: "Difficulty is a category, not a number to plot across years.",
  },
};

export const COMPARISON_TABLE_METRIC_KEYS = Object.keys(COMPARISON_TABLE_METRICS);
export const COMPARISON_CHART_METRIC_KEYS = Object.keys(COMPARISON_METRICS);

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

function seededRandom(seed) {
  let value = Math.max(1, Math.floor(Number(seed) || 1)) % 2147483647;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

function shuffleWithSeed(items, seed) {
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
      formula: "Return on investment needs a fee and stipend value greater than zero.",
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
        color: "#0c6b63",
      },
      {
        label: "Remaining intake",
        value: remainingCount,
        count: Math.round(remainingCount),
        percent: 100 - diversePercent,
        color: "var(--chart-bar-empty)",
      },
    ],
  };
}
