"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import {
  hasProfileData,
  useStudentProfile,
} from "@/hooks/useStudentProfile";
import { useInstituteData } from "@/hooks/useInstituteData";
import { usePredictionMode } from "@/hooks/usePredictionMode";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useWhatIfProfile } from "@/hooks/useWhatIfProfile";
import { useSiteStats } from "@/components/SiteStatsProvider";
import { rankInstitutesForStudent } from "@/utils/predictorEngine";
import {
  displayText,
  formatCurrency,
  formatLpa,
  formatNumber,
  formatPercent,
  piCallLabel,
  toFiniteNumber,
} from "@/utils/format";
import { Card, EmptyState, InlineAlert, Skeleton, StatusPill } from "@/components/ui";
import ProfileEditorCard from "@/components/ProfileEditorCard";
import ProfileSummaryCard, {
  getProfileSummaryItems,
} from "@/components/ProfileSummaryCard";
import MethodologyNotice from "@/components/MethodologyNotice";
import TargetCutoffNotice from "@/components/TargetCutoffNotice";
import WhatIfPanel from "@/components/WhatIfPanel";
import ConnectWithMe from "@/components/ConnectWithMe";
import DataSourceCredit from "@/components/DataSourceCredit";
import { TargetFlagPill } from "@/components/TargetCatCell";
import {
  ArrowDownIcon,
  ArrowRightIcon,
  CompassIcon,
  SearchIcon,
} from "@/components/icons";
import {
  compareHomeRanking,
  isReachablePrediction,
  latestAvgStipend,
  roiRatioForInstitute,
  sortPredictionsByColumn,
} from "@/utils/predictionTable";
import { getPredictionSortOptions } from "@/utils/predictionSortOptions";

type InstitutePrediction = {
  institute: {
    institute_id: string | number;
    institute_name?: string | null;
    tier?: string | null;
    location?: string | null;
    fees?: number | null;
    avg_stipend_2025?: number | null;
    avg_stipend_2024?: number | null;
    avg_stipend_2023?: number | null;
    avg_stipend_2022?: number | null;
  };
  chanceTier: string;
  chancePercentage: number;
  calculatedPiScore: number;
  calculatedCsScore: number;
  targetCsCutoff: number | null;
  piScoreForCutoff: number | null;
  targetPiCutoff: number | null;
  targetPiCutoffType: string | null;
  piCutoffYear?: number | null;
  clearedSectionals: boolean;
  eligibleForCall: boolean;
  requiredGdPiPoints: number | null;
  requiredGdPiPercentage: number | null;
  difficultyTier: string | null;
  gdpiStatus: string;
  unreachable?: boolean;
  waitlist?: {
    status: string;
    borderline: boolean;
    available: boolean;
    gapToHeadline: number | null;
    buffer: number | null;
    historicalSpread: number | null;
    averageMovement: number | null;
    latestMovement: number | null;
    years: number[];
  } | null;
  mode?: "actual" | "target";
  targetPercentile?: number | null;
  targetScaledScore?: number | null;
  targetPercentileEquivalent?: number | null;
  targetScorePercent?: number | null;
  targetCutoff?: number | null;
  targetCutoffType?: string | null;
  targetCutoffYear?: number | null;
  targetProjectedYear?: number | null;
  targetCategory?: string | null;
  targetFlag?: string | null;
  targetNote?: string | null;
  targetSectionalMax?: number | null;
  targetSectionals?: {
    varc?: number | null;
    dilr?: number | null;
    qa?: number | null;
    class10?: number | null;
    class12?: number | null;
    graduation?: number | null;
  } | null;
  target?: {
    cutoffMethod?: string;
    cutoffYears?: number[];
    cutoffType?: string | null;
    feasible?: boolean;
    [key: string]: unknown;
  } | null;
};

const percentChecks = [
  ["cat_overall", "Overall percentile"],
  ["varc_percentile", "VARC percentile"],
  ["dilr_percentile", "DILR percentile"],
  ["qa_percentile", "QA percentile"],
  ["class_10_percentage", "Class 10 percentage"],
  ["class_12_percentage", "Class 12 percentage"],
  ["graduation_percentage", "Graduation percentage"],
] as const;

