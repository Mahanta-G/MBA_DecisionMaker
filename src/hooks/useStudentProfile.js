"use client";

import { startTransition, useEffect, useRef, useState } from "react";
import { supabase } from "@/utils/supabaseClient";

export const PROFILE_STORAGE_KEY = "cat_helper_guest_profile";
const CATEGORIES = ["GEN", "OBC", "EWS", "SC", "ST"];
const NUMERIC_FIELDS = [
  "cat_overall",
  "varc_percentile",
  "dilr_percentile",
  "qa_percentile",
  "varc_marks",
  "dilr_marks",
  "qa_marks",
  "overall_marks",
  "class_10_percentage",
  "class_12_percentage",
  "graduation_percentage",
  "work_ex_months",
];
const DIVERSITY_FIELDS = [
  "has_masters",
  "is_ini",
  "has_diversity_leadership",
  "has_prof_qualification",
  "is_non_engg",
];
const USER_PROFILE_COLUMNS = [
  "cat_overall",
  "varc_percentile",
  "dilr_percentile",
  "qa_percentile",
  "varc_marks",
  "dilr_marks",
  "qa_marks",
  "overall_marks",
  "class_10_percentage",
  "class_12_percentage",
  "graduation_percentage",
  "gender",
  "academic_stream",
  "professional_qualification",
  "work_ex_months",
  ...DIVERSITY_FIELDS,
];

/** @type {Record<string, string | number | null>} */
export const EMPTY_PROFILE = {
  category: "GEN",
  cat_overall: null,
  varc_percentile: null,
  dilr_percentile: null,
  qa_percentile: null,
  varc_marks: null,
  dilr_marks: null,
  qa_marks: null,
  overall_marks: null,
  class_10_percentage: null,
  class_12_percentage: null,
  graduation_percentage: null,
  gender: "Male",
  academic_stream: "Engineering",
  professional_qualification: "None",
  work_ex_months: 0,
  has_masters: 0,
  is_ini: 0,
  has_diversity_leadership: 0,
  has_prof_qualification: 0,
  is_non_engg: 0,
};

const toNumberOrNull = (value, fallback = null) => {
  if (value === null || value === undefined || value === "") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const toSmallIntFlag = (value) =>
  value === true ||
  value === 1 ||
  value === "1" ||
  value === "yes" ||
  value === "true"
    ? 1
    : 0;

const normalizeGender = (value) => {
  const normalized = String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  return ["nonmale", "female", "woman", "women", "nonbinary"].includes(normalized)
    ? "Non_Male"
    : "Male";
};

const hasWindow = () => typeof window !== "undefined";

export function normalizeStudentProfile(profile) {
  const source = profile && typeof profile === "object" ? profile : {};
  const normalized = { ...EMPTY_PROFILE };

  NUMERIC_FIELDS.forEach((field) => {
    const fallback = field === "work_ex_months" ? 0 : null;
    const value = toNumberOrNull(source[field], fallback);
    normalized[field] =
      field === "work_ex_months" && value !== null ? Math.max(0, value) : value;
  });
  DIVERSITY_FIELDS.forEach((field) => {
    normalized[field] = toSmallIntFlag(source[field]);
  });

  normalized.category = CATEGORIES.includes(
    String(source.category ?? "").toUpperCase(),
  )
    ? String(source.category).toUpperCase()
    : EMPTY_PROFILE.category;
  normalized.gender = normalizeGender(source.gender);
  normalized.academic_stream =
    typeof source.academic_stream === "string" && source.academic_stream.trim()
      ? source.academic_stream.trim()
      : EMPTY_PROFILE.academic_stream;
  normalized.professional_qualification =
    typeof source.professional_qualification === "string" &&
    source.professional_qualification.trim()
      ? source.professional_qualification.trim()
      : EMPTY_PROFILE.professional_qualification;

  return normalized;
}

export function readGuestProfile() {
  if (!hasWindow()) return { ...EMPTY_PROFILE };
  try {
    const cached = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!cached) return { ...EMPTY_PROFILE };
    return normalizeStudentProfile(JSON.parse(cached));
  } catch {
    try {
      window.localStorage.removeItem(PROFILE_STORAGE_KEY);
    } catch {
      // Ignore storage cleanup failures in restricted browsing modes.
    }
    return { ...EMPTY_PROFILE };
  }
}

