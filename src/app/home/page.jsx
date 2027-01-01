"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useInstituteData } from "@/hooks/useInstituteData";
import { usePredictionMode } from "@/hooks/usePredictionMode";
import { hasProfileData, useStudentProfile } from "@/hooks/useStudentProfile";
import { useWhatIfProfile } from "@/hooks/useWhatIfProfile";
import { hasUserProfileDetails } from "@/utils/profileData";
import { rankInstitutesForStudent } from "@/utils/predictorEngine";
import {
  Card,
  ChanceBadge,
  EmptyState,
  InlineAlert,
  Skeleton,
  StatusPill,
} from "@/components/ui";
import DifficultyMeter from "@/components/DifficultyMeter";
import {
  displayText,
  formatInteger,
  formatLpa,
  formatNumber,
  formatPercent,
  toFiniteNumber,
} from "@/utils/format";
import {
  compareHomeRanking,
  isReachablePrediction,
  sortPredictionsByColumn,
} from "@/utils/predictionTable";
import { getPredictionSortOptions } from "@/utils/predictionSortOptions";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  ChartIcon,
} from "@/components/icons";
import MethodologyNotice from "@/components/MethodologyNotice";
import TargetCutoffNotice from "@/components/TargetCutoffNotice";
import WhatIfPanel from "@/components/WhatIfPanel";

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

function formatGdpiNeeded(prediction) {
  if (prediction?.gdpiStatus === "Already meets cutoff") return "Already met";
  if (prediction?.unreachable) return "Unreachable";
  const required = toFiniteNumber(prediction?.requiredGdPiPercentage);
  if (required === null) return "N/A";
  return formatPercent(required, 1);
}

function getTargetNeeded(prediction) {
  const percentile = toFiniteNumber(prediction?.targetPercentile);
  if (percentile !== null) {
    return {
      label: "CAT percentile needed",
      value: formatNumber(percentile, 2),
      unit: "%ile",
      approxPercentile: null,
    };
  }
  const scaledScore = toFiniteNumber(prediction?.targetScaledScore);
  if (scaledScore !== null) {
    return {
      label: "CAT score needed",
      value: formatNumber(scaledScore, 1),
      unit: "marks",
      approxPercentile: toFiniteNumber(
        prediction?.targetPercentileEquivalent,
      ),
    };
  }
  return {
    label: "CAT score needed",
    value: "N/A",
    unit: "",
    approxPercentile: null,
  };
}

function isReachableTarget(prediction) {
  return (
    prediction?.target?.available !== false &&
    prediction?.target?.feasible !== false &&
    Boolean(prediction?.targetFlag) &&
    prediction?.targetFlag !== "Impossible"
  );
}

function difficultyForTarget(prediction) {
  return prediction?.targetFlag ?? null;
}

