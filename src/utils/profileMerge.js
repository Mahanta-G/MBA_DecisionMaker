import { getWriteClient } from "@/utils/serverSupabase";
import { PROFILE_DETAIL_COLUMNS } from "@/utils/profileData";

const PROFILE_MERGE_FIELDS = [
  "category",
  "gender",
  "academic_stream",
  "professional_qualification",
  ...PROFILE_DETAIL_COLUMNS,
];
const PROFILE_MERGE_SELECT = [
  "user_id",
  "username",
  "email",
  ...PROFILE_MERGE_FIELDS,
].join(",");

function shouldAdoptValue(current, incoming) {
  if (incoming === null || incoming === undefined || incoming === "") {
    return false;
  }
  if (current === null || current === undefined || current === "") {
    return true;
  }
  if (
    typeof current === "number" &&
    current === 0 &&
    typeof incoming === "number" &&
    incoming !== 0
  ) {
    return true;
  }
  return false;
}

function normalizeEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, "\\$&");
}

/**
 * Merge profile fields from other rows that share the same email into the
 * current auth user's profile. Existing values on the current row win; missing
 * values are filled from the matching email rows.
 */
export function mergeProfileRows(currentRow, otherRows, userId, email) {
  const merged = { ...(currentRow ?? { user_id: userId }) };
  for (const row of otherRows) {
    for (const field of PROFILE_MERGE_FIELDS) {
      if (shouldAdoptValue(merged[field], row?.[field])) {
        merged[field] = row[field];
      }
    }
  }
  merged.user_id = userId;
  if (!merged.username) {
    const donor = otherRows.find((row) => row.username);
    if (donor) merged.username = donor.username;
  }
  const normalizedEmail = normalizeEmail(email);
  if (normalizedEmail) merged.email = normalizedEmail;
  merged.updated_at = new Date().toISOString();
  return merged;
}

export async function mergeSameEmailProfiles(user) {
  const userId = user?.id;
  const email = normalizeEmail(user?.email);
  if (!userId || !email) return { merged: false };

  const admin = getWriteClient();
  if (!admin) return { merged: false, error: new Error("Supabase is not configured.") };

  const { data, error } = await admin
    .from("user_profiles")
    .select(PROFILE_MERGE_SELECT)
    .ilike("email", escapeLikePattern(email));
  if (error) return { merged: false, error };

  const rows = (Array.isArray(data) ? data : []).filter(
    (row) => normalizeEmail(row?.email) === email,
  );
  if (!rows.length) return { merged: false };

  const current = rows.find((row) => row.user_id === userId) ?? null;
  const others = rows.filter((row) => row.user_id !== userId);
  if (!others.length) return { merged: false };

  const merged = mergeProfileRows(current, others, userId, email);
  let { error: upsertError } = await admin
    .from("user_profiles")
    .upsert(merged, { onConflict: "user_id" });

  // Username is unique across profiles. If adopting a donor username collides
  // with the donor row, keep the merged data and let the user set it manually.
  if (upsertError && merged.username) {
    const withoutUsername = { ...merged };
    delete withoutUsername.username;
    const retry = await admin
      .from("user_profiles")
      .upsert(withoutUsername, { onConflict: "user_id" });
    upsertError = retry.error;
  }

  return upsertError ? { merged: false, error: upsertError } : { merged: true };
}
