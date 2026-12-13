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

export function useInstituteData() {
  const [data, setData] = useState(EMPTY_DATA);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState(
    supabase ? "" : "Supabase environment variables are not configured.",
  );

  useEffect(() => {
    if (!supabase) return;

    let mounted = true;
    const loads = [
      ["institutes", "institutes"],
      ["academicSlabs", "academic_slabs"],
      ["piWeightage", "pi_weightage"],
      ["csWeightage", "cs_weightage"],
      ["diversityPoints", "diversity_points"],
      ["sectionalCutoffs", "sectional_cutoffs"],
      ["piCutoffs", "pi_cutoffs"],
      ["csCutoffs", "cs_cutoffs"],
    ];

    Promise.all(
      loads.map(async ([key, table]) => {
        const { data: rows, error: queryError } = await supabase
          .from(table)
          .select("*");
        if (queryError) throw queryError;
        return [key, rows ?? []];
      }),
    )
      .then((entries) => {
        if (!mounted) return;
        setData({ ...EMPTY_DATA, ...Object.fromEntries(entries) });
      })
      .catch((queryError) => {
        if (!mounted) return;
        setError(queryError.message ?? "Unable to load B-school data.");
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
