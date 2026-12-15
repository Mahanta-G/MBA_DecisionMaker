"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  hasProfileData,
  useStudentProfile,
  writeGuestProfile,
} from "@/hooks/useStudentProfile";
import { useInstituteData } from "@/hooks/useInstituteData";
import { usePredictionMode } from "@/hooks/usePredictionMode";
import { useWhatIfProfile } from "@/hooks/useWhatIfProfile";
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
import SortableHeader from "@/components/SortableHeader";
import PredictionModeSelect from "@/components/PredictionModeSelect";
import TargetCatCell from "@/components/TargetCatCell";
import TargetSectionalsCell from "@/components/TargetSectionalsCell";
import {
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
          className={`rounded-md px-2.5 py-1 text-[10px] font-bold ${
            active ? "bg-slate-900 text-white shadow-sm" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Yes
        </button>
        <button
          type="button"
          aria-pressed={!active}
          onClick={() => onChange(0)}
          className={`rounded-md px-2.5 py-1 text-[10px] font-bold ${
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
  const { profile, setProfile, profileError } = useStudentProfile();
  const { data, loading, error } = useInstituteData();
  const { mode, setMode } = usePredictionMode();
  const isTarget = mode === "target";
  const [showResults, setShowResults] = useState(false);
  const [validation, setValidation] = useState("");
  const [sortConfig, setSortConfig] = useState<{
    key: string;
    direction: "asc" | "desc";
  } | null>(null);
  const whatIf = useWhatIfProfile(profile);
  const activeProfile = whatIf.dirty ? whatIf.simulatedProfile : profile;
  const liveResults = useMemo(() => {
    const ranked = rankInstitutesForStudent(activeProfile, data, { mode });
    const ordered =
      mode === "target"
        ? ranked
        : sortPredictionsByColumn(ranked, "roiChance", "desc");
    return ordered.slice(0, 10) as InstitutePrediction[];
  }, [activeProfile, data, mode]);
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
    const savedProfile = writeGuestProfile(profile);
    whatIf.reset();
    setProfile(savedProfile);
    setShowResults(true);
  };

  const applySimulation = () => {
    setProfile(whatIf.simulatedProfile);
    whatIf.reset();
    setShowResults(true);
  };

  return (
    <main className="min-h-[calc(100vh-4rem)] pb-28">
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white">
        <div className="hero-grid pointer-events-none absolute inset-0" />
        <div className="relative mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1.35fr_.65fr] lg:items-center lg:px-8 lg:py-16">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,0.12)]" />
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-indigo-600">
                MBA admission intelligence
              </p>
            </div>
            <h1 className="mt-4 max-w-3xl text-4xl font-black leading-[0.98] tracking-[-0.055em] text-slate-950 sm:text-5xl lg:text-6xl">
              Know where you stand.
              <span className="block bg-gradient-to-r from-indigo-600 via-sky-600 to-emerald-600 bg-clip-text text-transparent">
                Decide where to go.
              </span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600">
              Know where you stand with an existing CAT score — or find the CAT score you
              need to get there. Compare your top outcomes, the GD/PI performance you need,
              and the target percentile for future calls.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <StatusPill tone="indigo">37 B-schools</StatusPill>
              <StatusPill tone="emerald">2022–2025 placement data</StatusPill>
              <StatusPill tone="amber">5-tier GD/PI difficulty</StatusPill>
              <StatusPill>2023–2025 cutoffs</StatusPill>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-[0_24px_60px_-38px_rgba(15,23,42,0.45)] backdrop-blur">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
              How the model reads you
            </p>
            <ol className="mt-4 space-y-4">
              {[
                ["01", "Eligibility", "Sectional and academic cutoffs are checked first."],
                ["02", "PI call", "CAT percentile or scaled marks are evaluated on the institute scale."],
                [
                  "03",
                  "Composite",
                  "Academics, work-ex, diversity, and raw weights scaled only above 100%.",
                ],
                ["04", "GD/PI gap", "We solve for the performance needed to clear the final cutoff."],
              ].map(([number, title, copy]) => (
                <li key={number} className="flex gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-900 text-[10px] font-black text-white">
                    {number}
                  </span>
                  <div>
                    <p className="text-xs font-bold text-slate-900">{title}</p>
                    <p className="mt-0.5 text-[11px] leading-5 text-slate-500">{copy}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[420px_minmax(0,1fr)] lg:px-8">
        <aside className="lg:sticky lg:top-24 lg:h-fit">
          <Card className="overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">
                    Profile input
                  </p>
                  <h2 className="mt-1 text-xl font-black tracking-[-0.025em] text-slate-950">
                    Build your candidate signal
                  </h2>
                  <p className="mt-1.5 text-xs leading-5 text-slate-500">
                    Saved instantly on this device, then synced to your account when you sign in.
                  </p>
                </div>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-indigo-100 bg-indigo-50 text-xs font-black text-indigo-600">
                  01
                </span>
              </div>
            </div>

            <div className="space-y-6 px-5 py-5 sm:px-6">
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3">
                <PredictionModeSelect value={mode} onChange={changeMode} />
              </div>
              <section>
                <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                  Exam & background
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
                        For percentile calls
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
                        CAT raw marks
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
                      Used by institutes with composite call cutoffs. Sectional marks matter
                      when an institute weights VARC, DILR, and QA separately.
                    </p>
                  </section>
                </>
              )}

              <section>
                <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                  Academics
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
                  Work-ex points step up at 12, 15, 18, and 21 months, peak at 24, then
                  taper to 36.
                </p>
              </section>

              <section>
                <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                  Diversity flags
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
              </section>

              {!isTarget && validation && (
                <InlineAlert tone="warning">{validation}</InlineAlert>
              )}
              {isTarget && !hasTargetProfileSignals && (
                <InlineAlert tone="info" title="Profile details improve the target">
                  Add 10th, 12th, graduation, work experience, or diversity details above.
                  Target mode can run without a CAT score, but these profile points make the
                  calculated target more precise.
                </InlineAlert>
              )}
              {isTarget && validation && (
                <InlineAlert tone="warning">{validation}</InlineAlert>
              )}
              {profileError && (
                <InlineAlert tone="warning" title="Profile sync issue">
                  {profileError}
                </InlineAlert>
              )}

              <button
                type="button"
                onClick={getTopColleges}
                disabled={loading}
                className="btn-primary w-full py-3.5 text-sm"
              >
                {isTarget ? "Calculate my target scores" : "Get my top 10 colleges"}
                <span aria-hidden="true">→</span>
              </button>
              <p className="-mt-2 text-center text-[10px] leading-4 text-slate-400">
                Decision support only. Cutoffs and weights can change year to year.
              </p>
            </div>
          </Card>
        </aside>

        <section id="top-colleges" className="scroll-mt-24">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3 px-1">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-600">
                {isTarget ? "Target score ranking" : "Live ranking"}
              </p>
              <h2 className="mt-1 text-2xl font-black tracking-[-0.03em] text-slate-950">
                {isTarget ? "Top 10 target institutes" : "Top 10 possible colleges"}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {isTarget
                  ? "Ranked by target difficulty first. Use the column headers to sort by target score, cutoff, fees, or placement; open the prediction explorer for the full list and sectional minimums."
                  : "Ranked by a combined ROI and call-chance score. Use the column headers to re-sort by fees, placement, or any other visible metric."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {whatIf.dirty && <StatusPill tone="amber">Simulation active</StatusPill>}
              {(showResults || whatIf.dirty) && (
                <StatusPill tone="emerald">
                  {displayedResults.length} of {liveResults.length} matches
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
            <InlineAlert tone="error" title="B-school data unavailable" className="mb-4">
              {error}
            </InlineAlert>
          )}

          {loading ? (
            <SkeletonTable rows={6} columns={6} />
          ) : !showResults && !whatIf.dirty ? (
            <EmptyState
              icon="⌁"
              title={isTarget ? "Your target scores are ready to calculate" : "Your ranking is ready to launch"}
              description={
                isTarget
                  ? "Complete your academic, work experience, and diversity profile on the left. We will solve for the CAT percentile or raw CAT score each institute needs for a call."
                  : "Complete your CAT profile on the left, then run the model to reveal your strongest B-school matches and the GD/PI score each one needs."
              }
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  {isTarget ? (
                    <>
                      <StatusPill tone="indigo">Profile-first target</StatusPill>
                      <StatusPill tone="emerald">Percentile or raw CAT score</StatusPill>
                      <StatusPill tone="amber">Sectional minimums</StatusPill>
                    </>
                  ) : (
                    <>
                      <StatusPill tone="indigo">Sectional eligibility</StatusPill>
                      <StatusPill tone="emerald">Composite score</StatusPill>
                      <StatusPill tone="amber">GD/PI difficulty</StatusPill>
                    </>
                  )}
                </div>
              }
            />
          ) : liveResults.length === 0 ? (
            <EmptyState
              icon="∅"
              title="No institutes available to rank"
              description="The institute dataset could not be loaded. Check the Supabase connection and try again."
            />
          ) : (
            <Card className="overflow-hidden">
              <div className="max-h-[75vh] overflow-auto thin-scrollbar">
                <table className="w-full min-w-[1180px] text-left text-sm">
                  <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50/95 text-[10px] uppercase tracking-[0.12em] text-slate-500 backdrop-blur">
                    <tr>
                      <SortableHeader
                        label="Rank & institute"
                        sortKey="institute"
                        sortConfig={sortConfig}
                        onSort={handleSort}
                        className="px-5 py-3.5"
                      />
                      {isTarget ? (
                        <>
                          <SortableHeader
                            label="Target CAT"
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
                            label="Sectional minimums"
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
                            label="Chance / eligibility"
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
                            label="ROI"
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
                                className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 hover:text-indigo-900"
                              >
                                Expand Analytics
                                <span aria-hidden="true">↗</span>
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
                                  ? "Eligible for call"
                                  : result.clearedSectionals
                                    ? "Below call cutoff"
                                    : "Sectional cutoffs unmet"}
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
                                {result.unreachable ? "Unreachable" : result.gdpiStatus}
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
                            Latest available avg stipend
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
                    Target mode solves backward from each institute&apos;s Pre-PI call
                    cutoff using your non-CAT profile points. Targets use the latest or
                    YoY-projected cutoff and assume even sectional performance; sectional
                    and academic minimums still apply separately. Open the prediction
                    explorer for the full list and detailed target breakdown.
                  </>
                ) : (
                  <>
                    Chance is a model estimate based on the latest available call cutoff, not
                    an admission guarantee. Avg placement uses the most recent non-null
                    average stipend from 2025 back to 2022.
                  </>
                )}
              </div>
            </Card>
          )}
        </section>
      </div>

      <div className="mx-auto max-w-7xl px-4 pb-6 sm:px-6 lg:px-8">
        <Card className="donation-note-card flex flex-col gap-4 border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-emerald-50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="max-w-3xl">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">
              Note from the project
            </p>
            <h2 className="mt-1 text-lg font-black tracking-[-0.02em] text-slate-950">
              This predictor stays free because aspirants keep it honest.
            </h2>
            <p className="mt-2 text-xs leading-6 text-slate-600 sm:text-sm">
              The model, cutoff archive, and community corrections live in public. If
              this helped your shortlist, read the story behind the project or support
              the donation section on the About page.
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

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl gap-3 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 lg:px-8">
          <Link href="/home" className="btn-secondary flex-1">
            Home dashboard
          </Link>
          <Link href="/login" className="btn-primary flex-1">
            Login / sign up
          </Link>
        </div>
      </div>
    </main>
  );
}

