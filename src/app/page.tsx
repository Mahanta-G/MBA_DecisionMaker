"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import {
  hasProfileData,
  useStudentProfile,
} from "@/hooks/useStudentProfile";
import { useInstituteData } from "@/hooks/useInstituteData";
import { usePredictionMode } from "@/hooks/usePredictionMode";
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
  piCallScore,
  toFiniteNumber,
} from "@/utils/format";
import {
  Card,
  ChanceBadge,
  DifficultyBadge,
  EmptyState,
  InlineAlert,
  SkeletonTable,
  StatusPill,
} from "@/components/ui";
import WhatIfPanel from "@/components/WhatIfPanel";
import TableScrollHint, {
  useHorizontalOverflow,
} from "@/components/TableScrollHint";
import MethodologyNotice from "@/components/MethodologyNotice";
import SortableHeader from "@/components/SortableHeader";
import PredictionModeSelect from "@/components/PredictionModeSelect";
import TargetCatCell from "@/components/TargetCatCell";
import TargetSectionalsCell from "@/components/TargetSectionalsCell";
import {
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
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

const percentileFields: [string, string][] = [
  ["cat_overall", "Overall percentile"],
  ["varc_percentile", "VARC percentile"],
  ["dilr_percentile", "DILR percentile"],
  ["qa_percentile", "QA percentile"],
];

const markFields: [string, string][] = [
  ["overall_marks", "Overall marks"],
  ["varc_marks", "VARC marks"],
  ["dilr_marks", "DILR marks"],
  ["qa_marks", "QA marks"],
];

const academicFields: [string, string][] = [
  ["class_10_percentage", "Class 10 %"],
  ["class_12_percentage", "Class 12 %"],
  ["graduation_percentage", "Graduation %"],
];

const flagFields: [string, string][] = [
  ["has_masters", "Masters degree"],
  ["is_ini", "Institute of national importance"],
  ["has_diversity_leadership", "Diversity leadership"],
  ["has_prof_qualification", "Professional qualification"],
  ["is_non_engg", "Non-engineering background"],
];

const percentChecks = [
  ["cat_overall", "Overall percentile"],
  ["varc_percentile", "VARC percentile"],
  ["dilr_percentile", "DILR percentile"],
  ["qa_percentile", "QA percentile"],
  ["class_10_percentage", "Class 10 percentage"],
  ["class_12_percentage", "Class 12 percentage"],
  ["graduation_percentage", "Graduation percentage"],
] as const;

function InputField({
  label,
  value,
  onChange,
  placeholder = "—",
  type = "number",
  min = "0",
  step = "any",
}: {
  label: string;
  value: string | number | null | undefined;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  min?: string;
  step?: string;
}) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <input
        type={type}
        min={min}
        step={step}
        value={value === null || value === undefined ? "" : String(value)}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="field mt-1.5"
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="field mt-1.5"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option === "Non_Male" ? "Non-male / female" : option}
          </option>
        ))}
      </select>
    </label>
  );
}

