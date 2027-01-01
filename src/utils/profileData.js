const PROFILE_DETAIL_FIELDS = [
  "cat_overall",
  "cat_percentile",
  "overall_marks",
  "cat_scaled_score",
  "varc_percentile",
  "dilr_percentile",
  "qa_percentile",
  "varc_marks",
  "dilr_marks",
  "qa_marks",
];

const ACADEMIC_PROFILE_FIELDS = [
  "class_10_percentage",
  "class_12_percentage",
  "graduation_percentage",
  "masters_percentage",
];

const PROFILE_FLAG_FIELDS = [
  "has_masters",
  "is_ini",
  "has_diversity_leadership",
  "has_prof_qualification",
  "is_non_engg",
  "is_pwd",
];

export const PROFILE_DETAIL_COLUMNS = [
  ...PROFILE_DETAIL_FIELDS,
  ...ACADEMIC_PROFILE_FIELDS,
  "work_ex_months",
  ...PROFILE_FLAG_FIELDS,
];

function hasFiniteNumber(value) {
  if (value === null || value === undefined || value === "") return false;
  return Number.isFinite(Number(value));
}

function hasEnabledFlag(value) {
  return value === true || value === 1 || value === "1" || value === "true";
}

export function hasProfileData(profile) {
  if (!profile) return false;
  return PROFILE_DETAIL_FIELDS.some((field) => hasFiniteNumber(profile[field]));
}

export function hasUserProfileDetails(profile) {
  if (!profile) return false;
  if (hasProfileData(profile)) return true;
  if (ACADEMIC_PROFILE_FIELDS.some((field) => hasFiniteNumber(profile[field]))) {
    return true;
  }
  if (Number(profile.work_ex_months) > 0) return true;
  return PROFILE_FLAG_FIELDS.some((field) => hasEnabledFlag(profile[field]));
}
