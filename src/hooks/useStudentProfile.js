"use client";

import { startTransition, useEffect, useRef, useState } from "react";
import { supabase } from "@/utils/supabaseClient";
import { resolveAuthUser } from "@/utils/auth";
import { TEST_AUTH_EVENT, readTestUser } from "@/utils/testAuth";
import { hasUserProfileDetails } from "@/utils/profileData";

const PROFILE_STORAGE_KEY = "cat_helper_guest_profile";
const ACCOUNT_PROFILE_STORAGE_PREFIX = "cat_helper_account_profile:";
const CATEGORIES = ["GEN", "OBC", "EWS", "SC", "ST"];
const NUMERIC_FIELDS = [
  "cat_overall",
  "cat_percentile",
  "varc_percentile",
  "dilr_percentile",
  "qa_percentile",
  "varc_marks",
  "dilr_marks",
  "qa_marks",
  "overall_marks",
  "cat_scaled_score",
  "class_10_percentage",
  "class_12_percentage",
  "graduation_percentage",
  "masters_percentage",
  "work_ex_months",
];
const DIVERSITY_FIELDS = [
  "has_masters",
  "is_ini",
  "has_diversity_leadership",
  "has_prof_qualification",
  "is_non_engg",
  "is_pwd",
];
const USER_PROFILE_COLUMNS = [
  "username",
  "email",
  "full_name",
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
  "masters_percentage",
  "gender",
  "academic_stream",
  "professional_qualification",
  "work_ex_months",
  ...DIVERSITY_FIELDS,
];

