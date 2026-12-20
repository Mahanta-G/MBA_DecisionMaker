"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/utils/supabaseClient";

const EMPTY_DATA = {
  institutes: [],
  academicSlabs: [],
  piWeightage: [],
  csWeightage: [],
  diversityPoints: [],
  sectionalCutoffs: [],
  piCutoffs: [],
  csCutoffs: [],
};

const LOADS = [
  ["institutes", "institutes"],
  ["academicSlabs", "academic_slabs"],
  ["piWeightage", "pi_weightage"],
  ["csWeightage", "cs_weightage"],
  ["diversityPoints", "diversity_points"],
  ["sectionalCutoffs", "sectional_cutoffs"],
  ["piCutoffs", "pi_cutoffs"],
  ["csCutoffs", "cs_cutoffs"],
];

const CACHE_TTL_MS = 5 * 60 * 1000;
const LOAD_ERROR_MESSAGE =
  "Institute data could not be loaded right now. Please try again shortly.";

let cachedData = null;
let cachedAt = 0;
let inFlight = null;

function hasFreshCache() {
  return Boolean(cachedData) && Date.now() - cachedAt < CACHE_TTL_MS;
}

function loadInstituteData() {
  if (inFlight) return inFlight;

  inFlight = Promise.all(
    LOADS.map(async ([key, table]) => {
      const { data: rows, error: queryError } = await supabase
        .from(table)
        .select("*");
      if (queryError) throw queryError;
      return [key, rows ?? []];
    }),
  )
    .then((entries) => {
      cachedData = { ...EMPTY_DATA, ...Object.fromEntries(entries) };
      cachedAt = Date.now();
      return cachedData;
    })
    .finally(() => {
      inFlight = null;
    });

  return inFlight;
}

export function useInstituteData() {
  const [data, setData] = useState(() => cachedData ?? EMPTY_DATA);
  const [loading, setLoading] = useState(
    Boolean(supabase) && !cachedData,
  );
  const [error, setError] = useState(
    supabase ? "" : "Online data services are not available right now.",
  );

  useEffect(() => {
    if (!supabase) return;

    if (hasFreshCache()) return;

    let mounted = true;

    loadInstituteData()
      .then((loaded) => {
        if (!mounted) return;
        setData(loaded);
        setError("");
      })
      .catch((queryError) => {
        if (!mounted) return;
        console.error("Institute data could not be loaded:", queryError?.message);
        if (!cachedData) setError(LOAD_ERROR_MESSAGE);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  return { data, loading, error };
}