const CHANCE_CARD_STYLES: Record<string, { text: string; bar: string }> = {
  High: { text: "text-emerald-700", bar: "bg-emerald-500" },
  Moderate: { text: "text-sky-700", bar: "bg-sky-500" },
  Borderline: { text: "text-amber-700", bar: "bg-amber-500" },
  Low: { text: "text-amber-700", bar: "bg-amber-500" },
  Ineligible: { text: "text-rose-700", bar: "bg-rose-400" },
};

const DIFFICULTY_TEXT_STYLES: Record<string, string> = {
  Toddler: "text-emerald-700",
  Easy: "text-sky-700",
  Normal: "text-amber-700",
  Hard: "text-orange-700",
  Hell: "text-rose-700",
  Unreachable: "text-rose-700",
};

function formatFeesCompact(value: unknown) {
  const parsed = toFiniteNumber(value);
  if (parsed === null) return "N/A";
  if (parsed >= 100000) return `₹${formatNumber(parsed / 100000, 2)} L`;
  return formatCurrency(parsed);
}

function formatGdpiNeeded(result: InstitutePrediction) {
  if (result.gdpiStatus === "Already meets cutoff") return "Already met";
  if (result.unreachable) return "Unreachable";
  if (result.requiredGdPiPercentage === null) return "N/A";
  return formatPercent(result.requiredGdPiPercentage, 1);
}

function CardMetric({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] leading-4 text-slate-500">{label}</dt>
      <dd className="mt-0.5 break-words text-sm font-bold leading-5 text-slate-950">
        {children}
      </dd>
    </div>
  );
}

