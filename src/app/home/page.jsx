"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/utils/supabaseClient";
import { useInstituteData } from "@/hooks/useInstituteData";
import { hasProfileData, useStudentProfile } from "@/hooks/useStudentProfile";
import { rankInstitutesForStudent } from "@/utils/predictorEngine";
import {
  Card,
  ChanceBadge,
  DifficultyBadge,
  EmptyState,
  InlineAlert,
  Skeleton,
  StatusPill,
  TrendBars,
} from "@/components/ui";
import InstituteAnalytics from "@/components/InstituteAnalytics";
import {
  displayText,
  formatInteger,
  formatLpa,
  formatNumber,
  formatPercent,
  toFiniteNumber,
} from "@/utils/format";

const YEARS = [2022, 2023, 2024, 2025];

function placementValue(institute, year) {
  return toFiniteNumber(institute?.[`placement_percentage_${year}`]);
}

function AnalyticsCardSkeleton() {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-6 w-16" />
      </div>
      <Skeleton className="mt-3 h-3 w-1/3" />
      <Skeleton className="mt-6 h-14 w-full" />
      <div className="mt-5 grid grid-cols-2 gap-3">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
      <Skeleton className="mt-5 h-10 w-full" />
    </Card>
  );
}

export default function HomeDashboard() {
  const router = useRouter();
  const { data, loading, error } = useInstituteData();
  const { profile, profileError } = useStudentProfile();
  const [expanded, setExpanded] = useState(null);
  const [authMessage, setAuthMessage] = useState("");

  const profileReady = hasProfileData(profile);
  const results = useMemo(
    () => rankInstitutesForStudent(profile, data),
    [profile, data],
  );
  const predictionById = useMemo(
    () =>
      new Map(
        results.map((result) => [String(result.institute?.institute_id), result]),
      ),
    [results],
  );

  const cards = useMemo(() => {
    const institutes = Array.isArray(data.institutes)
      ? data.institutes.filter(Boolean)
      : [];
    const sorted = [...institutes];
    if (profileReady) {
      sorted.sort((left, right) => {
        const leftPrediction = predictionById.get(String(left.institute_id));
        const rightPrediction = predictionById.get(String(right.institute_id));
        return (
          Number(rightPrediction?.eligibleForCall ?? false) -
            Number(leftPrediction?.eligibleForCall ?? false) ||
          (rightPrediction?.chancePercentage ?? 0) -
            (leftPrediction?.chancePercentage ?? 0) ||
          (placementValue(right, 2025) ?? 0) - (placementValue(left, 2025) ?? 0) ||
          (toFiniteNumber(right.median_stipend_2025) ?? 0) -
            (toFiniteNumber(left.median_stipend_2025) ?? 0)
        );
      });
    } else {
      sorted.sort(
        (left, right) =>
          (placementValue(right, 2025) ?? 0) - (placementValue(left, 2025) ?? 0) ||
          (toFiniteNumber(right.median_stipend_2025) ?? 0) -
            (toFiniteNumber(left.median_stipend_2025) ?? 0) ||
          (toFiniteNumber(right.avg_stipend_2025) ?? 0) -
            (toFiniteNumber(left.avg_stipend_2025) ?? 0),
      );
    }
    return sorted.slice(0, 10);
  }, [data.institutes, predictionById, profileReady]);

  useEffect(() => {
    if (!expanded) return;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setExpanded(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [expanded]);

  const expand = async (institute) => {
    setAuthMessage("");
    if (!supabase) {
      setAuthMessage("Login requires Supabase environment variables to be configured.");
      router.push("/login?next=/home");
      return;
    }
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) {
      setAuthMessage("Login is required to unlock expanded analytics.");
      router.push("/login?next=/home");
      return;
    }
    setExpanded(institute);
  };

  const expandedPrediction = expanded
    ? predictionById.get(String(expanded.institute_id))
    : null;
  const expandedPiWeight = expanded
    ? data.piWeightage.find(
        (row) => String(row.institute_id) === String(expanded.institute_id),
      )
    : null;
  const expandedCsWeight = expanded
    ? data.csWeightage.find(
        (row) => String(row.institute_id) === String(expanded.institute_id),
      )
    : null;
  const expandedSlabs = expanded
    ? data.academicSlabs.filter(
        (row) => String(row.institute_id) === String(expanded.institute_id),
      )
    : [];
  const expandedPiCutoffs = expanded
    ? data.piCutoffs.filter(
        (row) => String(row.institute_id) === String(expanded.institute_id),
      )
    : [];
  const expandedCsCutoffs = expanded
    ? data.csCutoffs.filter(
        (row) => String(row.institute_id) === String(expanded.institute_id),
      )
    : [];

  return (
    <main className="min-h-screen pb-16">
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="hero-grid pointer-events-none absolute inset-0 opacity-25" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.3fr_.7fr] lg:items-center lg:px-8 lg:py-16">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_0_4px_rgba(52,211,153,0.12)]" />
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-indigo-300">
                The CAT Helper motto
              </p>
            </div>
            <h1 className="mt-4 max-w-3xl text-4xl font-black leading-[1.02] tracking-[-0.055em] sm:text-5xl">
              Clarity before confidence.
              <span className="mt-2 block bg-gradient-to-r from-indigo-300 via-sky-300 to-emerald-300 bg-clip-text text-transparent">
                Evidence before ambition.
              </span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-slate-300">
              CAT Helper turns cutoffs, academic slabs, diversity points, and placement
              archives into one transparent decision surface — so you can choose the schools
              worth your next six months.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/" className="btn-primary">
                Update your profile
              </Link>
              <Link
                href="/college-prediction"
                className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-bold text-white hover:bg-white/10"
              >
                Explore all predictions
              </Link>
            </div>
          </div>

          <aside className="rounded-2xl border border-white/10 bg-white/[0.06] p-6 backdrop-blur">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-300">
              Creator note
            </p>
            <blockquote className="mt-4 text-xl font-bold leading-8 tracking-[-0.02em] text-white">
              “Every aspirant deserves to see the math behind the call.”
            </blockquote>
            <p className="mt-4 text-sm leading-6 text-slate-300">
              Built around an analytics mindset: document the assumption, expose the data, and
              make every score explainable.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-5">
              <div>
                <p className="text-2xl font-black">{formatInteger(data.institutes.length || 37)}</p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  B-schools mapped
                </p>
              </div>
              <div>
                <p className="text-2xl font-black">4 yrs</p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  Placement archive
                </p>
              </div>
              <div>
                <p className="text-2xl font-black">3 yrs</p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  Cutoff history
                </p>
              </div>
              <div>
                <p className="text-2xl font-black">5 tiers</p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  GD/PI difficulty
                </p>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {authMessage && (
          <InlineAlert tone="warning" title="Expanded analytics locked" className="mb-5">
            {authMessage}
          </InlineAlert>
        )}
        {profileError && (
          <InlineAlert tone="warning" title="Profile sync issue" className="mb-5">
            {profileError}
          </InlineAlert>
        )}
        {error && (
          <InlineAlert tone="error" title="Institute data unavailable" className="mb-5">
            {error}
          </InlineAlert>
        )}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">
              Placement & stipend intelligence
            </p>
            <h2 className="mt-1 text-2xl font-black tracking-[-0.03em] text-slate-950">
              Top 10 programme analytics
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">
              {profileReady
                ? "Ordered by your call probability, then by the latest placement and stipend outcomes."
                : "Ordered by placement percentage and median stipend. Add your profile to rank by call probability."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <StatusPill tone="indigo">2022–2025 archive</StatusPill>
            <StatusPill tone="emerald">Latest 2025 outcomes</StatusPill>
          </div>
        </div>

        {loading ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <AnalyticsCardSkeleton key={index} />
            ))}
          </div>
        ) : cards.length === 0 ? (
          <EmptyState
            className="mt-6"
            icon="◎"
            title="No institute analytics yet"
            description="Once the institutes table is populated, programme cards will appear here."
            action={
              <Link href="/" className="btn-primary">
                Open predictor
              </Link>
            }
          />
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {cards.map((institute, index) => {
              const prediction = predictionById.get(String(institute.institute_id));
              return (
                <Card
                  key={institute.institute_id}
                  className="reveal-up flex flex-col p-5"
                  style={{ animationDelay: `${Math.min(index * 35, 240)}ms` }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-indigo-100 bg-indigo-50 text-[10px] font-black text-indigo-700">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <p className="truncate text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                          {displayText(institute.tier)}
                        </p>
                      </div>
                      <h3 className="mt-2 text-base font-black tracking-[-0.02em] text-slate-950">
                        {displayText(institute.institute_name)}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {displayText(institute.location)}
                      </p>
                    </div>
                    {profileReady && prediction ? (
                      <ChanceBadge
                        tier={prediction.chanceTier}
                        percentage={prediction.chancePercentage}
                      />
                    ) : (
                      <StatusPill>Profile needed</StatusPill>
                    )}
                  </div>

                  <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50/60 p-3">
                    <div className="flex items-end justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                          Placement 2025
                        </p>
                        <p className="mt-0.5 text-xl font-black text-slate-950">
                          {formatPercent(institute.placement_percentage_2025, 1)}
                        </p>
                      </div>
                      <TrendBars
                        compact
                        years={YEARS}
                        values={YEARS.map((year) => institute[`placement_percentage_${year}`])}
                        tone="emerald"
                      />
                    </div>
                    <div className="mt-3 grid grid-cols-4 gap-1 border-t border-slate-200/70 pt-2">
                      {YEARS.map((year) => (
                        <div key={year}>
                          <p className="text-[8px] font-bold uppercase tracking-wider text-slate-400">
                            {year}
                          </p>
                          <p className="text-[10px] font-bold text-slate-600">
                            {formatNumber(institute[`placement_percentage_${year}`], 0)}%
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="rounded-xl border border-slate-100 px-3 py-2">
                      <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
                        Avg stipend 2025
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-slate-800">
                        {formatLpa(institute.avg_stipend_2025)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-100 px-3 py-2">
                      <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
                        Median stipend 2025
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-slate-800">
                        {formatLpa(institute.median_stipend_2025)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 grid grid-cols-4 gap-1 rounded-lg bg-slate-50/70 px-2 py-1.5">
                    {YEARS.map((year) => (
                      <div key={year}>
                        <p className="text-[8px] font-bold uppercase tracking-wider text-slate-400">
                          {year}
                        </p>
                        <p className="text-[9px] font-bold text-slate-600">
                          {formatLpa(institute[`avg_stipend_${year}`], 1)}
                        </p>
                      </div>
                    ))}
                  </div>

                  {profileReady && prediction && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <DifficultyBadge
                        tier={prediction.difficultyTier}
                        status={prediction.gdpiStatus}
                      />
                      <span className="text-[11px] text-slate-500">
                        GD/PI{" "}
                        {prediction.requiredGdPiPercentage === null
                          ? "N/A"
                          : formatPercent(prediction.requiredGdPiPercentage, 1)}
                      </span>
                    </div>
                  )}

                  <div className="mt-auto pt-4">
                    <button
                      type="button"
                      onClick={() => expand(institute)}
                      className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      <span>Expand full analytics</span>
                      <span aria-hidden="true">↗</span>
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6">
          <p className="max-w-2xl text-xs leading-5 text-slate-500">
            Expanded views include PI/CS weightage, academic slabs, and historical cutoffs. Login
            is required to unlock the full breakdown.
          </p>
          <Link href="/" className="text-xs font-bold text-indigo-700 hover:text-indigo-800">
            ← Update your profile
          </Link>
        </div>
      </div>

      {expanded && (
        <div
          className="fixed inset-0 z-[60] flex justify-end bg-slate-950/40 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setExpanded(null);
          }}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={`${displayText(expanded.institute_name)} analytics`}
            className="flex h-full w-full max-w-2xl flex-col bg-slate-50 shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white/95 px-5 py-4 backdrop-blur sm:px-7">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">
                  Full programme analytics
                </p>
                <h2 className="mt-1 truncate text-xl font-black tracking-[-0.03em] text-slate-950">
                  {displayText(expanded.institute_name)}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {displayText(expanded.tier)} · {displayText(expanded.location)} ·{" "}
                  {formatInteger(expanded.intake)} seats
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(null)}
                className="shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto thin-scrollbar">
              <InstituteAnalytics
                institute={expanded}
                piWeight={expandedPiWeight}
                csWeight={expandedCsWeight}
                slabs={expandedSlabs}
                piCutoffs={expandedPiCutoffs}
                csCutoffs={expandedCsCutoffs}
                prediction={profileReady ? expandedPrediction : null}
              />
            </div>
            <div className="border-t border-slate-200 bg-white px-5 py-3 text-[10px] text-slate-400 sm:px-7">
              Source archive: 2022–2025 placements, 2023–2025 cutoffs. Always verify with the
              official institute admission policy.
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
