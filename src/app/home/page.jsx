"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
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
} from "@/components/ui";
import {
  displayText,
  formatInteger,
  formatLpa,
  formatPercent,
  toFiniteNumber,
} from "@/utils/format";
import { combinedRoiChanceScore } from "@/utils/predictionTable";

const PLACEMENT_YEARS = [2025, 2024, 2023, 2022];
const STIPEND_YEARS = [2022, 2023, 2024, 2025];

function placementValue(institute, year) {
  return toFiniteNumber(institute?.[`placement_percentage_${year}`]);
}

function latestPlacementYear(institute) {
  for (const year of PLACEMENT_YEARS) {
    if (placementValue(institute, year) !== null) return year;
  }
  return null;
}

function availableStipendYears(institute) {
  return STIPEND_YEARS.filter(
    (year) =>
      toFiniteNumber(institute?.[`avg_stipend_${year}`]) !== null ||
      toFiniteNumber(institute?.[`median_stipend_${year}`]) !== null,
  );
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
    const scoreFor = (institute, prediction) =>
      combinedRoiChanceScore(
        profileReady ? prediction : { institute, chancePercentage: 0 },
      );
    sorted.sort((left, right) => {
      const leftPrediction = predictionById.get(String(left.institute_id));
      const rightPrediction = predictionById.get(String(right.institute_id));
      return (
        scoreFor(right, rightPrediction) - scoreFor(left, leftPrediction) ||
        (rightPrediction?.chancePercentage ?? 0) -
          (leftPrediction?.chancePercentage ?? 0) ||
        (placementValue(right, latestPlacementYear(right) ?? 2025) ?? 0) -
          (placementValue(left, latestPlacementYear(left) ?? 2025) ?? 0) ||
        (toFiniteNumber(right.median_stipend_2025) ?? 0) -
          (toFiniteNumber(left.median_stipend_2025) ?? 0)
      );
    });
    return sorted.slice(0, 10);
  }, [data.institutes, predictionById, profileReady]);

  const openAnalytics = (institute) => {
    const instituteId = institute?.institute_id;
    if (instituteId === null || instituteId === undefined || instituteId === "") {
      return;
    }
    router.push(
      `/college-prediction?instituteId=${encodeURIComponent(String(instituteId))}`,
    );
  };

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
              Top 10 by ROI + call chance
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">
              {profileReady
                ? "Ordered by a combined score of ROI and chance of call, with placement and stipend outcomes as tie-breakers."
                : "ROI drives the shortlist until you add a profile. Add your profile to combine it with call chance."}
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
              const placementYear = latestPlacementYear(institute);
              const placementPercent = placementYear
                ? placementValue(institute, placementYear)
                : null;
              const stipendYearList = availableStipendYears(institute);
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
                          Placement {placementYear ?? "latest"}
                        </p>
                        <p className="mt-0.5 text-xl font-black text-slate-950">
                          {placementYear
                            ? formatPercent(placementPercent, 1)
                            : "N/A"}
                        </p>
                      </div>
                      <p className="text-[10px] leading-4 text-slate-400">
                        {placementYear
                          ? `Most recent placement year in the database (${placementYear})`
                          : "No placement percentage available"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 rounded-xl border border-slate-100 bg-white px-3 py-2">
                    <div className="grid grid-cols-[44px_1fr_1fr] gap-x-2 border-b border-slate-100 pb-1.5 text-[8px] font-bold uppercase tracking-wider text-slate-400">
                      <span>Year</span>
                      <span>Avg package</span>
                      <span>Median package</span>
                    </div>
                    {stipendYearList.length === 0 ? (
                      <p className="pt-2 text-[11px] text-slate-400">N/A</p>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {stipendYearList.map((year) => (
                          <div
                            key={year}
                            className="grid grid-cols-[44px_1fr_1fr] gap-x-2 py-1.5 text-[10px]"
                          >
                            <span className="font-bold text-slate-500">
                              {year}
                            </span>
                            <span className="font-semibold text-slate-700">
                              {formatLpa(institute[`avg_stipend_${year}`], 1)}
                            </span>
                            <span className="font-semibold text-slate-700">
                              {formatLpa(institute[`median_stipend_${year}`], 1)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {profileReady && prediction && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <DifficultyBadge
                        tier={prediction.difficultyTier}
                        status={prediction.gdpiStatus}
                        percentage={prediction.requiredGdPiPercentage}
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
                      onClick={() => openAnalytics(institute)}
                      className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      <span>Expand Analytics</span>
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
            Expand Analytics opens the full prediction explorer and scrolls directly to that
            institute&apos;s scoring breakdown. Sign in is required inside the explorer to view
            detailed breakdowns.
          </p>
          <Link href="/" className="text-xs font-bold text-indigo-700 hover:text-indigo-800">
            ← Update your profile
          </Link>
        </div>

        <div className="mt-8 pb-4">
          <Card className="donation-note-card flex flex-col gap-4 border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-emerald-50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="max-w-3xl">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">
                Note from the project
              </p>
              <h2 className="mt-1 text-lg font-black tracking-[-0.02em] text-slate-950">
                Keep the archive free and transparent.
              </h2>
              <p className="mt-2 text-xs leading-6 text-slate-600 sm:text-sm">
                Read the story behind CAT Helper or visit the donation section on the About
                page to support hosting, verification, and community data cleanup.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/about" className="btn-secondary">
                About the project
              </Link>
              <Link href="/about#donate" className="btn-primary">
                Visit donation section
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </main>
  );
}