function CollegeResultCard({
  result,
  index,
  isTarget,
}: {
  result: InstitutePrediction;
  index: number;
  isTarget: boolean;
}) {
  const chanceTone = CHANCE_CARD_STYLES[result.chanceTier] ?? CHANCE_CARD_STYLES.High;
  const chancePct = Math.max(
    0,
    Math.min(100, toFiniteNumber(result.chancePercentage) ?? 0),
  );
  const difficulty = result.unreachable
    ? "Unreachable"
    : displayText(result.difficultyTier, "N/A");
  const difficultyTone = DIFFICULTY_TEXT_STYLES[difficulty] ?? "text-slate-600";
  const roi = roiRatioForInstitute(result.institute);
  const roiValue = roi === null ? "N/A" : `${formatNumber(roi, 2)}×`;
  const feesValue = formatFeesCompact(result.institute.fees);
  const placementValue = formatLpa(latestAvgStipend(result.institute));
  const targetPercentile = toFiniteNumber(result.targetPercentile);
  const targetScaledScore = toFiniteNumber(result.targetScaledScore);
  const targetValue =
    targetPercentile !== null
      ? formatNumber(targetPercentile, 2)
      : targetScaledScore !== null
        ? formatNumber(targetScaledScore, 1)
        : "N/A";
  const targetLabel =
    targetPercentile !== null
      ? "CAT percentile needed"
      : targetScaledScore !== null
        ? "CAT score needed"
        : "Target";
  const cutoffIsPercentile = result.targetPiCutoffType === "percentile";
  const cutoffLabel = cutoffIsPercentile ? "Predicted %ile" : "Predicted cutoff";
  const cutoffValue =
    result.targetPiCutoff === null || result.targetPiCutoff === undefined
      ? "N/A"
      : formatNumber(result.targetPiCutoff, 2);
  const cutoffTitle = `${piCallLabel(result)} predicted cutoff${
    result.piCutoffYear ? ` · ${result.piCutoffYear}` : ""
  }`;
  const sectionalRows = result.targetSectionals
    ? (
        [
          ["VARC", result.targetSectionals.varc],
          ["DILR", result.targetSectionals.dilr],
          ["QA", result.targetSectionals.qa],
        ] as [string, number | null | undefined][]
      ).filter(([, value]) => toFiniteNumber(value) !== null)
    : [];
  const profilePoints = toFiniteNumber(result.target?.profilePoints);
  const breakdownHref = `/college-prediction?instituteId=${encodeURIComponent(
    String(result.institute.institute_id ?? ""),
  )}`;

  return (
    <Card
      as="article"
      className="reveal-up group relative flex flex-col p-5 transition hover:border-indigo-200/80"
      style={{ animationDelay: `${Math.min(index * 45, 180)}ms` }}
    >
      <Link
        href={breakdownHref}
        aria-label={`${index + 1}. ${displayText(
          result.institute.institute_name,
        )}: view full breakdown`}
        className="absolute inset-0 z-10 rounded-[22px]"
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-black leading-6 tracking-[-0.02em] text-slate-950">
            <span className="underline decoration-indigo-300 decoration-2 underline-offset-4 transition group-hover:text-indigo-800 group-hover:decoration-indigo-500">
              {index + 1}. {displayText(result.institute.institute_name)}
            </span>
          </h3>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {displayText(result.institute.tier)} ·{" "}
            {displayText(result.institute.location)}
          </p>
        </div>
        <div className="shrink-0 text-right">
          {isTarget ? (
            <>
              <p className="text-2xl font-black leading-7 tracking-[-0.02em] tabular-nums text-[color:var(--ring)]">
                {targetValue}
              </p>
              <p className="mt-0.5 max-w-28 text-[11px] leading-4 text-slate-500">
                {targetLabel}
              </p>
              {targetPercentile === null &&
                toFiniteNumber(result.targetPercentileEquivalent) !== null && (
                  <p className="mt-0.5 max-w-28 text-[10px] leading-3 text-slate-400">
                    ≈{" "}
                    {formatNumber(result.targetPercentileEquivalent, 1)}{" "}
                    percentile
                  </p>
                )}
            </>
          ) : (
            <>
              <p
                className={`text-2xl font-black leading-7 tabular-nums ${chanceTone.text}`}
              >
                {Math.round(chancePct)}%
              </p>
              <p className="mt-0.5 text-[11px] leading-4 text-slate-500">
                call chance
              </p>
            </>
          )}
        </div>
      </div>

      {isTarget ? (
        <div className="mt-3">
          {result.targetFlag ? (
            <TargetFlagPill flag={result.targetFlag} />
          ) : (
            <StatusPill tone={result.target?.feasible ? "indigo" : "amber"}>
              {result.target?.feasible ? "Target possible" : "Stretch target"}
            </StatusPill>
          )}
        </div>
      ) : (
        <div
          className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100"
          aria-hidden="true"
        >
          <div
            className={`h-full rounded-full ${chanceTone.bar}`}
            style={{ width: `${chancePct}%` }}
          />
        </div>
      )}

      <dl className="mt-4 grid grid-cols-3 gap-x-3 gap-y-4">
        {isTarget ? (
          <>
            <CardMetric label={cutoffLabel}>
              <span title={cutoffTitle}>{cutoffValue}</span>
            </CardMetric>
            <CardMetric label="Min sectionals">
              {sectionalRows.length ? (
                <span className="block space-y-0.5 text-xs leading-4">
                  {sectionalRows.map(([label, value]) => (
                    <span key={label} className="block">
                      <span className="font-semibold text-slate-500">
                        {label}
                      </span>{" "}
                      <span className="font-bold tabular-nums text-slate-900">
                        {formatNumber(value, 2)}
                      </span>
                    </span>
                  ))}
                </span>
              ) : (
                "N/A"
              )}
            </CardMetric>
            <CardMetric label="Fees">{feesValue}</CardMetric>
            <CardMetric label="Avg placement">{placementValue}</CardMetric>
            <CardMetric label="ROI">{roiValue}</CardMetric>
            <CardMetric label="Profile points">
              {profilePoints === null ? "N/A" : formatNumber(profilePoints, 2)}
            </CardMetric>
          </>
        ) : (
          <>
            <CardMetric label="GD/PI needed">
              {formatGdpiNeeded(result)}
            </CardMetric>
            <CardMetric label="Difficulty">
              <span
                className={difficultyTone}
                title={result.gdpiStatus || undefined}
              >
                {difficulty}
              </span>
            </CardMetric>
            <CardMetric label="ROI">{roiValue}</CardMetric>
            <CardMetric label="Fees">{feesValue}</CardMetric>
            <CardMetric label="Avg placement">{placementValue}</CardMetric>
            <CardMetric label={cutoffLabel}>
              <span title={cutoffTitle}>{cutoffValue}</span>
            </CardMetric>
          </>
        )}
      </dl>
    </Card>
  );
}

function ResultCardSkeleton() {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
        </div>
        <Skeleton className="h-8 w-16" />
      </div>
      <Skeleton className="mt-4 h-1.5 w-full rounded-full" />
      <div className="mt-4 grid grid-cols-3 gap-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="space-y-1.5">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
    </Card>
  );
}