export function writeGuestProfile(profile) {
  const normalized = normalizeStudentProfile(profile);
  if (hasWindow()) {
    try {
      window.localStorage.setItem(
        PROFILE_STORAGE_KEY,
        JSON.stringify(normalized),
      );
    } catch {
      // Private browsing or a full storage quota should never break the form.
    }
  }
  return normalized;
}

export function createUserProfilePayload(profile, userId) {
  const normalized = normalizeStudentProfile(profile);
  const payload = Object.fromEntries(
    USER_PROFILE_COLUMNS.map((column) => [column, normalized[column]]),
  );
  return {
    ...payload,
    user_id: userId,
    updated_at: new Date().toISOString(),
  };
}

export function hasProfileData(profile) {
  if (!profile) return false;
  return [
    "cat_overall",
    "overall_marks",
    "varc_percentile",
    "dilr_percentile",
    "qa_percentile",
    "varc_marks",
    "dilr_marks",
    "qa_marks",
  ].some((field) => {
    if (
      profile[field] === null ||
      profile[field] === undefined ||
      profile[field] === ""
    ) {
      return false;
    }
    return Number.isFinite(Number(profile[field]));
  });
}

export async function syncUserProfileForUser(userId) {
  if (!supabase) {
    return { profile: null, error: new Error("Supabase is not configured.") };
  }

  const guestProfile = readGuestProfile();
  const { data, error } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) return { profile: null, error };

  // `category` is intentionally client-only. Preserve the guest selection when
  // a database row is hydrated, because user_profiles does not store it.
  const profile = data
    ? {
        ...normalizeStudentProfile(data),
        category: guestProfile.category,
      }
    : guestProfile;

  writeGuestProfile(profile);

  const { error: upsertError } = await supabase
    .from("user_profiles")
    .upsert(createUserProfilePayload(profile, userId), {
      onConflict: "user_id",
    });
  if (upsertError) return { profile, error: upsertError };

  return { profile, error: null };
}

export function useStudentProfile() {
  const [profile, setProfileState] = useState(EMPTY_PROFILE);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState("");
  const cloudQueue = useRef(Promise.resolve());
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    startTransition(() => setProfileState(readGuestProfile()));

    if (!supabase) {
      startTransition(() => setLoading(false));
      return () => {
        mounted.current = false;
      };
    }

    const syncSession = async (session) => {
      if (!mounted.current) return;
      const authUser = session?.user ?? null;
      setUser(authUser);

      if (!authUser) {
        startTransition(() => {
          setProfileState(readGuestProfile());
          setProfileError("");
          setLoading(false);
        });
        return;
      }

      const { profile: savedProfile, error } = await syncUserProfileForUser(
        authUser.id,
      );
      if (!mounted.current) return;
      if (error) {
        console.error("Profile sync failed:", error.message);
        setProfileError(error.message);
      } else {
        setProfileState(savedProfile);
        setProfileError("");
      }
      setLoading(false);
    };

    supabase.auth.getSession().then(({ data }) => syncSession(data.session));
    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, session) => syncSession(session),
    );

    return () => {
      mounted.current = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const setProfile = (patch) => {
    setProfileState((previous) => {
      const next =
        typeof patch === "function" ? patch(previous) : { ...previous, ...patch };
      const normalized = writeGuestProfile(next);

      if (supabase && user) {
        // Keep cloud writes in submission order, so a fast later edit cannot be
        // overwritten by a slower earlier request.
        cloudQueue.current = cloudQueue.current
          .catch(() => {})
          .then(async () => {
            const { error } = await supabase
              .from("user_profiles")
              .upsert(createUserProfilePayload(normalized, user.id), {
                onConflict: "user_id",
              });
            if (!mounted.current) return;
            if (error) {
              console.error("Profile save failed:", error.message);
              setProfileError(error.message);
            } else {
              setProfileError("");
            }
          });
      }
      return normalized;
    });
  };

  return { profile, setProfile, user, loading, profileError };
}
