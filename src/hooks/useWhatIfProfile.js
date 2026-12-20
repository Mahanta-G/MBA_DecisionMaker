"use client";

import { useCallback, useMemo, useState } from "react";
import { EMPTY_PROFILE } from "@/hooks/useStudentProfile";

/**
 * Keeps "what-if" edits separate from the saved student profile. The
 * simulated profile is derived, never written to localStorage or Supabase,
 * until the caller explicitly applies it with setProfile.
 */
export function useWhatIfProfile(profile) {
  const [overrides, setOverrides] = useState({});

  const simulatedProfile = useMemo(
    () => ({
      ...EMPTY_PROFILE,
      ...(profile && typeof profile === "object" ? profile : {}),
      ...overrides,
    }),
    [profile, overrides],
  );

  const update = useCallback((patch) => {
    if (!patch || typeof patch !== "object") return;
    setOverrides((previous) => ({ ...previous, ...patch }));
  }, []);

  const reset = useCallback(() => setOverrides({}), []);

  return {
    simulatedProfile,
    overrides,
    dirty: Object.keys(overrides).length > 0,
    update,
    reset,
  };
}