export default function HomeDashboard() {
  const router = useRouter();
  const { data, loading, error } = useInstituteData();
  const {
    profile,
    setProfile,
    profileError,
    loading: profileLoading,
  } = useStudentProfile();
  const { mode } = usePredictionMode();
  const isTarget = mode === "target";
  const [cardSort, setCardSort] = useState("best");
  const whatIf = useWhatIfProfile(profile);
  const activeProfile = whatIf.dirty ? whatIf.simulatedProfile : profile;

  const profileReady = isTarget
    ? hasUserProfileDetails(activeProfile)
    : hasProfileData(activeProfile);
  const showLoading = loading || (profileLoading && !profileReady);

  const results = useMemo(
    () => rankInstitutesForStudent(activeProfile, data, { mode }),
    [activeProfile, data, mode],
  );

  const cards = useMemo(() => {
    if (!profileReady) return [];
    if (isTarget) {
      return results.filter(isReachableTarget).slice(0, 10);
    }
    const reachable = results.filter((result) =>
      isReachablePrediction(result),
    );
    return [...reachable].sort(compareHomeRanking).slice(0, 10);
  }, [isTarget, profileReady, results]);
  const sortOptions = useMemo(
    () => getPredictionSortOptions(isTarget),
    [isTarget],
  );
  const effectiveCardSort = sortOptions.some(
    (option) => option.value === cardSort,
  )
    ? cardSort
    : "best";
  const displayedCards = useMemo(() => {
    const selectedOption = sortOptions.find(
      (option) => option.value === effectiveCardSort,
    );
    if (!selectedOption?.direction) return cards;
    return sortPredictionsByColumn(
      cards,
      selectedOption.value,
      selectedOption.direction,
    );
  }, [cards, sortOptions, effectiveCardSort]);

  return (
    <main className="min-h-screen pb-16">
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.3fr_.7fr] lg:items-center lg:px-8 lg:py-16">
          <div>
            <h1 className="max-w-3xl text-4xl font-black leading-[1.02] tracking-[-0.04em] sm:text-5xl">
              Clarity before confidence.
              <span className="mt-2 block text-rose-200">
                Evidence before ambition.
              </span>
            </h1>
            <p className="mt-5 max-w-[65ch] text-base leading-7 text-slate-300">
              One free place to plan your B-school journey: check your chances of a call,
              see the scores you need, compare colleges, and understand what to improve next.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/" className="btn-primary">
                Update my details
              </Link>
              <Link
                href="/college-comparison"
                data-cursor-button="true"
                className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-bold text-white hover:bg-white/10"
              >
                Compare colleges
              </Link>
            </div>
          </div>

          <aside className="rounded-2xl border border-white/10 bg-white/[0.06] p-6">
            <blockquote className="text-xl font-bold leading-8 tracking-[-0.02em] text-white">
              “Every aspirant deserves to see why a college says yes, or why it says no.”
            </blockquote>
            <p className="mt-4 text-sm leading-6 text-slate-300">
              Built by an aspirant, for aspirants. No ads, no selling your details, and no
              paid rankings, just a clear look at the numbers behind each call.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-5">
              <div>
                <p className="text-2xl font-black">{formatInteger(data.institutes.length || 37)}</p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  B-schools covered
                </p>
              </div>
              <div>
                <p className="text-2xl font-black">4 yrs</p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  Years of placement data
                </p>
              </div>
              <div>
                <p className="text-2xl font-black">3 yrs</p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  Years of cutoff history
                </p>
              </div>
              <div>
                <p className="text-2xl font-black">5 tiers</p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  GD/PI difficulty levels
                </p>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {profileError && (
          <InlineAlert tone="warning" title="Profile not synced" className="mb-5">
            {profileError}
          </InlineAlert>
        )}
        {error && (
          <InlineAlert tone="error" title="College data unavailable" className="mb-5">
            {error}
          </InlineAlert>
        )}

        <MethodologyNotice compact className="mb-5" />

        {!showLoading && profileReady && (
          <WhatIfPanel
            simulatedProfile={whatIf.simulatedProfile}
            dirty={whatIf.dirty}
            onChange={whatIf.update}
            onReset={whatIf.reset}
            onApply={() => {
              setProfile(whatIf.simulatedProfile);
              whatIf.reset();
            }}
            onEditDetails={() => router.push("/")}
            mode={mode}
            className="mb-6"
          />
        )}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-black tracking-[-0.03em] text-slate-950">
              Your top 10 possible colleges
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">
              {!profileReady
                ? "Add your CAT score or profile details on the calculator to see your top 10 possible colleges, the score each one needs, and how hard it is."
                : isTarget
                  ? "Colleges where your target CAT score is possible for your profile. Each card shows the CAT percentile or score needed and how hard that target is."
                  : "Only colleges where your profile has a realistic chance of a call are shown. Ranked mainly by college tier (60%), then GD/PI score needed (20%) and return on investment (20%)."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {profileReady && (
              <StatusPill tone="indigo">
                {isTarget ? "Planning to give CAT" : "I have a CAT score"}
              </StatusPill>
            )}
            <StatusPill>Placement data from 2022</StatusPill>
            <StatusPill tone="emerald">Latest 2025 results</StatusPill>
          </div>
        </div>

        {!showLoading && profileReady && isTarget && (
          <TargetCutoffNotice className="mt-5" />
        )}

        {showLoading ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <AnalyticsCardSkeleton key={index} />
            ))}
          </div>
        ) : !profileReady ? (
          <EmptyState
            className="mt-6"
            icon={<ChartIcon className="h-6 w-6" />}
            title={
              isTarget
                ? "Add your details to see your top 10 targets"
                : "Add your CAT score to see your top 10 colleges"
            }
            description={
              isTarget
                ? "We use your academics, work experience, category, and other details to work out the CAT percentile or score each college would need, and how hard each target is."
                : "Enter your CAT percentile or marks plus your academic details on the calculator. We'll rank the colleges where you have a realistic chance of a call and show the GD/PI score needed."
            }
            action={
              <Link href="/" className="btn-primary">
                Add my details
              </Link>
            }
          />
        ) : cards.length === 0 ? (
          <EmptyState
            className="mt-6"
            icon={<ChartIcon className="h-6 w-6" />}
            title={
              data.institutes.length > 0
                ? "No matching colleges yet"
                : "No college data yet"
            }
            description={
              data.institutes.length > 0
                ? isTarget
                  ? "No college has a feasible target for this profile yet. Add or update your marks, work experience, and other details on the calculator."
                  : "Every college is currently out of reach for this profile. Update your scores and details on the calculator page, or try different values there."
                : "College cards will appear here once the data is available."
            }
            action={
              <Link href="/" className="btn-primary">
                {data.institutes.length > 0 ? "Update my details" : "Open calculator"}
              </Link>
            }
          />
        ) : (
          <>
            <div className="mt-5 flex items-center justify-between gap-3">
              <label
                htmlFor="home-college-sort"
                className="shrink-0 text-sm font-bold text-slate-700"
              >
                Sort by
              </label>
              <div className="min-w-0 flex-1 sm:max-w-[260px]">
                <select
                  id="home-college-sort"
                  aria-label="Sort predicted colleges by"
                  value={effectiveCardSort}
                  onChange={(event) => setCardSort(event.target.value)}
                  className="field"
                >
                  {sortOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {displayedCards.map((prediction, index) => {
              const institute = prediction.institute ?? {};
              const placementYear = latestPlacementYear(institute);
              const placementPercent = placementYear
                ? placementValue(institute, placementYear)
                : null;
              const stipendYearList = availableStipendYears(institute);
              const breakdownHref = `/college-prediction?instituteId=${encodeURIComponent(
                String(institute.institute_id ?? ""),
              )}`;
              const targetNeeded = isTarget ? getTargetNeeded(prediction) : null;
              const difficulty = isTarget
                ? difficultyForTarget(prediction)
                : prediction.difficultyTier ??
                  (prediction.unreachable ? "Unreachable" : null);
              return (
                <Card
                  key={institute.institute_id}
                  className="reveal-up group relative flex flex-col p-5 transition hover:border-indigo-200/80"
                  style={{ animationDelay: `${Math.min(index * 45, 160)}ms` }}
                >
                  <Link
                    href={breakdownHref}
                    aria-label={`View full breakdown for ${displayText(
                      institute.institute_name,
                    )}`}
                    className="absolute inset-0 z-10 rounded-[22px]"
                  />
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
                    {!isTarget && (
                      <ChanceBadge
                        tier={prediction.chanceTier}
                        percentage={prediction.chancePercentage}
                      />
                    )}
                  </div>

                  <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                          {isTarget ? targetNeeded.label : "GD/PI score needed"}
                        </p>
                        <p className="mt-0.5 text-base font-black leading-6 text-slate-950">
                          {isTarget ? (
                            <>
                              {targetNeeded.value}
                              {targetNeeded.unit && (
                                <span className="ml-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  {targetNeeded.unit}
                                </span>
                              )}
                            </>
                          ) : (
                            formatGdpiNeeded(prediction)
                          )}
                        </p>
                        {isTarget &&
                          targetNeeded.approxPercentile !== null && (
                            <p className="mt-0.5 text-[10px] font-semibold leading-4 text-slate-500">
                              ≈ {formatNumber(targetNeeded.approxPercentile, 1)}{" "}
                              percentile expected
                            </p>
                          )}
                      </div>
                      <DifficultyMeter
                        difficulty={difficulty}
                        scale={isTarget ? "target" : "actual"}
                        className="shrink-0"
                      />
                    </div>
                  </div>

                  <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3">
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
                          ? `Latest placement year on record (${placementYear})`
                          : "No placement percentage available"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 rounded-xl border border-slate-100 bg-white px-3 py-2">
                    <div className="grid grid-cols-[44px_1fr_1fr] gap-x-2 border-b border-slate-100 pb-1.5 text-[8px] font-bold uppercase tracking-wider text-slate-400">
                      <span>Year</span>
                      <span>Avg stipend</span>
                      <span>Median stipend</span>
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

                  <div className="mt-auto pt-4">
                    <span className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition group-hover:border-indigo-200 group-hover:bg-indigo-50 group-hover:text-indigo-700">
                      <span>See details</span>
                      <ArrowUpRightIcon className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Card>
              );
            })}
            </div>
          </>
        )}

        {!showLoading && cards.length > 0 && (
          <div className="mt-6 flex justify-center">
            <Link
              href="/college-prediction#college-results"
              className="group btn-primary"
            >
              Check all colleges
              <ArrowRightIcon className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>
        )}

        <p className="mt-10 max-w-3xl border-t border-slate-200 pt-6 text-xs leading-5 text-slate-500">
          &ldquo;See details&rdquo; opens the full college list and jumps to that college&apos;s
          score breakdown. A free account is needed there to see the full breakdown.
        </p>

        <div className="mt-8 pb-4">
          <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="max-w-3xl">
              <h2 className="text-lg font-black tracking-[-0.02em] text-slate-950">
                Built by an aspirant. Kept free by the community.
              </h2>
              <p className="mt-2 text-xs leading-6 text-slate-600 sm:text-sm">
                Read the story behind CAT Helper, or support hosting and community data
                checks on the About page. Your details stay private either way.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/about" className="btn-secondary">
                Read our story
              </Link>
              <Link href="/about#donate" className="btn-primary">
                Support the project
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </main>
  );
}