function FlagPills({
  label,
  active,
  onChange,
}: {
  label: string;
  active: boolean;
  onChange: (next: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
      <span className="pr-2 text-[11px] font-semibold leading-4 text-slate-600">{label}</span>
      <div className="flex shrink-0 rounded-lg bg-slate-100 p-0.5" role="group" aria-label={label}>
        <button
          type="button"
          aria-pressed={active}
          onClick={() => onChange(1)}
          className={`inline-flex min-h-8 min-w-11 items-center justify-center rounded-md px-3 py-1.5 text-[10px] font-bold ${
            active ? "bg-slate-900 text-white shadow-sm" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Yes
        </button>
        <button
          type="button"
          aria-pressed={!active}
          onClick={() => onChange(0)}
          className={`inline-flex min-h-8 min-w-11 items-center justify-center rounded-md px-3 py-1.5 text-[10px] font-bold ${
            !active ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          No
        </button>
      </div>
    </div>
  );
}

function GdpiNeeded({ result }: { result: InstitutePrediction }) {
  if (result.gdpiStatus === "Already meets cutoff") {
    return <span className="font-semibold text-emerald-700">Already met</span>;
  }
  if (result.unreachable) {
    return <span className="font-semibold text-rose-600">Unreachable</span>;
  }
  if (result.requiredGdPiPercentage === null) {
    return <span className="text-slate-400">N/A</span>;
  }
  return (
    <div>
      <p className="font-semibold text-slate-800">
        {formatPercent(result.requiredGdPiPercentage, 1)} of max
      </p>
      <p className="mt-0.5 text-[11px] text-slate-500">
        +{formatNumber(result.requiredGdPiPoints, 2)} composite pts
      </p>
    </div>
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
  const [validation, setValidation] = useState("");
  const { scrollRef: resultsTableRef, overflowing: resultsTableOverflowing } =
    useHorizontalOverflow();
  const [sortConfig, setSortConfig] = useState<{
    key: string;
    direction: "asc" | "desc";
  } | null>(null);
  const whatIf = useWhatIfProfile(profile);
  const activeProfile = whatIf.dirty ? whatIf.simulatedProfile : profile;
  const deferredActiveProfile = useDeferredValue(activeProfile);
  const resultsActive = showResults || whatIf.dirty;
  const liveResults = useMemo(() => {
    if (!resultsActive) return [] as InstitutePrediction[];
    const ranked = rankInstitutesForStudent(deferredActiveProfile, data, {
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
  }, [resultsActive, deferredActiveProfile, data, mode]);
  const displayedResults = useMemo(
    () =>
      sortConfig
        ? (sortPredictionsByColumn(
            liveResults,
            sortConfig.key,
            sortConfig.direction,
          ) as InstitutePrediction[])
        : liveResults,
    [liveResults, sortConfig],
  );

  const handleSort = (key: string) => {
    setSortConfig((previous) =>
      previous?.key === key
        ? {
            key,
            direction: previous.direction === "asc" ? "desc" : "asc",
          }
        : { key, direction: "asc" },
    );
  };

  const changeMode = (nextMode: string) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setSortConfig(null);
    setShowResults(false);
    setValidation("");
  };

  useEffect(() => {
    if (!showResults) return;
    window.requestAnimationFrame(() =>
      document.getElementById("top-colleges")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      }),
    );
  }, [showResults]);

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
    whatIf.reset();
    setShowResults(false);
    setValidation("");
  };

  const updateNumber = (field: string, value: string) => {
    updateProfile({ [field]: value === "" ? null : Number(value) });
  };

  const hasTargetProfileSignals =
    ["class_10_percentage", "class_12_percentage", "graduation_percentage"].some(
      (field) => toFiniteNumber(activeProfile?.[field]) !== null,
    ) || (toFiniteNumber(activeProfile?.work_ex_months) ?? 0) > 0;

  const getTopColleges = () => {
    setValidation("");
    if (loading) {
      setValidation("Institute data is still loading. Please try again in a moment.");
      return;
    }
    if (!isTarget && !hasProfileData(profile)) {
      setValidation("Enter at least your CAT overall percentile or overall marks to run the model.");
      return;
    }
    const checks = isTarget
      ? percentChecks.filter(([field]) =>
          ["class_10_percentage", "class_12_percentage", "graduation_percentage"].includes(
            field,
          ),
        )
      : percentChecks;
    for (const [field, label] of checks) {
      const value = toFiniteNumber(profile[field]);
      if (value !== null && (value < 0 || value > 100)) {
        setValidation(`${label} must be between 0 and 100.`);
        return;
      }
    }
    whatIf.reset();
    setProfile(profile);
    setShowResults(true);
    void recordPredictorRun();
  };

  const applySimulation = () => {
    setProfile(whatIf.simulatedProfile);
    whatIf.reset();
    setShowResults(true);
  };

  return (
    <main className="min-h-[calc(100dvh-4rem)] pb-28 lg:pb-10">
      <section className="landing-hero relative overflow-hidden border-b border-slate-200/80 bg-white">
        <div className="relative mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1.35fr_.65fr] lg:items-center lg:px-8 lg:py-16">
          <div>
            <h1 className="max-w-3xl text-4xl font-black leading-[0.98] tracking-[-0.04em] text-slate-950 sm:text-5xl lg:text-6xl">
              Know where you stand.
              <span className="block text-[color:var(--accent-warm)]">
                Decide where to go.
              </span>
            </h1>
            <p className="mt-5 max-w-[65ch] text-base leading-7 text-slate-600">
              Check your chances of getting a college call, find the CAT score you need,
              and compare B-schools that actually fit your profile — all in one free place.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <StatusPill tone="indigo">37 B-schools</StatusPill>
              <StatusPill tone="emerald">Placement data from 2022</StatusPill>
              <StatusPill tone="amber">GD/PI difficulty check</StatusPill>
              <StatusPill>Recent cutoff history</StatusPill>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#profile-details"
                className="group btn-primary"
                data-cursor-button="true"
              >
                Check my chances
                <ArrowDownIcon className="h-4 w-4 transition-transform duration-200 group-hover:translate-y-0.5" />
              </a>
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

          <div className="surface-dark rounded-2xl p-6 sm:p-7">
            <h2 className="text-lg font-black tracking-[-0.02em]">
              Why I built CAT Helper
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-200">
              Hi, I&apos;m Gaurab — a two-time 94+ percentiler in CAT over the last two
              years. That experience showed me how different the real admission process
              is from the exam itself.
            </p>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              CAT is only the first step. Your school and college marks, work experience,
              category, and other profile details also matter, and even a very high
              percentile does not guarantee a call.
            </p>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              So this is a simple, free place to check your chances and see what to
              improve next. I built it completely on my own using RTI data from previous
              years, so it is still an early calculator and may not be 100% accurate yet
              — there may be some discrepancies. With community help, I hope we can make
              it nearly 100% accurate in the near future and help future generations of
              aspirants too. Use it as a starting point, not a final answer.
            </p>
            <p className="mt-4 text-xs font-semibold text-rose-200">
              No ads. No selling your data. Built by an aspirant, for aspirants.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <MethodologyNotice />
      </div>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 pb-8 pt-5 sm:px-6 lg:grid-cols-[420px_minmax(0,1fr)] lg:px-8">
        <aside
          id="profile-details"
          className="min-w-0 lg:sticky lg:top-24 lg:h-fit"
        >
          <Card className="overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
              <h2 className="text-xl font-black tracking-[-0.025em] text-slate-950">
                Tell us about yourself
              </h2>
              <p className="mt-1.5 text-xs leading-5 text-slate-500">
                Your details save on this device automatically and sync when you sign in.
              </p>
              {showSetupPrompt && (
                <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[11px] leading-5 text-emerald-900">
                  <strong className="font-bold">Welcome to CAT Helper.</strong> Add
                  your CAT scores and academic details here. They will save to your
                  account so you can use them next time.
                </div>
              )}
            </div>

            <div className="space-y-6 px-5 py-5 sm:px-6">
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3">
                <PredictionModeSelect value={mode} onChange={changeMode} />
              </div>
              <section>
                <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                  The basics
                </h3>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <SelectField
                    label="Category"
                    value={String(profile.category ?? "GEN")}
                    options={["GEN", "OBC", "EWS", "SC", "ST"]}
                    onChange={(value) => updateProfile({ category: value })}
                  />
                  <SelectField
                    label="Gender"
                    value={String(profile.gender ?? "Male")}
                    options={["Male", "Non_Male"]}
                    onChange={(value) => updateProfile({ gender: value })}
                  />
                  <SelectField
                    label="Academic stream"
                    value={String(profile.academic_stream ?? "Engineering")}
                    options={["Engineering", "Commerce", "Arts", "Science", "Other"]}
                    onChange={(value) => updateProfile({ academic_stream: value })}
                  />
                  <SelectField
                    label="Professional qualification"
                    value={String(profile.professional_qualification ?? "None")}
                    options={["None", "CA", "CFA", "CS", "ICWA", "Other"]}
                    onChange={(value) => updateProfile({ professional_qualification: value })}
                  />
                </div>
              </section>

              {!isTarget && (
                <>
                  <section>
                    <div className="flex items-center justify-between">
                      <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                        CAT percentiles
                      </h3>
                      <span className="text-[10px] font-semibold text-indigo-600">
                        If you have them
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      {percentileFields.map(([field, label]) => (
                        <InputField
                          key={field}
                          label={label}
                          value={profile[field] as number | null}
                          onChange={(value) => updateNumber(field, value)}
                        />
                      ))}
                    </div>
                  </section>

                  <section>
                    <div className="flex items-center justify-between">
                      <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                        CAT marks
                      </h3>
                      <span className="text-[10px] font-semibold text-indigo-600">
                        Out of 204
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      {markFields.map(([field, label]) => (
                        <InputField
                          key={field}
                          label={label}
                          value={profile[field] as number | null}
                          onChange={(value) => updateNumber(field, value)}
                        />
                      ))}
                    </div>
                    <p className="mt-2 text-[11px] leading-5 text-slate-500">
                      Some colleges use your raw CAT marks instead of percentile. Section
                      marks also matter where VARC, DILR, and QA are checked separately.
                    </p>
                  </section>
                </>
              )}

              <section>
                <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                  School &amp; college marks
                </h3>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {academicFields.map(([field, label]) => (
                    <InputField
                      key={field}
                      label={label}
                      value={profile[field] as number | null}
                      onChange={(value) => updateNumber(field, value)}
                    />
                  ))}
                </div>
              </section>

              <section>
                <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                  Work experience
                </h3>
                <div className="mt-3">
                  <InputField
                    label="Months completed"
                    value={profile.work_ex_months as number | null}
                    onChange={(value) => updateNumber("work_ex_months", value)}
                    placeholder="0"
                  />
                </div>
                <p className="mt-2 text-[11px] leading-5 text-slate-500">
                  Many colleges give points for full-time work experience. The score
                  usually rises until about 24 months and then lowers after 36 months.
                </p>
              </section>

              <section>
                <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                  Other details that may add points
                </h3>
                <div className="mt-3 space-y-2">
                  {flagFields.map(([field, label]) => (
                    <FlagPills
                      key={field}
                      label={label}
                      active={profile[field] === 1}
                      onChange={(value) => updateProfile({ [field]: value })}
                    />
                  ))}
                </div>
                <p className="mt-2 text-[11px] leading-5 text-slate-500">
                  Choose &ldquo;Yes&rdquo; only where it applies to you. Some colleges give
                  extra points for these.
                </p>
              </section>

              {!isTarget && validation && (
                <InlineAlert tone="warning">{validation}</InlineAlert>
              )}
              {isTarget && !hasTargetProfileSignals && (
                <InlineAlert tone="info" title="More details, better estimate">
                  You can use this mode without a CAT score. Adding your school marks,
                  graduation %, work experience, and other details makes the target score
                  more accurate.
                </InlineAlert>
              )}
              {isTarget && validation && (
                <InlineAlert tone="warning">{validation}</InlineAlert>
              )}
              {profileError && (
                <InlineAlert tone="warning" title="Profile not synced">
                  {profileError}
                </InlineAlert>
              )}

              <button
                type="button"
                onClick={getTopColleges}
                disabled={loading}
                className="btn-primary w-full py-3.5 text-sm"
              >
                {isTarget ? "Find my target scores" : "See my top 10 colleges"}
                <ArrowRightIcon className="h-4 w-4" />
              </button>
              <p className="-mt-2 text-center text-[10px] leading-4 text-slate-400">
                For guidance only. This is an early calculator and may not be 100% accurate — always check the latest official rules.
              </p>
            </div>
          </Card>
        </aside>

        <section id="top-colleges" className="min-w-0">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3 px-1">
            <div>
              <h2 className="text-2xl font-black tracking-[-0.03em] text-slate-950">
                {isTarget ? "Colleges within reach for this target" : "Your top 10 colleges"}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {isTarget
                  ? "Only colleges where this target is possible are shown, sorted by how hard the target is. Use the columns to sort by target score, cutoff, fees, or placement — or open the full list for details."
                  : "Only colleges where you have a realistic chance of a call are shown. Ranked mainly by college tier (60%), then GD/PI score needed (20%) and return on investment (20%). Click any column heading to sort."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {whatIf.dirty && <StatusPill tone="amber">Preview active</StatusPill>}
              {(showResults || whatIf.dirty) && (
                <StatusPill tone="emerald">
                  {displayedResults.length} of {liveResults.length} colleges
                </StatusPill>
              )}
            </div>
          </div>

          <WhatIfPanel
            simulatedProfile={whatIf.simulatedProfile}
            dirty={whatIf.dirty}
            onChange={whatIf.update}
            onReset={whatIf.reset}
            onApply={applySimulation}
            className="mb-4"
            mode={mode}
          />

          {error && (
            <InlineAlert tone="error" title="College data unavailable" className="mb-4">
              {error}
            </InlineAlert>
          )}

          {loading ? (
            <SkeletonTable rows={6} columns={6} />
          ) : !showResults && !whatIf.dirty ? (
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
            <Card className="overflow-hidden">
              <TableScrollHint show={resultsTableOverflowing}>
                Swipe or scroll left or right to see all colleges and scores
              </TableScrollHint>
              <div
                ref={resultsTableRef}
                className="max-h-[75vh] overflow-auto thin-scrollbar"
                role="region"
                aria-label="Top college matches table"
                tabIndex={0}
              >
                <table className="w-full min-w-[1180px] text-left text-sm">
                  <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-[0.12em] text-slate-500">
                    <tr>
                      <SortableHeader
                        label="Rank & college"
                        sortKey="institute"
                        sortConfig={sortConfig}
                        onSort={handleSort}
                        className="px-5 py-3.5"
                      />
                      {isTarget ? (
                        <>
                          <SortableHeader
                            label="Target CAT score"
                            sortKey="targetCat"
                            sortConfig={sortConfig}
                            onSort={handleSort}
                            className="px-5 py-3.5"
                          />
                          <SortableHeader
                            label="Call cutoff"
                            sortKey="targetCutoff"
                            sortConfig={sortConfig}
                            onSort={handleSort}
                            className="px-5 py-3.5"
                          />
                          <SortableHeader
                            label="Minimum sectionals"
                            sortKey="targetSectional"
                            sortConfig={sortConfig}
                            onSort={handleSort}
                            className="px-5 py-3.5"
                          />
                          <SortableHeader
                            label="Fees"
                            sortKey="fees"
                            sortConfig={sortConfig}
                            onSort={handleSort}
                            className="px-5 py-3.5"
                          />
                          <SortableHeader
                            label="Avg placement"
                            sortKey="placement"
                            sortConfig={sortConfig}
                            onSort={handleSort}
                            className="px-5 py-3.5"
                          />
                        </>
                      ) : (
                        <>
                          <SortableHeader
                            label="Chance of a call"
                            sortKey="chance"
                            sortConfig={sortConfig}
                            onSort={handleSort}
                            className="px-5 py-3.5"
                          />
                          <SortableHeader
                            label="GD/PI needed"
                            sortKey="gdpi"
                            sortConfig={sortConfig}
                            onSort={handleSort}
                            className="px-5 py-3.5"
                          />
                          <SortableHeader
                            label="Difficulty"
                            sortKey="difficulty"
                            sortConfig={sortConfig}
                            onSort={handleSort}
                            className="px-5 py-3.5"
                          />
                          <SortableHeader
                            label="Return on investment"
                            sortKey="roi"
                            sortConfig={sortConfig}
                            onSort={handleSort}
                            className="px-5 py-3.5"
                          />
                          <SortableHeader
                            label="Fees"
                            sortKey="fees"
                            sortConfig={sortConfig}
                            onSort={handleSort}
                            className="px-5 py-3.5"
                          />
                          <SortableHeader
                            label="Avg placement"
                            sortKey="placement"
                            sortConfig={sortConfig}
                            onSort={handleSort}
                            className="px-5 py-3.5"
                          />
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {displayedResults.map((result, index) => (
                      <tr
                        key={result.institute.institute_id}
                        className="align-top transition hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-start gap-3">
                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-indigo-100 bg-indigo-50 text-xs font-black text-indigo-700">
                              {String(index + 1).padStart(2, "0")}
                            </span>
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900">
                                {displayText(result.institute.institute_name)}
                              </p>
                              <p className="mt-1 text-[11px] text-slate-500">
                                {displayText(result.institute.tier)} ·{" "}
                                {displayText(result.institute.location)}
                              </p>
                              <Link
                                href={`/college-prediction?instituteId=${encodeURIComponent(
                                  String(result.institute.institute_id ?? ""),
                                )}`}
                                className="mt-1 -mx-1 inline-flex min-h-9 items-center gap-1 px-1 py-2 text-[11px] font-bold text-indigo-700 hover:text-indigo-900"
                              >
                                View full breakdown
                                <ArrowUpRightIcon className="h-3.5 w-3.5" />
                              </Link>
                              {!isTarget && (
                                <p className="mt-1 text-[11px] text-slate-400">
                                  {piCallLabel(result)}{" "}
                                  {formatNumber(piCallScore(result), 1)} · cutoff{" "}
                                  {formatNumber(result.targetPiCutoff, 1)}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        {isTarget ? (
                          <>
                            <td className="px-5 py-4">
                              <TargetCatCell prediction={result} />
                            </td>
                            <td className="px-5 py-4">
                              <p className="font-semibold text-slate-800">
                                {formatNumber(result.targetCutoff, 2)}
                              </p>
                              <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                {displayText(result.targetCutoffType, "N/A")}
                              </p>
                              <p className="mt-0.5 text-[10px] text-slate-400">
                                {result.target?.cutoffMethod === "Latest Cutoff"
                                  ? "Latest"
                                  : result.targetProjectedYear
                                    ? "Projected"
                                    : "Latest"}{" "}
                                {result.targetProjectedYear ??
                                  result.targetCutoffYear ??
                                  "available"}{" "}
                                · {displayText(result.targetCategory, "N/A")}
                              </p>
                            </td>
                            <td className="px-5 py-4">
                              <TargetSectionalsCell prediction={result} />
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="px-5 py-4">
                              <ChanceBadge
                                tier={result.chanceTier}
                                percentage={result.chancePercentage}
                              />
                              <div className="mt-2 w-36">
                                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                                  <div
                                    className={`h-full rounded-full ${
                                      result.eligibleForCall ? "bg-emerald-500" : "bg-rose-400"
                                    }`}
                                    style={{
                                      width: `${Math.max(
                                        0,
                                        Math.min(100, result.chancePercentage || 0),
                                      )}%`,
                                    }}
                                  />
                                </div>
                              </div>
                              <p
                                className={`mt-1.5 text-[11px] font-semibold ${
                                  result.eligibleForCall
                                    ? "text-emerald-700"
                                    : "text-rose-600"
                                }`}
                              >
                                {result.eligibleForCall
                                  ? "Meets call criteria"
                                  : result.clearedSectionals
                                    ? "Below call cutoff"
                                    : "Sectional cutoffs not met"}
                              </p>
                            </td>
                            <td className="px-5 py-4">
                              <GdpiNeeded result={result} />
                              <p className="mt-1.5 text-[10px] text-slate-400">
                                Pre-CS {formatNumber(result.calculatedCsScore, 2)} / target{" "}
                                {formatNumber(result.targetCsCutoff, 2)}
                              </p>
                            </td>
                            <td className="px-5 py-4">
                              <DifficultyBadge
                                tier={result.difficultyTier}
                                status={result.gdpiStatus}
                                percentage={result.requiredGdPiPercentage}
                              />
                              <p className="mt-1.5 max-w-36 text-[11px] leading-4 text-slate-500">
                                {result.unreachable ? "Out of reach" : result.gdpiStatus}
                              </p>
                            </td>
                            <td className="px-5 py-4">
                              <p className="font-semibold text-slate-800">
                                {(() => {
                                  const ratio = roiRatioForInstitute(
                                    result.institute,
                                  );
                                  return ratio === null
                                    ? "N/A"
                                    : `${formatNumber(ratio, 2)}×`;
                                })()}
                              </p>
                            </td>
                          </>
                        )}
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-800">
                            {formatCurrency(result.institute.fees)}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-800">
                            {formatLpa(latestAvgStipend(result.institute))}
                          </p>
                          <p className="mt-0.5 text-[10px] text-slate-400">
Latest average stipend
                          </p>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-[11px] leading-5 text-slate-500">
                {isTarget ? (
                  <>
                    This works backwards from each college&apos;s call cutoff using your
                    profile details. It assumes similar performance across all sections —
                    minimum sectional and academic requirements still apply separately.
                    Open the full college list for each target breakdown.
                  </>
                ) : (
                  <>
                    Only colleges where you have a realistic chance of a call are shown.
                    Ranking: college tier 60%, GD/PI score needed 20%, return on
                    investment 20%. These are estimates based on the latest available
                    cutoffs — not an admission guarantee. Average placement uses the most
                    recent average stipend on record.
                  </>
                )}
              </div>
            </Card>
          )}

          {!loading &&
            (showResults || whatIf.dirty) &&
            liveResults.length > 0 && (
              <div className="mt-4 flex justify-center">
                <Link href="/college-prediction" className="group btn-primary">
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
          <Link href="/college-prediction" className="btn-secondary flex-1">
            Check all colleges
          </Link>
        </div>
      </div>
    </main>
  );
}