/** @type {Record<string, string | number | null>} */
export const EMPTY_PROFILE = {
  category: "GEN",
  username: "",
  email: "",
  full_name: "",
  cat_overall: null,
  cat_percentile: null,
  varc_percentile: null,
  dilr_percentile: null,
  qa_percentile: null,
  varc_marks: null,
  dilr_marks: null,
  qa_marks: null,
  overall_marks: null,
  cat_scaled_score: null,
  class_10_percentage: null,
  class_12_percentage: null,
  graduation_percentage: null,
  masters_percentage: null,
  gender: "Male",
  academic_stream: "Engineering",
  professional_qualification: "None",
  work_ex_months: 0,
  has_masters: 0,
  is_ini: 0,
  has_diversity_leadership: 0,
  has_prof_qualification: 0,
  is_non_engg: 0,
  is_pwd: 0,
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

const normalizeUsername = (value) =>
  typeof value === "string" ? value.trim() : "";

const normalizeEmail = (value) =>
  typeof value === "string" ? value.trim() : "";

const normalizeFullName = (value) =>
  typeof value === "string" ? value.trim() : "";

function normalizeStudentProfile(profile) {
  const source = profile && typeof profile === "object" ? profile : {};
  const normalized = { ...EMPTY_PROFILE };

  NUMERIC_FIELDS.forEach((field) => {
    const fallback = field === "work_ex_months" ? 0 : null;
    const value = toNumberOrNull(source[field], fallback);
    normalized[field] =
      field === "work_ex_months" && value !== null ? Math.max(0, value) : value;
  });
  if (normalized.cat_overall === null && normalized.cat_percentile !== null) {
    normalized.cat_overall = normalized.cat_percentile;
  }
  if (normalized.overall_marks === null && normalized.cat_scaled_score !== null) {
    normalized.overall_marks = normalized.cat_scaled_score;
  }
  DIVERSITY_FIELDS.forEach((field) => {
    normalized[field] = toSmallIntFlag(source[field]);
  });
  normalized.username = normalizeUsername(source.username);
  normalized.email = normalizeEmail(source.email);
  normalized.full_name = normalizeFullName(
    source.full_name ?? source.display_name ?? source.name,
  );

  const rawCategory = String(source.category ?? "").trim().toUpperCase();
  const legacyPwdCategory = rawCategory === "PWD";
  normalized.category =
    !legacyPwdCategory && CATEGORIES.includes(rawCategory)
      ? rawCategory
      : EMPTY_PROFILE.category;
  if (legacyPwdCategory) normalized.is_pwd = 1;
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

export function clearGuestProfile() {
  if (!hasWindow()) return;
  try {
    window.localStorage.removeItem(PROFILE_STORAGE_KEY);
  } catch {
    // Ignore storage cleanup failures in restricted browsing modes.
  }
}

function accountProfileStorageKey(userId) {
  return `${ACCOUNT_PROFILE_STORAGE_PREFIX}${String(userId ?? "")}`;
}

export function readAccountProfileCache(userId) {
  if (!hasWindow() || !userId) return { ...EMPTY_PROFILE };
  try {
    const cached = window.localStorage.getItem(accountProfileStorageKey(userId));
    if (!cached) return { ...EMPTY_PROFILE };
    return normalizeStudentProfile(JSON.parse(cached));
  } catch {
    try {
      window.localStorage.removeItem(accountProfileStorageKey(userId));
    } catch {
      // Ignore storage cleanup failures in restricted browsing modes.
    }
    return { ...EMPTY_PROFILE };
  }
}

export function writeAccountProfileCache(userId, profile) {
  const normalized = normalizeStudentProfile(profile);
  if (hasWindow() && userId) {
    try {
      window.localStorage.setItem(
        accountProfileStorageKey(userId),
        JSON.stringify(normalized),
      );
    } catch {
      // Private browsing or a full storage quota should never break the form.
    }
  }
  return normalized;
}

function readProfileForTestUser(testUser) {
  const cached = readAccountProfileCache(testUser.id);
  const guestProfile = readGuestProfile();
  const fallbackUsername =
    cached.username ||
    guestProfile.username ||
    normalizeUsername(testUser.user_metadata?.username);

  if (hasUserProfileDetails(cached)) {
    clearGuestProfile();
    return cached;
  }

  if (hasUserProfileDetails(guestProfile)) {
    const migrated = writeAccountProfileCache(testUser.id, {
      ...guestProfile,
      username: fallbackUsername,
    });
    clearGuestProfile();
    return migrated;
  }

  clearGuestProfile();
  return { ...cached, username: fallbackUsername };
}

function createUserProfilePayload(profile, userId) {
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

function isMissingProfileColumnError(error, columns) {
  if (!error) return false;
  const message = String(error.message ?? "");
  const isColumnError =
    error.code === "PGRST204" || /column|schema cache/i.test(message);
  if (!isColumnError) return false;
  return columns.some((column) =>
    new RegExp(`\\b${column}\\b`, "i").test(message),
  );
}

async function upsertUserProfileForUser(userId, profile) {
  if (!supabase) {
    return { error: new Error("Supabase is not configured.") };
  }
  const payload = createUserProfilePayload(profile, userId);
  const runUpsert = () =>
    supabase.from("user_profiles").upsert(payload, { onConflict: "user_id" });
  let { error } = await runUpsert();

  for (let attempt = 0; attempt < 3 && error; attempt += 1) {
    if (
      "username" in payload &&
      isMissingProfileColumnError(error, ["username"])
    ) {
      delete payload.username;
    } else if (
      ("email" in payload || "full_name" in payload) &&
      isMissingProfileColumnError(error, ["email", "full_name"])
    ) {
      delete payload.email;
      delete payload.full_name;
    } else if (
      "masters_percentage" in payload &&
      isMissingProfileColumnError(error, ["masters_percentage"])
    ) {
      delete payload.masters_percentage;
    } else if (
      "is_pwd" in payload &&
      isMissingProfileColumnError(error, ["is_pwd"])
    ) {
      delete payload.is_pwd;
    } else {
      break;
    }
    ({ error } = await runUpsert());
  }

  return { error };
}

export async function updateUserProfileFields(userId, fields = {}) {
  if (!supabase) {
    return { error: new Error("Supabase is not configured.") };
  }
  const payload = { ...fields, updated_at: new Date().toISOString() };
  const runUpdate = () =>
    supabase
      .from("user_profiles")
      .update(payload)
      .eq("user_id", userId)
      .select("user_id");
  let { data, error } = await runUpdate();

  for (let attempt = 0; attempt < 3 && error; attempt += 1) {
    if (
      "username" in payload &&
      isMissingProfileColumnError(error, ["username"])
    ) {
      delete payload.username;
    } else if (
      ("email" in payload || "full_name" in payload) &&
      isMissingProfileColumnError(error, ["email", "full_name"])
    ) {
      delete payload.email;
      delete payload.full_name;
    } else if (
      "masters_percentage" in payload &&
      isMissingProfileColumnError(error, ["masters_percentage"])
    ) {
      delete payload.masters_percentage;
    } else if (
      "is_pwd" in payload &&
      isMissingProfileColumnError(error, ["is_pwd"])
    ) {
      delete payload.is_pwd;
    } else {
      break;
    }
    ({ data, error } = await runUpdate());
  }

  if (error) return { error };
  if (Array.isArray(data) && data.length > 0) return { error: null };

  // No existing profile row: create one from the cached account profile.
  return upsertUserProfileForUser(userId, {
    ...readAccountProfileCache(userId),
    ...fields,
  });
}

export { hasProfileData } from "@/utils/profileData";

export async function syncUserProfileForUser(userId, options = {}) {
  if (!supabase) {
    return { profile: null, error: new Error("Supabase is not configured.") };
  }

  const requestedUsername = normalizeUsername(options?.username);
  const requestedEmail = normalizeEmail(options?.email);
  const requestedFullName = normalizeFullName(
    options?.fullName ?? options?.full_name ?? options?.displayName,
  );
  const requestedMetadata =
    options?.metadata && typeof options.metadata === "object"
      ? options.metadata
      : null;
  const guestProfile = readGuestProfile();
  const { data, error } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) return { profile: null, error };

  const dbProfile = data ? normalizeStudentProfile(data) : null;
  const dbHasDetails = hasUserProfileDetails(dbProfile);
  const guestHasDetails = hasUserProfileDetails(guestProfile);
  const dbUsername = normalizeUsername(data?.username);
  const username =
    dbUsername ||
    requestedUsername ||
    normalizeUsername(guestProfile.username);
  const email =
    requestedEmail ||
    dbProfile?.email ||
    normalizeEmail(guestProfile.email);
  const fullName =
    requestedFullName ||
    dbProfile?.full_name ||
    normalizeFullName(guestProfile.full_name) ||
    username;
  const identity = { email, full_name: fullName };

  // Existing account data always wins. Guest details are moved into a new or
  // still-empty account, then cleared so they are not shown after sign-out.
  let profile;
  if (dbHasDetails) {
    profile = {
      ...dbProfile,
      ...identity,
      category: guestProfile.category,
      username,
    };
  } else if (guestHasDetails) {
    profile = {
      ...guestProfile,
      ...identity,
      category: guestProfile.category,
      username,
    };
  } else {
    profile = {
      ...(dbProfile ?? guestProfile),
      ...identity,
      category: guestProfile.category,
      username,
    };
  }

  const { error: upsertError } = await upsertUserProfileForUser(
    userId,
    profile,
  );
  if (upsertError) return { profile, error: upsertError };

  const cachedProfile = writeAccountProfileCache(userId, profile);
  clearGuestProfile();

  // The database username is authoritative. If it was changed directly in
  // Supabase, mirror it back into Supabase Auth metadata so every page and
  // every device shows the same username.
  if (
    requestedMetadata &&
    dbUsername &&
    dbUsername !== normalizeUsername(requestedMetadata.username)
  ) {
    try {
      await supabase.auth.updateUser({
        data: { ...requestedMetadata, username: dbUsername },
      });
    } catch (error) {
      console.error(
        "Could not sync username to auth profile:",
        error?.message ?? error,
      );
    }
  }

  return { profile: cachedProfile, error: null };
}

export function useStudentProfile() {
  const [profile, setProfileState] = useState(EMPTY_PROFILE);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState("");
  const cloudQueue = useRef(Promise.resolve());
  const pendingCloudProfile = useRef(null);
  const cloudSaveTimer = useRef(null);
  const mounted = useRef(true);
  const authSyncId = useRef(0);

  useEffect(() => {
    mounted.current = true;
    startTransition(() => setProfileState(readGuestProfile()));

    const testUser = readTestUser();
    if (testUser) {
      const testProfile = readProfileForTestUser(testUser);
      startTransition(() => {
        setUser(testUser);
        setProfileState(testProfile);
        setProfileError("");
        setLoading(false);
      });
      return () => {
        mounted.current = false;
      };
    }

    if (!supabase) {
      startTransition(() => setLoading(false));
      return () => {
        mounted.current = false;
      };
    }

    const loadCachedProfile = async () => {
      const revision = authSyncId.current;
      try {
        const { data } = await supabase.auth.getSession();
        if (!mounted.current || revision !== authSyncId.current) return;
        const sessionUser = data?.session?.user;
        if (!sessionUser) return;
        const cachedProfile = readAccountProfileCache(sessionUser.id);
        const guestProfile = readGuestProfile();
        if (
          hasUserProfileDetails(cachedProfile) ||
          (!hasUserProfileDetails(guestProfile) && cachedProfile.username)
        ) {
          startTransition(() => setProfileState(cachedProfile));
        }
      } catch {
        // Keep the current guest/cache state if the local session check fails.
      }
    };
    void loadCachedProfile();

    const syncSession = async (session) => {
      if (!mounted.current) return;
      const syncId = ++authSyncId.current;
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

      const cachedProfile = readAccountProfileCache(authUser.id);
      if (hasUserProfileDetails(cachedProfile)) {
        startTransition(() => setProfileState(cachedProfile));
      }

      const metadata = authUser.user_metadata ?? {};
      const { profile: savedProfile, error } = await syncUserProfileForUser(
        authUser.id,
        {
          username: metadata.username,
          email: authUser.email,
          fullName: metadata.full_name ?? metadata.name ?? metadata.display_name,
          metadata,
        },
      );
      if (!mounted.current || syncId !== authSyncId.current) return;
      if (error) {
        console.error("Profile sync failed:", error.message);
        setProfileError(
          "Your profile could not be synced right now. Local changes stay saved on this device.",
        );
      } else {
        setProfileState(savedProfile);
        setProfileError("");
      }
      setLoading(false);
    };

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, session) => syncSession(session),
    );

    resolveAuthUser(supabase).then((authUser) => {
      if (!mounted.current) return;
      syncSession(authUser ? { user: authUser } : null);
    });

    let lastRefreshAt = Date.now();
    const refreshOnReturn = async () => {
      if (!mounted.current || document.visibilityState === "hidden") return;
      const now = Date.now();
      if (now - lastRefreshAt < 30_000) return;
      lastRefreshAt = now;
      const authUser = await resolveAuthUser(supabase);
      if (mounted.current && authUser) syncSession({ user: authUser });
    };
    window.addEventListener("focus", refreshOnReturn);
    document.addEventListener("visibilitychange", refreshOnReturn);

    return () => {
      mounted.current = false;
      subscription.subscription.unsubscribe();
      window.removeEventListener("focus", refreshOnReturn);
      document.removeEventListener("visibilitychange", refreshOnReturn);
    };
  }, []);

  useEffect(() => {
    const applyTestUser = (testUser) => {
      const profileForTestUser = readProfileForTestUser(testUser);
      startTransition(() => {
        setUser(testUser);
        setProfileState(profileForTestUser);
        setProfileError("");
        setLoading(false);
      });
    };

    const clearActiveUser = () => {
      startTransition(() => {
        setUser(null);
        setProfileState(readGuestProfile());
        setProfileError("");
        setLoading(false);
      });
    };

    const syncTestAuth = () => {
      authSyncId.current += 1;
      const testUser = readTestUser();
      if (testUser) {
        applyTestUser(testUser);
        return;
      }
      clearActiveUser();
    };

    window.addEventListener(TEST_AUTH_EVENT, syncTestAuth);
    return () => window.removeEventListener(TEST_AUTH_EVENT, syncTestAuth);
  }, []);

  const flushPendingCloudProfile = () => {
    const profileToSave = pendingCloudProfile.current;
    pendingCloudProfile.current = null;
    if (!profileToSave || !supabase || !user || user.isTestUser) return;

    // Keep cloud writes in submission order, so a fast later edit cannot be
    // overwritten by a slower earlier request.
    cloudQueue.current = cloudQueue.current
      .catch(() => {})
      .then(async () => {
        const { error } = await upsertUserProfileForUser(
          user.id,
          profileToSave,
        );
        if (!mounted.current) return;
        if (error) {
          console.error("Profile save failed:", error.message);
          setProfileError(
            "Your profile could not be synced right now. Local changes stay saved on this device.",
          );
        } else {
          setProfileError("");
        }
      });
  };

  const setProfile = (patch) => {
    setProfileState((previous) => {
      const next =
        typeof patch === "function" ? patch(previous) : { ...previous, ...patch };
      const normalized = user
        ? writeAccountProfileCache(user.id, next)
        : writeGuestProfile(next);

      if (supabase && user && !user.isTestUser) {
        // Coalesce rapid edits (typing) into at most one cloud save per window.
        pendingCloudProfile.current = normalized;
        if (!cloudSaveTimer.current) {
          cloudSaveTimer.current = window.setTimeout(() => {
            cloudSaveTimer.current = null;
            flushPendingCloudProfile();
          }, 350);
        }
      }
      return normalized;
    });
  };

  return { profile, setProfile, user, loading, profileError };
}
