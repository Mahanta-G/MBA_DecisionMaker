const TOTAL_CAT_MAX_MARKS = 204;
const BORDERLINE_CALL_CUTOFF_BAND = 3;

const LEVELS = ["10th", "12th", "grad"];
const LEVEL_LABELS = {
  "10th": "Class 10",
  "12th": "Class 12",
  grad: "Graduation",
};
const COMPONENT_LABELS = {
  cat: "CAT score",
  varc: "VARC",
  dilr: "DILR",
  qa: "QA",
  "10th": "Class 10",
  "12th": "Class 12",
  grad: "Graduation",
  appRating: "Application rating",
  pgProf: "PG & professional",
  prePi: "Pre-PI composite",
  workEx: "Work experience",
  gdpi: "GD/PI",
};
const DIFFICULTY_ORDER = {
  Toddler: 0,
  Easy: 1,
  Normal: 2,
  Hard: 3,
  Hell: 4,
  Unreachable: 5,
};

const isPresent = (value) => value !== null && value !== undefined && value !== "";

const number = (value, fallback = 0) => {
  if (!isPresent(value)) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const finiteNumber = (value) => {
  if (!isPresent(value)) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const clamp = (value, minimum, maximum) =>
  Math.min(maximum, Math.max(minimum, value));

/**
 * Expected CAT scaled score vs percentile anchors (2026 trend reference).
 * Scores between anchors are interpolated so raw-score targets map to the
 * same difficulty bands as percentile targets.
 */
const EXPECTED_SCORE_PERCENTILE_TABLE = [
  { score: 0, percentile: 0 },
  { score: 38, percentile: 80 },
  { score: 44.2, percentile: 85 },
  { score: 51.5, percentile: 90 },
  { score: 62.3, percentile: 95 },
  { score: 76, percentile: 98 },
  { score: 84.8, percentile: 99 },
  { score: 93, percentile: 99.5 },
  { score: 111.48, percentile: 99.9 },
  { score: 132.79, percentile: 99.99 },
];

export function catScoreToExpectedPercentile(score) {
  const value = finiteNumber(score);
  if (value === null) return null;
  if (value <= 0) return 0;
  const last =
    EXPECTED_SCORE_PERCENTILE_TABLE[EXPECTED_SCORE_PERCENTILE_TABLE.length - 1];
  if (value >= last.score) return last.percentile;

  for (let index = 1; index < EXPECTED_SCORE_PERCENTILE_TABLE.length; index += 1) {
    const previous = EXPECTED_SCORE_PERCENTILE_TABLE[index - 1];
    const next = EXPECTED_SCORE_PERCENTILE_TABLE[index];
    if (value <= next.score) {
      const span = next.score - previous.score;
      if (span <= 0) return next.percentile;
      const ratio = (value - previous.score) / span;
      return (
        previous.percentile + ratio * (next.percentile - previous.percentile)
      );
    }
  }
  return last.percentile;
}

const normalizeText = (value) =>
  String(value ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");

const normalizeCategory = (value) => {
  const normalized = String(value ?? "").trim().toUpperCase();
  return normalized || "GEN";
};

const normalizeLevel = (value) => {
  const normalized = normalizeText(value);
  if (["10", "10th", "class10", "x", "matric", "matriculation"].includes(normalized)) {
    return "10th";
  }
  if (["12", "12th", "class12", "xii", "intermediate", "hsc"].includes(normalized)) {
    return "12th";
  }
  if (
    ["grad", "graduation", "graduate", "bachelor", "bachelors", "degree", "ug"].includes(
      normalized,
    )
  ) {
    return "grad";
  }
  return null;
};

const hasFlag = (value) => value === true || value === 1 || value === "1" || value === "yes";

const isNonMale = (gender) =>
  ["nonmale", "female", "woman", "women", "nonbinary", "other"].includes(
    normalizeText(gender),
  );

const rows = (bundle, camelKey, tableKey) => {
  const value = bundle?.[camelKey] ?? bundle?.[tableKey];
  if (Array.isArray(value)) return value;
  return value && typeof value === "object" ? [value] : [];
};

const matchingRows = (list, instituteId) =>
  isPresent(instituteId)
    ? list.filter(
        (row) =>
          isPresent(row?.institute_id) &&
          String(row.institute_id) === String(instituteId),
      )
    : [];

const baseProfileCategory = (profile) => {
  const category = normalizeCategory(profile?.category);
  return category === "PWD" ? "GEN" : category;
};

const isPwdProfile = (profile) =>
  hasFlag(profile?.is_pwd) || normalizeCategory(profile?.category) === "PWD";

const SECTIONAL_KEYS = [
  "min_varc",
  "min_qa",
  "min_dilr",
  "min_10",
  "min_12",
  "min_grad",
];

const hasUsableCutoffRow = (list, instituteId, category, valueKey) =>
  matchingRows(list, instituteId).some(
    (row) =>
      normalizeCategory(row?.category) === category &&
      isPresent(row?.[valueKey]) &&
      Number.isFinite(Number(row[valueKey])),
  );

const hasUsableSectionalRow = (list, instituteId, category) =>
  matchingRows(list, instituteId).some(
    (row) =>
      normalizeCategory(row?.category) === category &&
      SECTIONAL_KEYS.some(
        (key) =>
          isPresent(row?.[key]) && Number.isFinite(Number(row[key])),
      ),
  );

const resolveCutoffCategory = (list, instituteId, profile, valueKey) => {
  const category = baseProfileCategory(profile);
  if (!isPwdProfile(profile)) {
    return { category, pwdFallback: false };
  }
  if (hasUsableCutoffRow(list, instituteId, "PWD", valueKey)) {
    return { category: "PWD", pwdFallback: false };
  }
  return { category, pwdFallback: true };
};

const resolveSectionalCategory = (list, instituteId, profile) => {
  const category = baseProfileCategory(profile);
  if (!isPwdProfile(profile)) {
    return { category, pwdFallback: false };
  }
  if (hasUsableSectionalRow(list, instituteId, "PWD")) {
    return { category: "PWD", pwdFallback: false };
  }
  return { category, pwdFallback: true };
};

const joinNoteLabels = (labels) => {
  if (!labels.length) return "";
  if (labels.length === 1) return labels[0];
  return `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
};

const buildPwdCutoffNote = (profile, fallbackStages) => {
  if (!isPwdProfile(profile) || !fallbackStages.length) return "";
  return `No PWD details were found in the available RTI data for ${joinNoteLabels(
    fallbackStages,
  )}. Using your ${baseProfileCategory(profile)} cutoff instead.`;
};

const findCategoryRow = (list, instituteId, category) => {
  const instituteRows = matchingRows(list, instituteId);
  const requestedCategory = normalizeCategory(category);
  return (
    instituteRows.find(
      (row) => normalizeCategory(row?.category) === requestedCategory,
    ) ??
    instituteRows.find((row) => normalizeCategory(row?.category) === "GEN") ??
    null
  );
};

/**
 * Pick the newest row for a category that actually contains a usable cutoff.
 * Some source rows exist for a year with a null cutoff; those should not hide
 * the last published value.
 */
const latestCutoff = (list, instituteId, category, valueKey) => {
  const instituteRows = matchingRows(list, instituteId);
  const requestedCategory = normalizeCategory(category);

  const latestForCategory = (targetCategory) =>
    instituteRows
      .filter(
        (row) =>
          normalizeCategory(row?.category) === targetCategory &&
          isPresent(row?.[valueKey]) &&
          Number.isFinite(Number(row[valueKey])),
      )
      .sort((left, right) => number(right?.year) - number(left?.year))[0] ?? null;

  return (
    latestForCategory(requestedCategory) ??
    (requestedCategory === "GEN" ? null : latestForCategory("GEN"))
  );
};

const getScore = (profile, key) =>
  isPresent(profile?.[key]) ? number(profile[key]) : null;

const hasRawCatMarks = (profile) =>
  [
    "cat_scaled_score",
    "overall_marks",
    "varc_marks",
    "dilr_marks",
    "qa_marks",
  ].some((key) => isPresent(profile?.[key]));

const catOverallMarks = (profile) => {
  if (isPresent(profile?.cat_scaled_score)) return number(profile.cat_scaled_score);
  if (isPresent(profile?.overall_marks)) return number(profile.overall_marks);
  return (
    number(profile?.varc_marks) +
    number(profile?.dilr_marks) +
    number(profile?.qa_marks)
  );
};

/**
 * Accept both the app's canonical profile fields and the descriptive aliases
 * used by API consumers. If only raw CAT marks were entered, estimate the
 * expected percentile from the score-percentile table.
 */
const resolvedCatPercentile = (profile) => {
  if (isPresent(profile?.cat_overall)) return number(profile.cat_overall);
  if (isPresent(profile?.cat_percentile)) return number(profile.cat_percentile);
  if (!hasRawCatMarks(profile)) return null;
  return catScoreToExpectedPercentile(catOverallMarks(profile));
};

const catPercentile = (profile) => resolvedCatPercentile(profile) ?? 0;

const markTotal = (profile) => catOverallMarks(profile);

const scaledCatScore = (profile) =>
  clamp((markTotal(profile) / TOTAL_CAT_MAX_MARKS) * 100, 0, 100);

const scaledSectionalMark = (profile, section) =>
  clamp(
    (number(profile?.[`${section}_marks`]) / (TOTAL_CAT_MAX_MARKS / 3)) * 100,
    0,
    100,
  );

const academicValue = (profile, level) => {
  const key =
    level === "10th"
      ? "class_10_percentage"
      : level === "12th"
        ? "class_12_percentage"
        : "graduation_percentage";
  return getScore(profile, key);
};

const isStandardizedPointType = (pointType) =>
  normalizeText(pointType).startsWith("standard");

// Percentage-band progression used by standardized academic slabs. Boundaries
// are half-open so 59.99 falls in 55–60 and 60.00 moves into 60–65.
const STANDARDIZED_ACADEMIC_BANDS = [
  { min: 55, max: 60, fraction: 0.11 },
  { min: 60, max: 65, fraction: 0.22 },
  { min: 65, max: 70, fraction: 0.33 },
  { min: 70, max: 75, fraction: 0.44 },
  { min: 75, max: 80, fraction: 0.55 },
  { min: 80, max: 85, fraction: 0.66 },
  { min: 85, max: 90, fraction: 0.77 },
  { min: 90, max: 95, fraction: 0.88 },
  { min: 95, max: 100, fraction: 1 },
];

const standardizedAcademicFraction = (percentage, low, high) => {
  const value = number(percentage, low);
  if (!Number.isFinite(value) || value < low || value < 55) return 0;

  // A 90–100 or 95–100 top slab receives the full slab points. A narrower
  // 90–95 band still follows the 88% band rule below.
  if ((low >= 90 && high > 95) || low >= 95) return 1;

  const capped = Math.min(value, high);
  if (capped >= 100) return 1;

  const band = STANDARDIZED_ACADEMIC_BANDS.find(
    (entry) => capped >= entry.min && capped < entry.max,
  );
  return band?.fraction ?? 0;
};

const nearestSlab = (levelSlabs, percentage) => {
  const sorted = [...levelSlabs].sort(
    (left, right) => number(left?.min_percentage) - number(right?.min_percentage),
  );
  if (!sorted.length) return null;

  const matches = sorted.filter((row) => {
    const low = Math.min(
      number(row?.min_percentage),
      number(row?.max_percentage, number(row?.min_percentage)),
    );
    const high = Math.max(
      number(row?.min_percentage),
      number(row?.max_percentage, number(row?.min_percentage)),
    );
    return percentage >= low && percentage <= high;
  });

  // Inclusive boundaries can make two bands match. The upper band is the more
  // specific, progressive award at an exact boundary.
  if (matches.length) return matches[matches.length - 1];

  // A slab's min_percentage is only the start of that points band, not an
  // eligibility cutoff. Below the lowest band, no slab points are awarded.
  if (percentage < number(sorted[0]?.min_percentage)) return null;
  const last = sorted[sorted.length - 1];
  if (percentage > number(last?.max_percentage, number(last?.min_percentage))) {
    return last;
  }

  return sorted.reduce((nearest, row) => {
    const low = Math.min(
      number(row?.min_percentage),
      number(row?.max_percentage, number(row?.min_percentage)),
    );
    const high = Math.max(
      number(row?.min_percentage),
      number(row?.max_percentage, number(row?.min_percentage)),
    );
    const distance =
      percentage < low ? low - percentage : percentage > high ? percentage - high : 0;
    if (!nearest || distance < nearest.distance) return { row, distance };
    return nearest;
  }, null)?.row ?? null;
};

/**
 * Resolve academic points for one level using the weightage-table maximum X as
 * the source of truth. `academic_slabs` provides the achievement ratio only;
 * it never becomes the final max when the stage weightage defines one.
 */
const getCustomHigherEdGroups = (slabs) => {
  const groups = { grad4yr: [], grad3yr: [], masters: [] };
  (Array.isArray(slabs) ? slabs : []).forEach((row) => {
    const level = normalizeText(row?.level);
    if (
      ["grad4yr", "grad4years", "grad4year", "4yr", "4year", "tracka"].includes(
        level,
      )
    ) {
      groups.grad4yr.push(row);
    } else if (
      ["grad3yr", "grad3years", "grad3year", "3yr", "3year", "trackb"].includes(
        level,
      )
    ) {
      groups.grad3yr.push(row);
    } else if (
      ["masters", "master", "postgrad", "mastersdegree"].includes(level)
    ) {
      groups.masters.push(row);
    }
  });
  return groups.grad4yr.length || groups.grad3yr.length || groups.masters.length
    ? groups
    : null;
};

const isTrackAHigherEdDegree = (profile) => {
  const stream = normalizeText(profile?.academic_stream);
  return (
    stream.includes("engineering") ||
    stream === "engg" ||
    stream.includes("btech") ||
    stream.includes("bpharm") ||
    stream.includes("mbbs") ||
    stream.includes("design") ||
    stream.includes("architecture")
  );
};

const getCustomHigherEducationScore = (
  profile,
  slabs,
  evaluation,
  authoritativeMaxPoints = 0,
) => {
  const groups = getCustomHigherEdGroups(slabs);
  if (!groups) return null;

  const maxPoints = Math.max(0, number(authoritativeMaxPoints));
  const pointsKey = `points_awarded_${evaluation}`;
  const slabPoints = (slab) =>
    slab ? Math.max(0, number(slab?.[pointsKey])) : 0;
  const maxSlabPoints = (group) =>
    group.length
      ? Math.max(...group.map((row) => Math.max(0, number(row?.[pointsKey]))))
      : 0;
  const rawMaxPoints = Math.max(
    maxSlabPoints(groups.grad4yr),
    maxSlabPoints(groups.grad3yr) + maxSlabPoints(groups.masters),
    1,
  );
  const graduation = finiteNumber(profile?.graduation_percentage);
  const trackA = isTrackAHigherEdDegree(profile);
  let rawPoints = 0;

  if (graduation !== null) {
    if (trackA) {
      rawPoints = slabPoints(nearestSlab(groups.grad4yr, graduation));
    } else {
      rawPoints = slabPoints(nearestSlab(groups.grad3yr, graduation));
      if (hasFlag(profile?.has_masters)) {
        const mastersPercentage = finiteNumber(profile?.masters_percentage);
        if (mastersPercentage !== null) {
          rawPoints += slabPoints(nearestSlab(groups.masters, mastersPercentage));
        }
      }
    }
  }

  const ratio =
    rawMaxPoints > 0 ? clamp(rawPoints / rawMaxPoints, 0, 1) : 0;
  const points = maxPoints > 0 ? ratio * maxPoints : 0;

  return {
    points,
    score: maxPoints > 0 ? ratio * 100 : 0,
    ratio,
    percentage: graduation,
    maxPoints,
    slabMaxPoints: rawMaxPoints,
    slab: null,
    customHigherEd: true,
    track: trackA ? "trackA" : "trackB",
  };
};

const getAcademicScore = (
  profile,
  slabs,
  level,
  evaluation,
  authoritativeMaxPoints = 0,
) => {
  if (level === "grad") {
    const customHigherEd = getCustomHigherEducationScore(
      profile,
      slabs,
      evaluation,
      authoritativeMaxPoints,
    );
    if (customHigherEd) return customHigherEd;
  }
  const percentage = academicValue(profile, level);
  const maxPoints = Math.max(0, number(authoritativeMaxPoints));
  const levelSlabs = slabs.filter(
    (row) => normalizeLevel(row?.level) === level,
  );
  const slabMaxPoints = levelSlabs.length
    ? Math.max(
        ...levelSlabs.map((row) =>
          Math.max(0, number(row?.[`points_awarded_${evaluation}`])),
        ),
        0,
      )
    : 0;

  if (percentage === null) {
    return {
      points: 0,
      score: 0,
      ratio: 0,
      percentage,
      maxPoints,
      slabMaxPoints,
      slab: null,
    };
  }

  // Weightage can define academic points for a level that has no slab row.
  // In that case the standard 55–100 bracket progression is authoritative.
  if (!levelSlabs.length) {
    const ratio =
      maxPoints > 0 ? standardizedAcademicFraction(percentage, 55, 100) : 0;
    return {
      points: maxPoints > 0 ? ratio * maxPoints : 0,
      score: maxPoints > 0 ? ratio * 100 : 0,
      ratio,
      percentage,
      maxPoints,
      slabMaxPoints: 0,
      slab: null,
    };
  }

  const slab = nearestSlab(levelSlabs, percentage);
  if (!slab) {
    return {
      points: 0,
      score: 0,
      ratio: 0,
      percentage,
      maxPoints,
      slabMaxPoints,
      slab: null,
    };
  }

  const minimum = number(slab.min_percentage);
  const maximum = number(slab.max_percentage, minimum);
  const low = Math.min(minimum, maximum);
  const high = Math.max(minimum, maximum);
  const slabPoints = Math.max(
    0,
    number(slab?.[`points_awarded_${evaluation}`]),
  );
  const useBracket =
    isStandardizedPointType(slab.point_type) || slabMaxPoints === 0;

  const ratio = useBracket
    ? standardizedAcademicFraction(percentage, low, high)
    : slabMaxPoints > 0
      ? clamp(slabPoints / slabMaxPoints, 0, 1)
      : 0;
  const awardedPoints = maxPoints > 0 ? ratio * maxPoints : 0;

  return {
    points: awardedPoints,
    score: maxPoints > 0 ? ratio * 100 : 0,
    ratio,
    percentage,
    maxPoints,
    slabMaxPoints,
    slab: {
      min_percentage: low,
      max_percentage: high,
      point_type: slab.point_type ?? "absolute",
      points_awarded_pi: number(slab.points_awarded_pi),
      points_awarded_cs: number(slab.points_awarded_cs),
    },
  };
};

const workExperienceScore = (months) => {
  const value = number(months);
  if (!Number.isFinite(value) || value < 12 || value > 36) return 0;
  if (value < 15) return 25;
  if (value < 18) return 50;
  if (value < 21) return 75;
  if (value <= 24) return 100;
  return Math.max(0, ((36 - value) / 12) * 100);
};

const vgsomWorkExperienceScore = (months) => {
  const value = number(months);
  if (!Number.isFinite(value) || value < 6 || value >= 60) return 0;
  if (value <= 24) {
    return clamp(((value - 6) / (24 - 6)) * 100, 0, 100);
  }
  return clamp((1 - (value - 24) / (60 - 24)) * 100, 0, 100);
};

const WORK_EXPERIENCE_LEVELS = new Set([
  "workex",
  "workexp",
  "workexperience",
  "experience",
  "we",
]);

const isWorkExperienceSlab = (row) =>
  WORK_EXPERIENCE_LEVELS.has(normalizeText(row?.level));

const getWorkExperienceApplicationRating = (profile, slabs, evaluation) => {
  const pointsKey = `points_awarded_${evaluation}`;
  const workSlabs = (Array.isArray(slabs) ? slabs : [])
    .filter(isWorkExperienceSlab)
    .sort(
      (left, right) =>
        number(left?.min_percentage) - number(right?.min_percentage),
    );
  const maxPoints = workSlabs.length
    ? Math.max(
        ...workSlabs.map((row) => Math.max(0, number(row?.[pointsKey]))),
      )
    : 0;
  const months = finiteNumber(profile?.work_ex_months);
  if (!workSlabs.length || months === null || months < 0) {
    return { points: 0, maxPoints, months, slab: null };
  }

  // Work-experience bands are [min, max): 12 months starts the 12-18 band.
  const matched = workSlabs.find((row) => {
    const first = number(row?.min_percentage);
    const second = number(row?.max_percentage, first);
    const low = Math.min(first, second);
    const high = Math.max(first, second);
    return months >= low && months < high;
  });
  const points = matched ? Math.max(0, number(matched[pointsKey])) : 0;

  return {
    points,
    maxPoints,
    months,
    slab: matched
      ? {
          min_percentage: number(matched.min_percentage),
          max_percentage: number(
            matched.max_percentage,
            number(matched.min_percentage),
          ),
          point_type: matched.point_type ?? "absolute",
          points_awarded_pi: number(matched.points_awarded_pi),
          points_awarded_cs: number(matched.points_awarded_cs),
        }
      : null,
  };
};

/**
 * Raw Application Rating Score (ARS): Class 10 + Class 12 + Graduation +
 * work experience. For IIM Shillong the raw maximum is 44 (10 + 10 + 10 + 14),
 * which is then normalised to the configured application rating weight.
 */
const getApplicationRatingScore = (profile, slabs, evaluation, weight = 0) => {
  const maxWeight = Math.max(0, number(weight));
  const allSlabs = Array.isArray(slabs) ? slabs : [];
  const ratingSlabs = allSlabs.filter(
    (row) => normalizeLevel(row?.level) !== null || isWorkExperienceSlab(row),
  );
  const details = [];
  let rawPoints = 0;
  let rawMaxPoints = 0;

  LEVELS.forEach((level) => {
    const levelSlabs = ratingSlabs.filter(
      (row) => normalizeLevel(row?.level) === level,
    );
    const maxRawPoints = levelSlabs.length
      ? Math.max(
          ...levelSlabs.map((row) =>
            Math.max(0, number(row?.[`points_awarded_${evaluation}`])),
          ),
        )
      : 0;
    rawMaxPoints += maxRawPoints;
    const academic = getAcademicScore(
      profile,
      ratingSlabs,
      level,
      evaluation,
      maxRawPoints,
    );
    const earned = Math.max(0, number(academic.points));
    rawPoints += earned;
    details.push({
      key: level,
      label: LEVEL_LABELS[level],
      rawPoints: earned,
      maxRawPoints,
      percentage: academic.percentage,
    });
  });

  const workEx = getWorkExperienceApplicationRating(
    profile,
    ratingSlabs,
    evaluation,
  );
  rawMaxPoints += workEx.maxPoints;
  rawPoints += workEx.points;
  details.push({
    key: "workEx",
    label: "Work experience",
    rawPoints: workEx.points,
    maxRawPoints: workEx.maxPoints,
    months: workEx.months,
  });

  const ratio =
    rawMaxPoints > 0 ? clamp(rawPoints / rawMaxPoints, 0, 1) : 0;

  return {
    points: ratio * maxWeight,
    score: ratio * 100,
    ratio,
    rawPoints,
    rawMaxPoints,
    maxPoints: maxWeight,
    details,
  };
};

const pgProfessionalScore = (profile) => {
  const stream = normalizeText(profile?.academic_stream);
  const hasEngineeringMasters =
    hasFlag(profile?.has_masters) &&
    (stream.includes("engineering") ||
      stream === "engg" ||
      stream.includes("btech") ||
      stream.includes("bpharm"));
  const qualification = normalizeText(profile?.professional_qualification);
  const hasProfessionalPoint =
    hasFlag(profile?.has_prof_qualification) ||
    ["ca", "cs", "cma", "icwa", "cfa", "frm"].includes(qualification);
  const earned = Number(hasEngineeringMasters) + Number(hasProfessionalPoint);
  return clamp((earned / 2) * 100, 0, 100);
};

const hasProfessionalQualification = (profile) => {
  if (hasFlag(profile?.has_prof_qualification)) return true;
  const qualification = normalizeText(profile?.professional_qualification);
  return qualification !== "" && qualification !== "none";
};

const hasNonEngineeringBackground = (profile) => {
  if (hasFlag(profile?.is_non_engg)) return true;
  const stream = normalizeText(profile?.academic_stream);
  return stream !== "" && stream !== "engineering" && stream !== "engg";
};

const hasTrailblazerProfile = (profile) => {
  const stream = normalizeText(profile?.academic_stream);
  const isEngineering =
    stream.includes("engineering") || stream === "engg" || stream.includes("btech");
  const isMbbs = stream.includes("mbbs");
  const isDesignOrArchitecture =
    stream.includes("design") || stream.includes("architecture");
  return (
    isEngineering ||
    isMbbs ||
    isDesignOrArchitecture ||
    hasProfessionalQualification(profile)
  );
};

const diversityFlags = (profile) => ({
  gender: isNonMale(profile?.gender),
  nonEngg: hasNonEngineeringBackground(profile),
  profQualification: hasProfessionalQualification(profile),
  masters: hasFlag(profile?.has_masters),
  ini: hasFlag(profile?.is_ini),
  leadership: hasFlag(profile?.has_diversity_leadership),
  trailblazer: hasTrailblazerProfile(profile),
});

const classifyDiversityRow = (row) => {
  const type = normalizeText(row?.diversity_type);
  const condition = normalizeText(row?.conditional_value);
  const text = `${type} ${condition}`;

  const flags = {
    gender:
      text.includes("gender") ||
      text.includes("nonmale") ||
      text.includes("female") ||
      text.includes("women"),
    nonEngg:
      text.includes("nonengg") ||
      text.includes("nonengineer") ||
      text.includes("nonengineering") ||
      text.includes("isnonengg"),
    profQualification:
      (text.includes("prof") && text.includes("qualif")) ||
      ["ca", "cfa", "cs", "icwa"].includes(condition),
    masters: text.includes("master") || text.includes("postgrad"),
    ini:
      condition === "ini" ||
      text.includes("nationalimportance") ||
      text.includes("instituteofnationalimportance") ||
      text.includes("isnational"),
    leadership: text.includes("leadership") || text.includes("diversitylead"),
    trailblazer: text.includes("trailblazer"),
  };

  const matches = Object.entries(flags).filter(([, value]) => value);
  return matches.length === 1 ? matches[0][0] : null;
};

const diversityMatches = (profile, row) => {
  const category = classifyDiversityRow(row);
  if (!category) return false;
  return Boolean(diversityFlags(profile)[category]);
};

const collectDiversity = (profile, list, instituteId, evaluation) => {
  const matchedRows = matchingRows(list, instituteId).filter((row) =>
    diversityMatches(profile, row),
  );
  const pointsKey = evaluation === "pi" ? "bonus_points_pi" : "bonus_points_cs";
  const bonus = matchedRows.reduce(
    (total, row) => total + Math.max(0, number(row?.[pointsKey])),
    0,
  );

  return {
    matchedRows,
    bonus,
    breakdown: matchedRows.map((row) => ({
      type: row.diversity_type ?? "Diversity",
      condition: row.conditional_value ?? "",
      points: Math.max(0, number(row?.[pointsKey])),
    })),
  };
};

const weightValue = (row, key) => Math.max(0, number(row?.[key]));

/**
 * Authoritative maximum academic points for each level in a stage.
 * Individual class weights win; otherwise acad_profile_weight is split 1/3.
 */
function getAcademicLevelWeights(weightRow) {
  const levelWeights = {
    "10th": weightValue(weightRow, "class_10_weight"),
    "12th": weightValue(weightRow, "class_12_weight"),
    grad: weightValue(weightRow, "grad_weight"),
  };
  const profileWeight = weightValue(weightRow, "acad_profile_weight");
  const hasLevelWeights = Object.values(levelWeights).some((weight) => weight > 0);

  if (profileWeight > 0 && !hasLevelWeights) {
    LEVELS.forEach((level) => {
      levelWeights[level] = profileWeight / LEVELS.length;
    });
  }

  return levelWeights;
}

function getExtraAcademicWeight(weightRow) {
  const profileWeight = weightValue(weightRow, "acad_profile_weight");
  const levelWeights = getAcademicLevelWeights(weightRow);
  const levelTotal = Object.values(levelWeights).reduce(
    (total, weight) => total + weight,
    0,
  );
  const hasExplicitLevels =
    weightValue(weightRow, "class_10_weight") > 0 ||
    weightValue(weightRow, "class_12_weight") > 0 ||
    weightValue(weightRow, "grad_weight") > 0;
  if (!hasExplicitLevels) return 0;
  const extra = profileWeight - levelTotal;
  return extra > 0.000001 ? extra : 0;
}

const componentWeights = (weightRow) => {
  const weights = {};
  const catWeight = weightValue(weightRow, "cat_score_weight");
  const sectionWeights = {
    varc: weightValue(weightRow, "varc_weight"),
    dilr: weightValue(weightRow, "dilr_weight"),
    qa: weightValue(weightRow, "qa_weight"),
  };
  const sectionTotal = Object.values(sectionWeights).reduce(
    (total, weight) => total + weight,
    0,
  );

  // Section weights are a decomposition of the CAT weight in the source data,
  // not an additional CAT weight. Including both double-counts CAT.
  if (sectionTotal > 0) {
    Object.entries(sectionWeights).forEach(([section, weight]) => {
      if (weight > 0) weights[section] = weight;
    });
  } else if (catWeight > 0) {
    weights.cat = catWeight;
  }

  const applicationRatingWeight = weightValue(
    weightRow,
    "application_rating_weight",
  );
  if (applicationRatingWeight > 0) {
    weights.appRating = applicationRatingWeight;
  } else {
    const levelWeights = getAcademicLevelWeights(weightRow);
    Object.entries(levelWeights).forEach(([level, weight]) => {
      if (weight > 0) weights[level] = weight;
    });
    const extraAcademicWeight = getExtraAcademicWeight(weightRow);
    if (extraAcademicWeight > 0) {
      weights.pgProf = extraAcademicWeight;
    }

    if (weightValue(weightRow, "work_ex_weight") > 0) {
      weights.workEx = weightValue(weightRow, "work_ex_weight");
    }
  }
  if (weightValue(weightRow, "pre_pi_composite") > 0) {
    weights.prePi = weightValue(weightRow, "pre_pi_composite");
  }
  if (weightValue(weightRow, "gdpi_weight") > 0) {
    weights.gdpi = weightValue(weightRow, "gdpi_weight");
  }
  if (weightValue(weightRow, "diversity_weight") > 0) {
    weights.diversity = weightValue(weightRow, "diversity_weight");
  }

  return weights;
};

const buildBreakdown = (calculation, diversityBonus = 0, diversityWeight = 0) => {
  const factor = calculation.factor ?? 1;
  const items = Object.entries(calculation.weights)
    .filter(([key]) => key !== "diversity")
    .map(([key, weight]) => {
      const value = number(calculation.components[key]);
      const rawContribution =
        calculation.points?.[key] !== undefined
          ? number(calculation.points[key])
          : (value / 100) * weight;
      return {
        key,
        label: COMPONENT_LABELS[key] ?? key,
        weight,
        value,
        rawContribution,
        contribution: rawContribution * factor,
        maxContribution: weight * factor,
        factor,
        normalized: factor < 1,
        applicationRating:
          key === "appRating" ? calculation.applicationRating ?? null : undefined,
      };
    });

  // Diversity is an additive points component. Render it even when the
  // applicant earns zero or the source row has no diversity weight.
  items.push({
    key: "diversity",
    label: "Diversity",
    weight: Math.max(0, diversityWeight),
    value: Math.max(0, diversityBonus),
    rawContribution: Math.max(0, diversityBonus),
    contribution: Math.max(0, diversityBonus) * factor,
    maxContribution: Math.max(0, diversityWeight) * factor,
    factor,
    normalized: factor < 1,
    isDiversity: true,
  });

  return items;
};

const scoreComponents = ({
  profile,
  weightRow,
  slabs,
  evaluation,
  catOption,
  gdpiScore = 0,
  prePiScore = 0,
}) => {
  const weights = componentWeights(weightRow);
  const usePercentiles =
    String(catOption ?? "").toLowerCase() === "percentile";
  const components = {};
  const points = {};
  let applicationRating = null;

  if (weights.cat) {
    components.cat = usePercentiles
      ? clamp(catPercentile(profile), 0, 100)
      : scaledCatScore(profile);
  }
  ["varc", "dilr", "qa"].forEach((section) => {
    if (!weights[section]) return;
    components[section] = usePercentiles
      ? clamp(number(profile?.[`${section}_percentile`]), 0, 100)
      : scaledSectionalMark(profile, section);
  });
  LEVELS.forEach((level) => {
    if (!weights[level]) return;
    const academic = getAcademicScore(
      profile,
      slabs,
      level,
      evaluation,
      weights[level],
    );
    components[level] = academic.score;
    points[level] = academic.points;
  });
  if (weights.appRating) {
    applicationRating = getApplicationRatingScore(
      profile,
      slabs,
      evaluation,
      weights.appRating,
    );
    components.appRating = applicationRating.score;
    points.appRating = applicationRating.points;
  }
  if (weights.workEx) {
    components.workEx = getCustomHigherEdGroups(slabs)
      ? vgsomWorkExperienceScore(profile?.work_ex_months)
      : workExperienceScore(profile?.work_ex_months);
  }
  if (weights.pgProf) {
    components.pgProf = pgProfessionalScore(profile);
  }
  if (weights.prePi) {
    components.prePi = clamp(prePiScore, 0, 100);
  }
  if (weights.gdpi) {
    components.gdpi = clamp(gdpiScore, 0, 100);
  }

  const totalWeight = Object.values(weights).reduce(
    (total, weight) => total + weight,
    0,
  );
  const weightedPoints = Object.entries(weights).reduce(
    (total, [key, weight]) => {
      if (key === "diversity") return total;
      if (LEVELS.includes(key)) return total + number(points[key]);
      return total + (number(components[key]) / 100) * weight;
    },
    0,
  );

  return {
    // Total weights are used exactly as published. Do not rescale totals
    // above 100 (for example, a 110-point or 42-point composite).
    score: weightedPoints,
    weightedPoints,
    factor: 1,
    normalized: false,
    components,
    points,
    weights,
    applicationRating,
    totalWeight,
    rawTotalWeight: totalWeight,
  };
};

const sectionalsCheck = (profile, row) => {
  const unmetCriteria = [];
  if (!row) return unmetCriteria;
  const checks = [
    ["VARC percentile", "varc_percentile", row.min_varc],
    ["DILR percentile", "dilr_percentile", row.min_dilr],
    ["QA percentile", "qa_percentile", row.min_qa],
    ["Class 10 percentage", "class_10_percentage", row.min_10],
    ["Class 12 percentage", "class_12_percentage", row.min_12],
    ["Graduation percentage", "graduation_percentage", row.min_grad],
  ];
  checks.forEach(([label, profileKey, threshold]) => {
    if (!isPresent(threshold)) return;
    const value = getScore(profile, profileKey);
    const required = number(threshold);
    if (value === null) {
      unmetCriteria.push(`${label} not provided (minimum ${required})`);
    } else if (value < required) {
      unmetCriteria.push(`${label} ${value} is below the minimum ${required}`);
    }
  });
  return unmetCriteria;
};

const makeBundle = (data, institute) => ({
  ...data,
  institute,
});

const normalizeCutoffType = (row) => {
  const type = String(row?.cutoff_type ?? "").trim().toLowerCase();
  if (type === "percentile" || type === "composite") return type;
  return isPresent(row?.call_cutoff_score) ? "composite" : null;
};

const toHundredScale = (value) =>
  value !== null && value > 0 && value <= 1 ? value * 100 : value;

const normalizeCatOption = (value, fallback = "scaled") => {
  const normalized = normalizeText(value);
  if (normalized.includes("percent")) return "percentile";
  if (
    normalized.includes("scaled") ||
    normalized.includes("score") ||
    normalized.includes("marks")
  ) {
    return "scaled";
  }
  return fallback;
};

/**
 * Build a year-by-year cutoff series for the requested category. Values are
 * normalized individually, so an institute that changes between 0–1 and 0–100
 * representations does not create a fake jump in the movement calculation.
 */
const cutoffHistory = (
  list,
  instituteId,
  category,
  valueKey,
  { cutoffType = null } = {},
) => {
  const instituteRows = matchingRows(list, instituteId);
  const requestedCategory = normalizeCategory(category);
  const usableRows = instituteRows.filter(
    (row) =>
      isPresent(row?.[valueKey]) && Number.isFinite(Number(row[valueKey])),
  );
  const requestedRows = usableRows.filter(
    (row) => normalizeCategory(row?.category) === requestedCategory,
  );
  let selectedRows = requestedRows.length
    ? requestedRows
    : usableRows.filter((row) => normalizeCategory(row?.category) === "GEN");

  if (cutoffType) {
    const sameTypeRows = selectedRows.filter(
      (row) => normalizeCutoffType(row) === cutoffType,
    );
    if (sameTypeRows.length) selectedRows = sameTypeRows;
  }

  const byYear = new Map();
  selectedRows.forEach((row) => {
    // `number()` falls back to 0, so check the raw value before trusting a year.
    const rawYear = Number(row?.year);
    if (!isPresent(row?.year) || !Number.isFinite(rawYear)) return;
    const year = rawYear;
    const rawValue = number(row?.[valueKey]);
    byYear.set(year, {
      year,
      value: toHundredScale(rawValue),
      rawValue,
      category: normalizeCategory(row?.category),
      cutoffType: normalizeCutoffType(row),
    });
  });

  return [...byYear.values()].sort((left, right) => left.year - right.year);
};

const averageOf = (values) =>
  values.length
    ? values.reduce((total, value) => total + value, 0) / values.length
    : null;

/**
 * Forward-looking cutoff used to compare current scores against the next-year
 * cutoff in actual mode and to invert the call target in target mode. The
 * projection stays close to the latest observed cutoff:
 * - rising latest year: add a small capped YoY step (0.5 for percentiles,
 *   up to 2 composite points), so 90 -> 95 becomes 95.5 rather than 100;
 * - falling latest year: move most of the way back toward the higher previous
 *   cutoff (capped at that previous cutoff, and at +2 for composite scores);
 * - flat latest year: keep the latest cutoff for the next year.
 */
const projectTargetCutoff = (history, options = {}) => {
  const rows = (Array.isArray(history) ? history : [])
    .filter((row) => Number.isFinite(row?.value))
    .sort((left, right) => number(left.year) - number(right.year));

  if (!rows.length) {
    return {
      available: false,
      value: null,
      method: "N/A",
      years: [],
      latestValue: null,
      latestYear: null,
      projectedYear: null,
      note: "No historical cutoff data is available.",
      deltas: [],
    };
  }

  const latest = rows[rows.length - 1];
  if (rows.length === 1) {
    return {
      available: true,
      value: latest.value,
      method: "Latest Cutoff",
      years: [latest.year],
      latestValue: latest.value,
      latestYear: latest.year,
      projectedYear: latest.year,
      note: `Only ${latest.year} is available; using the latest cutoff directly.`,
      deltas: [],
    };
  }

  const previous = rows[rows.length - 2];
  const isComposite = options.cutoffType
    ? options.cutoffType === "composite"
    : latest.cutoffType === "composite";
  const maxCompositeIncrease = 2;
  const maxPercentileIncrease = 0.5;
  const deltas = rows.slice(1).map((row, index) => {
    const from = rows[index];
    const delta = row.value - from.value;
    return {
      fromYear: from.year,
      toYear: row.year,
      delta,
      direction: delta > 0 ? "up" : delta < 0 ? "down" : "flat",
    };
  });
  const averagePositiveIncrease = averageOf(
    deltas.filter((delta) => delta.delta > 0).map((delta) => delta.delta),
  );
  const latestDelta = latest.value - previous.value;

  let method = "Latest Cutoff";
  let value = latest.value;
  let note = `Latest cutoff from ${latest.year} used directly.`;

  if (latestDelta > 0) {
    const increase = isComposite
      ? Math.min(latestDelta, maxCompositeIncrease)
      : Math.min(latestDelta, maxPercentileIncrease);
    method = "Capped YoY Increase";
    value = latest.value + increase;
    note = `The ${latest.year} cutoff rose ${latestDelta.toFixed(
      2,
    )} points from ${previous.year}; projecting a nearby +${increase.toFixed(
      2,
    )}-point move from ${latest.value.toFixed(2)} ${
      isComposite
        ? "(capped at 2 composite points)"
        : "(capped at 0.5 percentile points)"
    }.`;
  } else if (latestDelta < 0) {
    const gapToPrevious = previous.value - latest.value;
    const rawRebound = gapToPrevious * 0.75;
    const reboundStep = isComposite
      ? Math.min(rawRebound, maxCompositeIncrease)
      : rawRebound;
    method = "Rebound Toward Previous Cutoff";
    value = Math.min(previous.value, latest.value + reboundStep);
    note = `The ${latest.year} cutoff fell ${gapToPrevious.toFixed(
      2,
    )} points below ${previous.year}; moving back toward the higher ${previous.year} cutoff (${previous.value.toFixed(
      2,
    )})${
      isComposite && reboundStep < rawRebound
        ? " with the increase capped at 2 composite points."
        : ` (+${reboundStep.toFixed(2)} points).`
    }`;
  } else {
    note = `Latest cutoff from ${latest.year} is unchanged from ${previous.year}; using it directly.`;
  }

  value = Math.min(100, Math.max(0, value));

  return {
    available: true,
    value,
    method,
    years: rows.map((row) => row.year),
    latestValue: latest.value,
    latestYear: latest.year,
    previousValue: previous.value,
    previousYear: previous.year,
    projectedYear: method === "Latest Cutoff" ? latest.year : latest.year + 1,
    note,
    deltas,
    averagePositiveIncrease,
    latestDelta,
  };
};

const movementSummary = (history) => {
  if (!Array.isArray(history) || history.length === 0) {
    return {
      available: false,
      history: [],
      years: [],
      spread: null,
      averageMovement: null,
      latestMovement: null,
      buffer: null,
    };
  }

  const values = history.map((row) => row.value);
  const spread = Math.max(...values) - Math.min(...values);
  if (history.length < 2) {
    return {
      available: false,
      history,
      years: history.map((row) => row.year),
      spread,
      averageMovement: null,
      latestMovement: null,
      buffer: null,
    };
  }

  const movements = history
    .slice(1)
    .map((row, index) => row.value - history[index].value);
  const absoluteMovements = movements.map((value) => Math.abs(value));
  const averageMovement =
    absoluteMovements.reduce((total, value) => total + value, 0) /
    absoluteMovements.length;
  const latestMovement = movements[movements.length - 1];
  const buffer = Math.max(1, averageMovement, Math.abs(latestMovement));

  return {
    available: true,
    history,
    years: history.map((row) => row.year),
    spread,
    averageMovement,
    latestMovement,
    buffer,
  };
};

function evaluateInstitute(profile = {}, instituteBundle = {}) {
  profile = profile ?? {};
  instituteBundle = instituteBundle ?? {};

  const institute =
    instituteBundle.institute ??
    (isPresent(instituteBundle.institute_id) ? instituteBundle : null);
  const instituteId = institute?.institute_id;
  const category = baseProfileCategory(profile);

  const slabs = matchingRows(
    rows(instituteBundle, "academicSlabs", "academic_slabs"),
    instituteId,
  );
  const piWeight =
    matchingRows(
      rows(instituteBundle, "piWeightage", "pi_weightage"),
      instituteId,
    )[0] ?? null;
  const csWeight =
    matchingRows(
      rows(instituteBundle, "csWeightage", "cs_weightage"),
      instituteId,
    )[0] ?? null;
  const sectionalRows = rows(
    instituteBundle,
    "sectionalCutoffs",
    "sectional_cutoffs",
  );
  const sectionalResolution = resolveSectionalCategory(
    sectionalRows,
    instituteId,
    profile,
  );
  const sectional = findCategoryRow(
    sectionalRows,
    instituteId,
    sectionalResolution.category,
  );
  const unmetCriteria = sectionalsCheck(profile, sectional);
  const clearedSectionals = unmetCriteria.length === 0;

  const piCutoffRows = rows(instituteBundle, "piCutoffs", "pi_cutoffs");
  const piCutoffResolution = resolveCutoffCategory(
    piCutoffRows,
    instituteId,
    profile,
    "call_cutoff_score",
  );
  const piCutoff = latestCutoff(
    piCutoffRows,
    instituteId,
    piCutoffResolution.category,
    "call_cutoff_score",
  );
  const csCutoffRows = rows(instituteBundle, "csCutoffs", "cs_cutoffs");
  const csCutoffResolution = resolveCutoffCategory(
    csCutoffRows,
    instituteId,
    profile,
    "final_composite_score",
  );
  const csCutoff = latestCutoff(
    csCutoffRows,
    instituteId,
    csCutoffResolution.category,
    "final_composite_score",
  );
  const pwdFallbackStages = [];
  if (piCutoffResolution.pwdFallback) {
    pwdFallbackStages.push("PI call cutoff");
  }
  if (sectionalResolution.pwdFallback) {
    pwdFallbackStages.push("sectional cutoffs");
  }
  if (csCutoffResolution.pwdFallback) {
    pwdFallbackStages.push("final cutoff");
  }
  const pwdCutoffNote = buildPwdCutoffNote(profile, pwdFallbackStages);
  const piCutoffType = normalizeCutoffType(piCutoff);
  const rawPiCutoff = isPresent(piCutoff?.call_cutoff_score)
    ? number(piCutoff.call_cutoff_score)
    : null;
  const piCutoffNormalized =
    piCutoffType === "composite" ? toHundredScale(rawPiCutoff) : rawPiCutoff;
  const piCutoffHistory = cutoffHistory(
    piCutoffRows,
    instituteId,
    piCutoffResolution.category,
    "call_cutoff_score",
  );
  const piCutoffProjectionHistory = piCutoffType
    ? cutoffHistory(
        piCutoffRows,
        instituteId,
        piCutoffResolution.category,
        "call_cutoff_score",
        { cutoffType: piCutoffType },
      )
    : piCutoffHistory;
  const piCutoffProjection = projectTargetCutoff(piCutoffProjectionHistory, {
    cutoffType: piCutoffType,
  });
  const latestPiCutoff = piCutoffNormalized;
  const latestPiCutoffYear =
    piCutoffProjection.latestYear ??
    (isPresent(piCutoff?.year) ? number(piCutoff.year) : null);
  const predictedPiCutoff = piCutoffProjection.value ?? piCutoffNormalized;
  const predictedPiCutoffYear =
    latestPiCutoffYear === null
      ? piCutoffProjection.projectedYear ?? null
      : Math.max(
          number(piCutoffProjection.projectedYear, latestPiCutoffYear),
          latestPiCutoffYear + 1,
        );

  const diversityRows = rows(
    instituteBundle,
    "diversityPoints",
    "diversity_points",
  );
  const piDiversityRaw = collectDiversity(
    profile,
    diversityRows,
    instituteId,
    "pi",
  );
  const csDiversityRaw = collectDiversity(
    profile,
    diversityRows,
    instituteId,
    "cs",
  );
  const piDiversity =
    weightValue(piWeight, "diversity_weight") > 0
      ? piDiversityRaw
      : { ...piDiversityRaw, bonus: 0, breakdown: [] };
  const csDiversity =
    weightValue(csWeight, "diversity_weight") > 0
      ? csDiversityRaw
      : { ...csDiversityRaw, bonus: 0, breakdown: [] };

  // `cat_option_pi` / `cat_option_final` are authoritative. If a source row is
  // blank, fall back to the call-cutoff type for PI and scaled marks for CS.
  const piCatOption = normalizeCatOption(
    piWeight?.cat_option_pi,
    piCutoffType === "percentile" ? "percentile" : "scaled",
  );
  const csCatOption = normalizeCatOption(csWeight?.cat_option_final, "scaled");

  const piAcademicWeights = getAcademicLevelWeights(piWeight);
  const csAcademicWeights = getAcademicLevelWeights(csWeight);

  const piCalculation = scoreComponents({
    profile,
    weightRow: piWeight,
    slabs,
    evaluation: "pi",
    catOption: piCatOption,
  });
  const calculatedPiScore = Math.max(
    0,
    piCalculation.score + piDiversity.bonus * piCalculation.factor,
  );
  const csCalculation = scoreComponents({
    profile,
    weightRow: csWeight,
    slabs,
    evaluation: "cs",
    catOption: csCatOption,
    prePiScore: calculatedPiScore,
  });
  const calculatedCsScore = Math.max(
    0,
    csCalculation.score + csDiversity.bonus * csCalculation.factor,
  );

  const piScoreForCutoff =
    piCutoffType === "percentile"
      ? resolvedCatPercentile(profile)
      : calculatedPiScore;
  const callCutoffGap =
    piScoreForCutoff !== null && predictedPiCutoff !== null
      ? piScoreForCutoff - predictedPiCutoff
      : null;
  const isBorderlineCall =
    clearedSectionals &&
    callCutoffGap !== null &&
    Math.abs(callCutoffGap) <= BORDERLINE_CALL_CUTOFF_BAND + 0.000001;
  const meetsPiCutoff =
    predictedPiCutoff === null ||
    (piScoreForCutoff !== null && piScoreForCutoff >= predictedPiCutoff);
  const eligibleForCall = clearedSectionals && meetsPiCutoff;
  const isEligible = eligibleForCall;

  const rawCsCutoff = isPresent(csCutoff?.final_composite_score)
    ? number(csCutoff.final_composite_score)
    : null;
  const csCutoffOn100 = toHundredScale(rawCsCutoff);
  const gdpiWeight = weightValue(csWeight, "gdpi_weight");
  const gdpiContributionAtFull =
    gdpiWeight > 0 ? gdpiWeight * csCalculation.factor : 0;
  const csAtFullGdpi = calculatedCsScore + gdpiContributionAtFull;
  const csCutoffHistory = cutoffHistory(
    csCutoffRows,
    instituteId,
    csCutoffResolution.category,
    "final_composite_score",
  );
  const cutoffMovement = movementSummary(csCutoffHistory);
  const csCutoffProjection = projectTargetCutoff(csCutoffHistory, {
    cutoffType: "composite",
  });

  let requiredGdPiPercentage = null;
  let requiredGdPiPoints = null;
  let difficultyTier = null;
  let gdpiStatus = "Unavailable";
  let unreachable = false;

  if (csCutoffOn100 !== null) {
    const gap = csCutoffOn100 - calculatedCsScore;
    if (gap <= 0) {
      requiredGdPiPercentage = 0;
      requiredGdPiPoints = 0;
      difficultyTier = "Toddler";
      gdpiStatus = "Already meets cutoff";
    } else if (gdpiContributionAtFull <= 0) {
      difficultyTier = "Hell";
      gdpiStatus = "Unreachable";
      unreachable = true;
      requiredGdPiPoints = gap;
    } else {
      const exactPercentage = (gap / gdpiContributionAtFull) * 100;
      requiredGdPiPercentage = Math.max(0, exactPercentage);
      requiredGdPiPoints = gap;

      if (exactPercentage < 50) {
        difficultyTier = "Easy";
        gdpiStatus = "Reachable";
      } else if (exactPercentage <= 75) {
        difficultyTier = "Normal";
        gdpiStatus = "Reachable";
      } else if (exactPercentage < 95) {
        difficultyTier = "Hard";
        gdpiStatus = "Steep climb";
      } else if (exactPercentage <= 100) {
        difficultyTier = "Hell";
        gdpiStatus = "Razor-thin margin";
      } else {
        const shortfall = gap - gdpiContributionAtFull;
        difficultyTier = "Hell";
        if (shortfall <= 2) {
          gdpiStatus = "Just short at full GD/PI";
        } else {
          gdpiStatus = "Unreachable";
          unreachable = true;
        }
      }
    }
  }

  const bestCaseGap =
    csCutoffOn100 !== null ? csCutoffOn100 - csAtFullGdpi : null;
  const preGdpiGap =
    csCutoffOn100 !== null ? csCutoffOn100 - calculatedCsScore : null;
  let waitlistStatus = "N/A";
  let borderline = false;

  if (csCutoffOn100 !== null && cutoffMovement.available) {
    if (preGdpiGap !== null && preGdpiGap <= 0) {
      waitlistStatus = "Already above cutoff";
    } else if (bestCaseGap !== null && bestCaseGap <= 0) {
      waitlistStatus = "Clears with strong GD/PI";
    } else if (
      bestCaseGap !== null &&
      cutoffMovement.buffer !== null &&
      bestCaseGap <= cutoffMovement.buffer
    ) {
      waitlistStatus = "Borderline / Waitlist-Dependent Convert";
      borderline = true;
    } else {
      waitlistStatus = "Outside waitlist buffer";
    }
  }

  const waitlist = {
    status: waitlistStatus,
    borderline,
    available: cutoffMovement.available,
    gapToHeadline: bestCaseGap,
    preGdpiGap,
    bestCaseCompositeScore: csAtFullGdpi,
    preGdpiCompositeScore: calculatedCsScore,
    buffer: cutoffMovement.buffer,
    historicalSpread: cutoffMovement.spread,
    averageMovement: cutoffMovement.averageMovement,
    latestMovement: cutoffMovement.latestMovement,
    history: cutoffMovement.history,
    years: cutoffMovement.years,
    headlineCutoff: csCutoffOn100,
    headlineCutoffYear: isPresent(csCutoff?.year) ? number(csCutoff.year) : null,
    headlineCategory: normalizeCategory(csCutoff?.category ?? category),
  };

  const postPi = {
    targetFinalCompositeScore: csCutoffOn100,
    targetYear: isPresent(csCutoff?.year) ? number(csCutoff.year) : null,
    preGdpiCompositeScore: calculatedCsScore,
    maxGdpiContribution: gdpiContributionAtFull,
    requiredGdPiPoints: requiredGdPiPoints,
    requiredGdPiPercentage: requiredGdPiPercentage,
    bestCaseCompositeScore: csAtFullGdpi,
    bestCaseGap: bestCaseGap,
    difficultyTier,
    difficultyLabel: unreachable ? "Unreachable" : difficultyTier,
    gdpiStatus,
  };

  const predictionScore =
    piCutoffType === "percentile"
      ? resolvedCatPercentile(profile) ?? 0
      : calculatedPiScore;
  let chancePercentage = 50;
  if (predictedPiCutoff !== null) {
    chancePercentage = clamp(
      Math.round(50 + (predictionScore - predictedPiCutoff) * 5),
      0,
      100,
    );
  }
  const finalChance = eligibleForCall || isBorderlineCall ? chancePercentage : 0;
  const chanceTier = isBorderlineCall
    ? "Borderline"
    : !eligibleForCall
      ? "Ineligible"
      : finalChance >= 75
        ? "High"
        : finalChance < 45
          ? "Low"
          : "Moderate";

  // Conversion chance is about clearing the final composite cutoff after the
  // call. It uses the GD/PI score needed for that cutoff: needing 0% means a
  // near-certain conversion, while needing 100% or more leaves no room.
  let conversionChancePercentage = null;
  if (requiredGdPiPercentage !== null) {
    conversionChancePercentage = clamp(
      Math.round(100 - requiredGdPiPercentage),
      0,
      100,
    );
  } else if (unreachable) {
    conversionChancePercentage = 0;
  }
  const conversionChanceTier =
    conversionChancePercentage === null
      ? null
      : unreachable ||
          (requiredGdPiPercentage !== null && requiredGdPiPercentage > 100)
        ? "Need above max GD/PI"
        : requiredGdPiPercentage === null
          ? null
          : requiredGdPiPercentage <= 0
            ? "Already above cutoff"
            : requiredGdPiPercentage <= 50
              ? "Easy"
              : requiredGdPiPercentage <= 75
                ? "Moderate"
                : requiredGdPiPercentage <= 95
                  ? "Hard"
                  : "Very hard";

  const unmetReasons = [...unmetCriteria];
  if (!meetsPiCutoff && predictedPiCutoff !== null) {
    const safeCallScore = Number.isFinite(Number(piScoreForCutoff))
      ? Number(piScoreForCutoff).toFixed(2)
      : "N/A";
    unmetReasons.push(
      piCutoffType === "percentile"
        ? `CAT overall percentile ${
            piScoreForCutoff === null ? "not provided" : piScoreForCutoff
          } is below the predicted call cutoff ${predictedPiCutoff}`
        : `PI call score ${safeCallScore} is below the predicted call cutoff ${predictedPiCutoff.toFixed(2)}`,
    );
  }

  const academicBreakdown = Object.fromEntries(
    LEVELS.map((level) => [
      level,
      getAcademicScore(
        profile,
        slabs,
        level,
        "pi",
        piAcademicWeights[level],
      ).points,
    ]),
  );
  const academicDetails = Object.fromEntries(
    ["pi", "cs"].map((evaluation) => {
      const levelWeights =
        evaluation === "pi" ? piAcademicWeights : csAcademicWeights;
      return [
        evaluation,
        Object.fromEntries(
          LEVELS.map((level) => [
            level,
            getAcademicScore(
              profile,
              slabs,
              level,
              evaluation,
              levelWeights[level],
            ),
          ]),
        ),
      ];
    }),
  );

  const piBreakdown = buildBreakdown(
    piCalculation,
    piDiversity.bonus,
    weightValue(piWeight, "diversity_weight"),
  );
  const csBreakdown = buildBreakdown(
    csCalculation,
    csDiversity.bonus,
    weightValue(csWeight, "diversity_weight"),
  );

  return {
    institute,
    eligibleForCall,
    isEligible,
    clearedSectionals,
    unmetCriteria,
    unmetReasons,
    calculatedPiScore,
    calculatedCsScore,
    csScoreAtFullGdpi: csAtFullGdpi,
    targetPiCutoff: predictedPiCutoff,
    latestPiCutoff,
    rawPiCutoff,
    targetPiCutoffType: piCutoffType,
    piCutoffYear: predictedPiCutoffYear,
    latestPiCutoffYear,
    piCutoffHistory,
    projectedPiCutoff: predictedPiCutoff,
    piCutoffProjectedYear: predictedPiCutoffYear,
    piCutoffProjectionMethod: piCutoffProjection.method,
    piCutoffHasProjection: piCutoffProjection.method !== "Latest Cutoff",
    piScoreForCutoff,
    piCatOption,
    csCatOption,
    targetCsCutoff: csCutoffOn100,
    rawTargetCsCutoff: rawCsCutoff,
    csCutoffYear: isPresent(csCutoff?.year) ? number(csCutoff.year) : null,
    postPi,
    waitlist,
    csCutoffHistory,
    projectedCsCutoff: csCutoffProjection.value ?? csCutoffOn100,
    csCutoffProjectedYear: csCutoffProjection.projectedYear,
    csCutoffProjectionMethod: csCutoffProjection.method,
    csHasProjectedCutoff: csCutoffProjection.method !== "Latest Cutoff",
    chanceTier,
    chancePercentage: finalChance,
    isBorderlineCall,
    callCutoffGap,
    conversionChanceTier,
    conversionChancePercentage,
    requiredGdPiPoints,
    requiredGdPiPercentage,
    difficultyTier,
    difficultyLabel: unreachable ? "Unreachable" : difficultyTier,
    gdpiStatus,
    unreachable,
    gdpiWeight,
    gdpiContributionAtFull,
    scoreBreakdown: {
      CAT: piCalculation.components.cat ?? 0,
      VARC: piCalculation.components.varc ?? 0,
      DILR: piCalculation.components.dilr ?? 0,
      QA: piCalculation.components.qa ?? 0,
      Academics: LEVELS.reduce(
        (total, level) => total + number(piCalculation.points[level]),
        0,
      ),
      "Work-Ex": piCalculation.components.workEx ?? 0,
      Diversity: piDiversity.bonus * piCalculation.factor,
      "Diversity CS": csDiversity.bonus * csCalculation.factor,
      "Academic CS": LEVELS.reduce(
        (total, level) => total + number(csCalculation.points[level]),
        0,
      ),
    },
    piBreakdown,
    csBreakdown,
    piWeight,
    csWeight,
    piDiversity,
    csDiversity,
    academicBreakdown,
    academicDetails,
    sectionalCutoff: sectional,
    piCutoff,
    csCutoff,
    pwdCutoffNote,
    weightNormalization: {
      pi: {
        totalWeight: piCalculation.totalWeight,
        rawTotalWeight: piCalculation.totalWeight,
        factor: piCalculation.factor,
        normalized: piCalculation.normalized,
      },
      cs: {
        totalWeight: csCalculation.totalWeight,
        rawTotalWeight: csCalculation.totalWeight,
        factor: csCalculation.factor,
        normalized: csCalculation.normalized,
      },
    },
    levelLabels: LEVEL_LABELS,
  };
}

/**
 * Target difficulty labels. Raw scaled-score targets are converted to their
 * expected percentile first so the same bands apply to both score types.
 */
const rawCatScoreTargetLabel = (score) => {
  const value = finiteNumber(score);
  if (value === null) return null;
  if (value > TOTAL_CAT_MAX_MARKS) return "Impossible";
  return percentileTargetLabel(catScoreToExpectedPercentile(value));
};

const percentileTargetLabel = (percentile) => {
  const value = finiteNumber(percentile);
  if (value === null) return null;
  if (value < 70) return "Very Easy";
  if (value < 85) return "Easy";
  if (value <= 93) return "Moderate";
  if (value <= 97) return "Hard";
  if (value <= 100) return "Stretch/High target";
  return "Impossible";
};

const targetFlagFor = ({ targetPercentile, targetScaledScore }) => {
  if (finiteNumber(targetPercentile) !== null) {
    return percentileTargetLabel(targetPercentile);
  }
  return rawCatScoreTargetLabel(targetScaledScore);
};

const sectionalTargets = (row) => {
  if (!row) return null;
  return {
    varc: finiteNumber(row.min_varc),
    dilr: finiteNumber(row.min_dilr),
    qa: finiteNumber(row.min_qa),
    class10: finiteNumber(row.min_10),
    class12: finiteNumber(row.min_12),
    graduation: finiteNumber(row.min_grad),
  };
};

const sectionalPercentileFloor = (targets) => {
  if (!targets) return null;
  const values = [targets.varc, targets.dilr, targets.qa].filter(
    (value) => value !== null,
  );
  return values.length ? Math.max(...values) : null;
};

const buildTargetProfileBreakdown = (calculation, diversity, factor) => {
  const items = [];
  const applicationRatingWeight = number(
    calculation?.weights?.appRating,
  );
  if (applicationRatingWeight > 0) {
    const rawPoints = number(calculation?.points?.appRating);
    items.push({
      key: "appRating",
      label: "Application rating",
      points: rawPoints * factor,
      maxPoints: applicationRatingWeight * factor,
      rawPoints,
    });
  }
  LEVELS.forEach((level) => {
    const weight = number(calculation?.weights?.[level]);
    if (!(weight > 0)) return;
    const rawPoints = number(calculation?.points?.[level]);
    items.push({
      key: level,
      label: LEVEL_LABELS[level],
      points: rawPoints * factor,
      maxPoints: weight * factor,
      rawPoints,
    });
  });

  const workWeight = number(calculation?.weights?.workEx);
  if (workWeight > 0) {
    const rawPoints = (number(calculation?.components?.workEx) / 100) * workWeight;
    items.push({
      key: "workEx",
      label: "Work experience",
      points: rawPoints * factor,
      maxPoints: workWeight * factor,
      rawPoints,
    });
  }

  const pgProfWeight = number(calculation?.weights?.pgProf);
  if (pgProfWeight > 0) {
    const rawPoints =
      (number(calculation?.components?.pgProf) / 100) * pgProfWeight;
    items.push({
      key: "pgProf",
      label: COMPONENT_LABELS.pgProf,
      points: rawPoints * factor,
      maxPoints: pgProfWeight * factor,
      rawPoints,
    });
  }

  const diversityWeight = number(calculation?.weights?.diversity);
  if (diversityWeight > 0 || diversity.bonus > 0) {
    const points = diversity.bonus * factor;
    items.push({
      key: "diversity",
      label: "Diversity",
      points,
      maxPoints: Math.max(diversityWeight * factor, points),
      rawPoints: diversity.bonus,
    });
  }

  return items;
};

/**
 * Invert the Pre-PI call cutoff for aspirants who have not taken CAT yet.
 * Both modes use the same projected cutoff; this mode works back to the CAT
 * score needed for that threshold.
 */
function evaluateInstituteTarget(profile = {}, instituteBundle = {}) {
  profile = profile ?? {};
  instituteBundle = instituteBundle ?? {};

  const institute =
    instituteBundle.institute ??
    (isPresent(instituteBundle.institute_id) ? instituteBundle : null);
  const instituteId = institute?.institute_id;
  const category = baseProfileCategory(profile);

  const slabs = matchingRows(
    rows(instituteBundle, "academicSlabs", "academic_slabs"),
    instituteId,
  );
  const piWeight =
    matchingRows(
      rows(instituteBundle, "piWeightage", "pi_weightage"),
      instituteId,
    )[0] ?? null;
  const piCutoffRows = rows(
    instituteBundle,
    "piCutoffs",
    "pi_cutoffs",
  );
  const piCutoffResolution = resolveCutoffCategory(
    piCutoffRows,
    instituteId,
    profile,
    "call_cutoff_score",
  );
  const piCutoff = latestCutoff(
    piCutoffRows,
    instituteId,
    piCutoffResolution.category,
    "call_cutoff_score",
  );
  const sectionalRows = rows(
    instituteBundle,
    "sectionalCutoffs",
    "sectional_cutoffs",
  );
  const sectionalResolution = resolveSectionalCategory(
    sectionalRows,
    instituteId,
    profile,
  );
  const sectional = findCategoryRow(
    sectionalRows,
    instituteId,
    sectionalResolution.category,
  );
  const pwdFallbackStages = [];
  if (piCutoffResolution.pwdFallback) {
    pwdFallbackStages.push("PI call cutoff");
  }
  if (sectionalResolution.pwdFallback) {
    pwdFallbackStages.push("sectional cutoffs");
  }
  const pwdCutoffNote = buildPwdCutoffNote(profile, pwdFallbackStages);
  const sectionals = sectionalTargets(sectional);
  const sectionalFloor = sectionalPercentileFloor(sectionals);
  const cutoffType = normalizeCutoffType(piCutoff);
  const rawCutoff = isPresent(piCutoff?.call_cutoff_score)
    ? number(piCutoff.call_cutoff_score)
    : null;
  const latestCutoffValue =
    rawCutoff === null ? null : toHundredScale(rawCutoff);
  const cutoffYear = isPresent(piCutoff?.year) ? number(piCutoff.year) : null;
  const cutoffCategory = normalizeCategory(piCutoff?.category ?? category);
  const requestedCategory = piCutoffResolution.category;
  const categoryFallback =
    Boolean(piCutoff) && cutoffCategory !== requestedCategory;

  const cutoffRows = piCutoffRows;
  const history = cutoffHistory(
    cutoffRows,
    instituteId,
    requestedCategory,
    "call_cutoff_score",
    { cutoffType },
  );
  const allHistory = cutoffHistory(
    cutoffRows,
    instituteId,
    requestedCategory,
    "call_cutoff_score",
  );
  const projection = projectTargetCutoff(history, { cutoffType });
  const effectiveCutoff = projection.value ?? latestCutoffValue;

  const base = {
    institute,
    mode: "target",
    targetPercentile: null,
    targetScaledScore: null,
    targetPercentileEquivalent: null,
    targetScorePercent: null,
    targetCutoff: effectiveCutoff,
    targetCutoffType: cutoffType,
    targetCutoffYear: cutoffYear,
    targetProjectedYear: projection.projectedYear,
    targetCategory: cutoffCategory,
    targetSectionals: sectionals,
    targetSectionalMax: sectionalFloor,
    targetFlag: null,
    targetNote: "",
    pwdCutoffNote,
    target: {
      available: false,
      method: "N/A",
      cutoff: effectiveCutoff,
      latestCutoff: latestCutoffValue,
      cutoffType,
      cutoffYear,
      projectedYear: projection.projectedYear,
      cutoffMethod: projection.method,
      cutoffYears: projection.years,
      cutoffHistory: allHistory.map((row) => ({
        year: row.year,
        value: row.value,
        cutoffType: row.cutoffType,
      })),
      projectedCutoff: projection.value ?? latestCutoffValue,
      hasProjectedCutoff: projection.method !== "Latest Cutoff",
      category: cutoffCategory,
      requestedCategory,
      categoryFallback,
      sectional: sectionals,
      sectionalFloor,
      note: "",
      targetPercentileEquivalent: null,
    },
    sectionalCutoff: sectional,
  };

  if (rawCutoff === null || latestCutoffValue === null) {
    const note = `No PI call cutoff data is available for ${category} at this institute.`;
    return {
      ...base,
      targetNote: note,
      target: {
        ...base.target,
        available: false,
        note,
        reason: note,
      },
    };
  }

  const categoryNote = categoryFallback
    ? `${category} cutoff data was unavailable; using the ${cutoffCategory} cutoff.`
    : "";
  const projectionNote =
    projection.method !== "Latest Cutoff"
      ? `${projection.method} projection for ${projection.projectedYear} from ${projection.years.join(
          "–",
        )}: ${projection.note}`
      : "";

  if (cutoffType === "percentile") {
    const targetPercentile = Math.min(
      99.99,
      Math.max(0, Math.max(effectiveCutoff, sectionalFloor ?? 0)),
    );
    const flag = targetFlagFor({
      targetPercentile,
      targetScaledScore: null,
    });
    const notes = [
      `Direct ${effectiveCutoff.toFixed(2)} percentile call cutoff${
        cutoffYear ? ` (${cutoffYear})` : ""
      }.`,
      sectionalFloor !== null
        ? `Sectional percentile floor: ${sectionalFloor.toFixed(2)}.`
        : "",
      categoryNote,
      projectionNote,
    ].filter(Boolean);
    const note = notes.join(" ");

    return {
      ...base,
      targetPercentile,
      targetScorePercent: targetPercentile,
      targetFlag: flag,
      targetNote: note,
      target: {
        ...base.target,
        available: true,
        method: "direct-percentile",
        cutoff: effectiveCutoff,
        targetPercentile,
        targetScaledScore: null,
        flag,
        note,
        feasible: true,
        profilePoints: null,
        profileShare: null,
        requiredCatPoints: null,
        requiredCatComponentPercent: null,
        profileBreakdown: [],
        missingAcademics: false,
      },
    };
  }

  if (!piWeight) {
    const note = `No PI weightage data is available for ${cutoffCategory} at this institute, so the composite cutoff cannot be inverted.`;
    return {
      ...base,
      targetNote: note,
      target: {
        ...base.target,
        available: false,
        note,
        reason: note,
      },
    };
  }

  const catOption = normalizeCatOption(piWeight?.cat_option_pi, "scaled");
  const zeroCatProfile = {
    ...profile,
    cat_percentile: 0,
    cat_overall: 0,
    cat_scaled_score: 0,
    overall_marks: 0,
    varc_percentile: 0,
    dilr_percentile: 0,
    qa_percentile: 0,
    varc_marks: 0,
    dilr_marks: 0,
    qa_marks: 0,
  };
  const calculation = scoreComponents({
    profile: zeroCatProfile,
    weightRow: piWeight,
    slabs,
    evaluation: "pi",
    catOption,
  });
  const catWeightTotal = ["cat", "varc", "dilr", "qa"].reduce(
    (total, key) => total + number(calculation.weights?.[key]),
    0,
  );

  if (catWeightTotal <= 0) {
    const note = `No CAT weightage is available for ${cutoffCategory} at this institute, so a target CAT score cannot be calculated.`;
    return {
      ...base,
      targetNote: note,
      target: {
        ...base.target,
        available: false,
        note,
        reason: note,
      },
    };
  }

  const diversity = collectDiversity(
    profile,
    rows(instituteBundle, "diversityPoints", "diversity_points"),
    instituteId,
    "pi",
  );
  const factor = calculation.factor;
  const catCapacity = catWeightTotal * factor;
  const profilePoints = calculation.score + diversity.bonus * factor;
  const requiredCatPoints = effectiveCutoff - profilePoints;
  const rawComponentPercent =
    catCapacity > 0 ? (requiredCatPoints / catCapacity) * 100 : null;
  const requiredCatComponentPercent =
    rawComponentPercent === null ? null : clamp(rawComponentPercent, 0, 100);
  const feasible = requiredCatPoints <= catCapacity + 0.000001;
  const profileShare =
    effectiveCutoff > 0 ? profilePoints / effectiveCutoff : null;
  const rawTargetPercentile =
    catOption === "percentile" ? requiredCatComponentPercent : null;
  const targetPercentile =
    rawTargetPercentile === null
      ? null
      : clamp(Math.max(rawTargetPercentile, sectionalFloor ?? 0), 0, 99.99);
  const targetScaledScore =
    catOption === "scaled" && requiredCatComponentPercent !== null
      ? clamp(
          (requiredCatComponentPercent / 100) * TOTAL_CAT_MAX_MARKS,
          0,
          TOTAL_CAT_MAX_MARKS,
        )
      : null;
  const targetScorePercent =
    targetPercentile !== null
      ? targetPercentile
      : targetScaledScore !== null
        ? (targetScaledScore / TOTAL_CAT_MAX_MARKS) * 100
        : null;
  const targetPercentileEquivalent =
    targetScaledScore !== null
      ? catScoreToExpectedPercentile(targetScaledScore)
      : null;
  const flag = targetFlagFor({
    targetPercentile,
    targetScaledScore,
  });
  const profileBreakdown = buildTargetProfileBreakdown(
    calculation,
    diversity,
    factor,
  );
  const hasAcademicInputs = [
    "class_10_percentage",
    "class_12_percentage",
    "graduation_percentage",
  ].some((field) => finiteNumber(profile?.[field]) !== null);
  const missingAcademics = !hasAcademicInputs;

  const notes = [];
  if (catOption === "percentile" && targetPercentile !== null) {
    notes.push(
      `About ${targetPercentile.toFixed(2)} CAT percentile needed after your profile contributes ${profilePoints.toFixed(
        2,
      )} of the ${effectiveCutoff.toFixed(2)} call cutoff.`,
    );
  } else if (targetScaledScore !== null) {
    const equivalentText =
      targetPercentileEquivalent !== null
        ? ` (≈ ${targetPercentileEquivalent.toFixed(1)} expected percentile)`
        : "";
    notes.push(
      `About ${targetScaledScore.toFixed(1)} raw cat score needed${equivalentText} after your profile contributes ${profilePoints.toFixed(
        2,
      )} of the ${effectiveCutoff.toFixed(2)} call cutoff.`,
    );
  }
  if (sectionalFloor !== null && targetPercentile !== null) {
    notes.push(`Sectional minimums require at least ${sectionalFloor.toFixed(2)} percentile.`);
  } else if (sectionalFloor !== null) {
    notes.push(
      `Sectional percentile minimums also apply (highest: ${sectionalFloor.toFixed(
        2,
      )}); the raw cat score target assumes even sectional performance.`,
    );
  }
  if (!feasible) {
    notes.push("Even a perfect CAT component would leave a gap with the current profile.");
  } else if (requiredCatPoints <= 0) {
    notes.push("Your profile points already meet this composite cutoff.");
  }
  if (missingAcademics) {
    notes.push("Add 10th/12th/graduation percentages to sharpen this target.");
  }
  if (categoryNote) notes.push(categoryNote);
  if (projectionNote) notes.push(projectionNote);
  const note = notes.join(" ");

  return {
    ...base,
    targetPercentile,
    targetScaledScore,
    targetPercentileEquivalent,
    targetScorePercent,
    targetFlag: flag,
    targetNote: note,
    target: {
      ...base.target,
      available: true,
      method: "composite",
      cutoff: effectiveCutoff,
      targetPercentile,
      targetScaledScore,
      targetPercentileEquivalent,
      catOption,
      catWeightTotal,
      factor,
      profilePoints,
      profileShare,
      requiredCatPoints,
      requiredCatComponentPercent,
      targetScorePercent,
      flag,
      note,
      feasible,
      profileBreakdown,
      missingAcademics,
    },
  };
}

const TARGET_FLAG_ORDER = {
  "Very Easy": 0,
  Easy: 1,
  Moderate: 2,
  Hard: 3,
  "Stretch/High target": 4,
  Impossible: 5,
};

const compareTargets = (left, right) => {
  const leftRank = TARGET_FLAG_ORDER[left?.targetFlag] ?? 6;
  const rightRank = TARGET_FLAG_ORDER[right?.targetFlag] ?? 6;
  return (
    leftRank - rightRank ||
    String(left?.institute?.institute_name ?? "").localeCompare(
      String(right?.institute?.institute_name ?? ""),
    )
  );
};

const compareActual = (left, right) =>
  Number(right.eligibleForCall) - Number(left.eligibleForCall) ||
  right.chancePercentage - left.chancePercentage ||
  right.calculatedPiScore - left.calculatedPiScore ||
  (DIFFICULTY_ORDER[left.difficultyTier] ?? 6) -
    (DIFFICULTY_ORDER[right.difficultyTier] ?? 6);

export function rankInstitutesForStudent(
  profilesOrSingleProfile = {},
  allDataBundles = {},
  options = {},
) {
  const mode = options?.mode === "target" ? "target" : "actual";
  const evaluate = mode === "target" ? evaluateInstituteTarget : evaluateInstitute;
  const compare = mode === "target" ? compareTargets : compareActual;

  if (Array.isArray(profilesOrSingleProfile)) {
    return profilesOrSingleProfile.map((profile) =>
      rankInstitutesForStudent(profile, allDataBundles, options),
    );
  }

  if (Array.isArray(allDataBundles)) {
    return allDataBundles
      .filter(Boolean)
      .map((bundle) => evaluate(profilesOrSingleProfile ?? {}, bundle))
      .sort(compare);
  }

  const institutes = Array.isArray(allDataBundles?.institutes)
    ? allDataBundles.institutes.filter(Boolean)
    : allDataBundles?.institute
      ? [allDataBundles.institute]
      : [];
  return institutes
    .map((institute) =>
      evaluate(
        profilesOrSingleProfile ?? {},
        makeBundle(allDataBundles, institute),
      ),
    )
    .sort(compare);
}