export default function Home() {
  const {
    profile,
    setProfile,
    profileError,
    user,
    loading: authLoading,
  } = useStudentProfile();
  const { data, loading, error } = useInstituteData();
  const { mode, setMode } = usePredictionMode();
  const { recordPredictorRun } = useSiteStats();
  const isTarget = mode === "target";
  const [showResults, setShowResults] = useState(false);
  const [showSetupPrompt, setShowSetupPrompt] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [validation, setValidation] = useState("");
  const [cardSort, setCardSort] = useState("best");
  const whatIf = useWhatIfProfile(profile);
  const activeProfile = whatIf.dirty ? whatIf.simulatedProfile : profile;
  const debouncedProfile = useDebouncedValue(activeProfile, 300);
  const deferredProfile = useDeferredValue(debouncedProfile);
  const resultsActive = showResults;
  const liveResults = useMemo(() => {
    if (!resultsActive) return [] as InstitutePrediction[];
    const ranked = rankInstitutesForStudent(deferredProfile, data, {
      mode,
    }) as InstitutePrediction[];
    if (mode === "target") {
      const reachableTargets = ranked.filter(
        (item) =>
          item?.target?.feasible !== false && item?.targetFlag !== "Impossible",
      );
      return reachableTargets.slice(0, 10);
    }
    const reachable = ranked.filter((item) => isReachablePrediction(item));
    return [...reachable].sort(compareHomeRanking).slice(0, 10);
  }, [resultsActive, deferredProfile, data, mode]);
  const sortOptions = useMemo(
    () => getPredictionSortOptions(isTarget),
    [isTarget],
  );
  const displayedResults = useMemo(() => {
    const selectedOption = sortOptions.find(
      (option) => option.value === cardSort,
    );
    if (!selectedOption?.direction) return liveResults;
    return sortPredictionsByColumn(
      liveResults,
      selectedOption.value,
      selectedOption.direction,
    ) as InstitutePrediction[];
  }, [liveResults, sortOptions, cardSort]);
  const summaryItems = useMemo(
    () => getProfileSummaryItems(debouncedProfile, isTarget),
    [debouncedProfile, isTarget],
  );

  const changeMode = (nextMode: string) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setCardSort("best");
    setEditorOpen(false);
    setShowResults(false);
    setValidation("");
  };

  const scrollBehavior = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth";

  const scrollAfterFrame = (id: string) => {
    window.requestAnimationFrame(() =>
      window.requestAnimationFrame(() => {
        document.getElementById(id)?.scrollIntoView({
          behavior: scrollBehavior(),
          block: "start",
        });
      }),
    );
  };

  const handleSummaryToggleMobile = () => {
    if (editorOpen) {
      setEditorOpen(false);
      scrollAfterFrame("top-colleges");
    } else {
      setEditorOpen(true);
    }
  };

  const focusProfileForm = () => {
    setEditorOpen(true);
    window.setTimeout(() => {
      const target = document.getElementById("profile-details");
      if (!target) return;
      target.scrollIntoView({
        behavior: scrollBehavior(),
        block: "start",
      });
      target
        .querySelector<HTMLElement>("select, input, textarea, button")
        ?.focus({ preventScroll: true });
    }, 120);
  };

  const focusProfileField = (field: string | null | undefined) => {
    if (!field) return;
    setEditorOpen(true);
    window.setTimeout(() => {
      const target = document.querySelector<HTMLElement>(
        `#profile-details [data-profile-field="${field}"]`,
      );
      if (!target) return;
      target.scrollIntoView({
        behavior: scrollBehavior(),
        block: "center",
      });
      target.focus({ preventScroll: true });
    }, 120);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("setup") !== "1") return;
    const timer = window.setTimeout(() => {
      setShowSetupPrompt(true);
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      document.getElementById("profile-details")?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      });
    }, 120);
    return () => window.clearTimeout(timer);
  }, []);

  const updateProfile = (patch: Record<string, unknown>) => {
    setProfile(patch);
    setValidation("");
  };

  const updateNumber = (field: string, value: string) => {
    updateProfile({ [field]: toFiniteNumber(value) });
  };

  const getTopColleges = () => {
    setValidation("");
    if (loading) {
      setValidation("Institute data is still loading. Please try again in a moment.");
      return false;
    }
    if (!isTarget && !hasProfileData(activeProfile)) {
      setValidation("Enter at least your CAT overall percentile or overall marks to run the model.");
      return false;
    }
    const checks = isTarget
      ? percentChecks.filter(([field]) =>
          ["class_10_percentage", "class_12_percentage", "graduation_percentage"].includes(
            field,
          ),
        )
      : percentChecks;
    for (const [field, label] of checks) {
      const value = toFiniteNumber(activeProfile[field]);
      if (value !== null && (value < 0 || value > 100)) {
        setValidation(`${label} must be between 0 and 100.`);
        return false;
      }
    }
    setProfile(profile);
    setEditorOpen(false);
    setShowResults(true);
    scrollAfterFrame("top-colleges");
    void recordPredictorRun();
    return true;
  };

  const handleCheckMyChances = () => {
    if (!getTopColleges()) {
      setEditorOpen(true);
      scrollAfterFrame("profile-details");
    }
  };

  return (
    <main className="min-h-[calc(100dvh-4rem)] pb-28 lg:pb-10">
      <section className="landing-hero relative overflow-hidden border-b border-slate-200/80 bg-white">
        <div className="relative mx-auto flex max-w-7xl flex-col gap-8 px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
          <div className="lg:grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:items-center lg:gap-8">
            <h1 className="max-w-3xl text-4xl font-black leading-[0.98] tracking-[-0.04em] text-slate-950 sm:text-5xl lg:text-6xl">
              Know where you stand.
              <span className="block text-[color:var(--accent-warm)]">
                Decide where to go.
              </span>
            </h1>
            <div className="mt-5 lg:mt-0">
              <p className="max-w-[65ch] text-base leading-7 text-slate-600">
                Check your chances of getting a college call, find the CAT score you need,
                and compare B-schools that actually fit your profile, all in one free place.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                <StatusPill tone="indigo">37 B-schools</StatusPill>
                <StatusPill tone="emerald">Placement data from 2022</StatusPill>
                <StatusPill tone="amber">GD/PI difficulty check</StatusPill>
                <StatusPill>Recent cutoff history</StatusPill>
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleCheckMyChances}
                  className="group btn-primary"
                  data-cursor-button="true"
                >
                  Check my chances
                  <ArrowDownIcon className="h-4 w-4 transition-transform duration-200 group-hover:translate-y-0.5" />
                </button>
                <Link
                  href="/college-comparison"
                  className="btn-secondary"
                  data-cursor-button="true"
                >
                  Compare colleges
                </Link>
              </div>
              <p className="mt-3 text-xs text-slate-500">
                Free to use. No sign-up needed to try the calculator.
              </p>
            </div>
          </div>

          <div className="surface-dark rounded-2xl p-6 sm:p-7 lg:p-8">
            <div className="lg:flex lg:items-center lg:justify-between lg:gap-8">
              <div className="flex items-center gap-3">
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-white/[0.06]">
                  <Image
                    src="/Gaurab.jpg"
                    alt="Gaurab Mahanta, builder of CAT Helper"
                    fill
                    sizes="48px"
                    className="object-cover object-[48%_20%]"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-black text-white">
                    Gaurab Mahanta (Kaito)
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Builder of CAT Helper
                  </p>
                </div>
              </div>
              <ConnectWithMe
                inlineOnDesktop
                className="mt-4 lg:mt-0"
              />
            </div>
            <div className="mt-5 lg:mt-6 lg:border-t lg:border-white/10 lg:pt-5">
              <h2 className="text-lg font-black tracking-[-0.02em]">
                Why I built CAT Helper
              </h2>
              <div className="mt-3 space-y-3 text-sm leading-6 text-slate-300 lg:columns-2 lg:gap-8 lg:space-y-0 xl:gap-10">
                <p className="break-inside-avoid text-slate-200 lg:mb-3">
                  Hi, I&apos;m Gaurab, a two-time 94+ percentiler in CAT. Preparing for CAT
                  and getting into a B-school already costs aspirants so much - exam fees,
                  coaching, mock tests, GD/PI and interview preparation, and travel for
                  interviews. On top of that, many online CAT helpers that are actually good
                  sit behind paywalls.
                </p>
                <p className="break-inside-avoid lg:mb-3">
                  CAT is only the first step. Your school and college marks, work experience,
                  category, and other profile details also matter, and even a very high
                  percentile does not guarantee a call or a seat.
                </p>
                <p className="break-inside-avoid lg:mb-3">
                  So I built CAT Helper as a free, independent place to check your chances,
                  see what to improve, compare colleges, and plan your GD/PI preparation. I
                  started it on my own using RTI data from previous years, so it is still an
                  early calculator and may not be 100% accurate yet - there may be some
                  discrepancies. With verified data, corrections, and interview experiences
                  from the community, I hope it keeps growing until it becomes one of the
                  best CAT helpers with near-100% accuracy.
                </p>
                <p className="break-inside-avoid lg:mb-3">
                  I cannot remove the CAT form fee or the cost of travelling to interviews,
                  but if this can cut down what we spend on coaching centres, paid CAT
                  helpers, mock tests, and interview prep - and save aspirants some of their
                  hard-earned money - it will be worth it.
                </p>
                <p className="break-inside-avoid lg:mb-0">
                  And if the predictor says you are short by some points for an
                  institution, do not take that as a no directly. It is a predictor, not a
                  final decision - take it as how much tougher it may be and how much more
                  hard work it could take.
                </p>
              </div>
              <DataSourceCredit
                className="mt-3 text-slate-400 lg:mt-4"
                linkClassName="text-rose-200 hover:text-white"
              />
              <p className="mt-4 text-xs font-semibold text-rose-200">
                No ads. No selling your data. Built by an aspirant, for aspirants.
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <MethodologyNotice />
      </div>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 pb-8 pt-5 sm:px-6 lg:grid-cols-[420px_minmax(0,1fr)] lg:items-start lg:px-8">
        <div
          id="top-colleges"
          className="order-1 min-w-0 lg:col-start-2 lg:row-start-1"
        >
          <div className="flex flex-wrap items-end justify-between gap-3 px-1">
            <div>
              <h2 className="text-2xl font-black tracking-[-0.03em] text-slate-950">
                {isTarget ? "Colleges within reach for this target" : "Your top 10 colleges"}
              </h2>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                {isTarget
                  ? "Colleges where this target is possible for your profile, easiest first."
                  : "Colleges where you have a realistic chance of a call, best match first."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {resultsActive && (
                <StatusPill tone="emerald">
                  {displayedResults.length} of {liveResults.length} colleges
                </StatusPill>
              )}
            </div>
          </div>
        </div>

        {resultsActive && (
          <div className="order-2 min-w-0 lg:col-start-2 lg:row-start-2">
            <ProfileSummaryCard
              items={summaryItems}
              isEditing={editorOpen}
              onToggleMobile={handleSummaryToggleMobile}
              onFocusForm={focusProfileForm}
              onItemClick={focusProfileField}
            />
          </div>
        )}

        <aside
          id="profile-details"
          className={`order-3 min-w-0 lg:sticky lg:top-24 lg:col-start-1 lg:self-start ${
            resultsActive ? "lg:row-span-3" : "lg:row-span-2"
          } ${resultsActive && !editorOpen ? "hidden lg:block" : ""}`}
        >
          <ProfileEditorCard
            profile={profile}
            mode={mode}
            onChangeMode={changeMode}
            updateProfile={updateProfile}
            updateNumber={updateNumber}
            onSubmit={getTopColleges}
            submitDisabled={loading}
            showSetupPrompt={showSetupPrompt}
            validation={validation}
            profileError={profileError}
          />
        </aside>

        <section
          className={`order-4 min-w-0 lg:col-start-2 ${
            resultsActive ? "lg:row-start-3" : "lg:row-start-2"
          }`}
          aria-label="College matches"
        >
          {resultsActive && !loading && (
            <WhatIfPanel
              simulatedProfile={whatIf.simulatedProfile}
              dirty={whatIf.dirty}
              onChange={whatIf.update}
              onReset={whatIf.reset}
              onApply={() => {
                setProfile(whatIf.simulatedProfile);
                whatIf.reset();
              }}
              onEditDetails={focusProfileForm}
              mode={mode}
              className="mb-4"
            />
          )}

          {error && (
            <InlineAlert tone="error" title="College data unavailable" className="mb-4">
              {error}
            </InlineAlert>
          )}

          {!loading && resultsActive && isTarget && (
            <TargetCutoffNotice className="mb-4" />
          )}

          {!loading && resultsActive && displayedResults.length > 0 && (
            <div className="mb-4 flex items-center justify-between gap-3">
              <label
                htmlFor="landing-college-sort"
                className="shrink-0 text-sm font-bold text-slate-700"
              >
                Sort by
              </label>
              <div className="min-w-0 flex-1 sm:max-w-[260px]">
                <select
                  id="landing-college-sort"
                  aria-label="Sort predicted colleges by"
                  value={cardSort}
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
          )}

          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <ResultCardSkeleton key={index} />
              ))}
            </div>
          ) : !resultsActive ? (
            <EmptyState
              icon={<SearchIcon className="h-6 w-6" />}
              title={isTarget ? "Find the CAT score you need" : "Your college list is ready when you are"}
              description={
                isTarget
                  ? "Add your school marks, work experience, and other details on the left. We'll work out the CAT percentile or score each college would need from you."
                  : "Fill in your CAT scores and profile on the left, then check your chances. You'll see colleges that fit your profile and the GD/PI score each one may need."
              }
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  {isTarget ? (
                    <>
                      <StatusPill tone="indigo">Based on your profile</StatusPill>
                      <StatusPill tone="emerald">Percentile or CAT score</StatusPill>
                      <StatusPill tone="amber">Minimum sectionals</StatusPill>
                    </>
                  ) : (
                    <>
                      <StatusPill tone="indigo">Basic eligibility</StatusPill>
                      <StatusPill tone="emerald">Call chances</StatusPill>
                      <StatusPill tone="amber">GD/PI difficulty</StatusPill>
                    </>
                  )}
                </div>
              }
            />
          ) : liveResults.length === 0 ? (
            <EmptyState
              icon={<CompassIcon className="h-6 w-6" />}
              title={
                data.institutes.length > 0
                  ? "No matching colleges yet"
                  : "No college data yet"
              }
              description={
                data.institutes.length > 0
                  ? isTarget
                    ? "No college has a feasible target for this profile yet. Try adding or updating your marks, work experience, and other details."
                    : "Every college is currently out of reach for this profile. Update your scores and details, or try different values on the left."
                  : "College data could not be loaded right now. Please try again shortly."
              }
            />
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                {displayedResults.map((result, index) => (
                  <CollegeResultCard
                    key={result.institute.institute_id}
                    result={result}
                    index={index}
                    isTarget={isTarget}
                  />
                ))}
              </div>
              <p className="mt-4 px-1 text-[11px] leading-5 text-slate-500">
                {isTarget ? (
                  <>
                    This works backwards from each college&apos;s call cutoff using your
                    profile details. It assumes similar performance across all sections -
                    minimum sectional and academic requirements still apply separately.
                    Open the full college list for each target breakdown. These are
                    estimates, not a final decision - if a target looks out of reach,
                    take it as how much tougher it may be and how much more hard work it
                    could take.
                  </>
                ) : (
                  <>
                    Best match ranks college tier 60%, GD/PI score needed 20%, and return
                    on investment 20%. Only colleges where you have a realistic chance of
                    a call are shown. These are estimates based on predicted next-year
                    cutoffs from recent trends, not an admission guarantee. Avg
                    placement uses the most recent average stipend on record. If the
                    predictor says a college is
                    out of reach or you are short by some points, do not take it as a no
                    directly - take it as how much tougher it may be and how much more
                    hard work it could take.
                  </>
                )}
              </p>
            </>
          )}

          {!loading &&
            resultsActive &&
            liveResults.length > 0 && (
              <div className="mt-4 flex justify-center">
                <Link
                  href="/college-prediction#college-results"
                  className="group btn-primary"
                >
                  Check all colleges
                  <ArrowRightIcon className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </div>
            )}
        </section>
      </div>

      <div className="mx-auto max-w-7xl px-4 pb-6 sm:px-6 lg:px-8">
        <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="max-w-3xl">
            <h2 className="text-lg font-black tracking-[-0.02em] text-slate-950">
              Built by an aspirant. Kept free by the community.
            </h2>
            <p className="mt-2 text-xs leading-6 text-slate-600 sm:text-sm">
              No ads, no selling your details, and no paid rankings. If this helped you,
              read the story behind the project or support hosting and upkeep so it stays
              independent.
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

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 shadow-[0_-18px_40px_-30px_rgba(48,40,28,0.35)] lg:hidden">
        <div className="safe-x mx-auto flex max-w-7xl gap-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {authLoading ? (
            <span
              className="btn-primary pointer-events-none flex-1 opacity-60"
              aria-busy="true"
            >
              Checking account…
            </span>
          ) : (
            <Link
              href={user ? "/home" : "/login"}
              className="btn-primary flex-1"
            >
              {user ? "My dashboard" : "Sign in"}
            </Link>
          )}
          <Link
            href="/college-prediction#college-results"
            className="btn-secondary flex-1"
          >
            Check all colleges
          </Link>
        </div>
      </div>
    </main>
  );
}

