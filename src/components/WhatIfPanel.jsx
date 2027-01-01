"use client";

import { useRef, useState } from "react";
import { StatusPill } from "@/components/ui";
import { ChevronDownIcon, SlidersIcon } from "@/components/icons";
import WhatIfGuideDialog from "@/components/WhatIfGuideDialog";
import { formatNumber, toFiniteNumber } from "@/utils/format";

const FLAG_FIELDS = [
  ["has_masters", "Master's degree"],
  ["is_ini", "Studied at an Institute of National Importance"],
  ["has_diversity_leadership", "Leadership experience"],
  ["has_prof_qualification", "Professional qualification (CA, CS, CFA, etc.)"],
  ["is_non_engg", "Non-engineering background"],
];

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function RangeControl({
  label,
  value,
  display,
  min,
  max,
  step = 1,
  hint,
  onChange,
}) {
  return (
    <label className="block rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-3">
      <span className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-bold text-slate-700">{label}</span>
        <span className="rounded-md bg-white px-2 py-1 text-[10px] font-black tabular-nums text-indigo-700 shadow-sm">
          {display}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-1.5 h-8 w-full cursor-pointer accent-indigo-600"
        aria-label={label}
      />
      {hint && <span className="mt-1 block text-[10px] leading-4 text-slate-400">{hint}</span>}
    </label>
  );
}

function FlagToggle({ label, active, onChange }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-white px-3.5 py-2.5">
      <span className="text-[11px] font-semibold leading-4 text-slate-600">{label}</span>
      <div className="flex shrink-0 rounded-lg bg-slate-100 p-0.5" role="group" aria-label={label}>
        <button
          type="button"
          aria-pressed={active}
          onClick={() => onChange(1)}
          className={`inline-flex min-h-8 min-w-11 items-center justify-center rounded-md px-3 py-1.5 text-[10px] font-bold ${
            active ? "bg-indigo-600 text-white shadow-sm" : "text-slate-500 hover:text-slate-800"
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

function percentileDisplay(value) {
  const parsed = toFiniteNumber(value);
  return parsed === null ? "Not set" : formatNumber(parsed, 1);
}

export default function WhatIfPanel({
  simulatedProfile,
  dirty,
  onChange,
  onReset,
  onApply,
  onEditDetails = null,
  className = "",
  mode = "actual",
}) {
  const [expanded, setExpanded] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const guideButtonRef = useRef(null);
  const isTarget = mode === "target";
  const catPercentile = toFiniteNumber(simulatedProfile.cat_overall);
  const overallMarks = toFiniteNumber(simulatedProfile.overall_marks);
  const workEx = toFiniteNumber(simulatedProfile.work_ex_months) ?? 0;
  const graduation = toFiniteNumber(simulatedProfile.graduation_percentage);
  const workExCurve =
    workEx < 12 || workEx > 36
      ? 0
      : workEx < 15
        ? 25
        : workEx < 18
          ? 50
          : workEx < 21
            ? 75
            : workEx <= 24
              ? 100
              : Math.max(0, ((36 - workEx) / 12) * 100);

  const updateOverallMarks = (rawValue) => {
    const value = clamp(rawValue, 0, 204);
    const varc = toFiniteNumber(simulatedProfile.varc_marks) ?? 0;
    const dilr = toFiniteNumber(simulatedProfile.dilr_marks) ?? 0;
    const qa = toFiniteNumber(simulatedProfile.qa_marks) ?? 0;
    const currentTotal = varc + dilr + qa;
    const ratio = currentTotal > 0 ? value / currentTotal : null;
    const round = (number) => Math.round(number * 10) / 10;
    onChange({
      overall_marks: value,
      varc_marks: round(ratio === null ? value / 3 : varc * ratio),
      dilr_marks: round(ratio === null ? value / 3 : dilr * ratio),
      qa_marks: round(ratio === null ? value / 3 : qa * ratio),
    });
  };

  return (
    <section
      className={`rounded-2xl border border-indigo-200/80 bg-white shadow-[0_12px_30px_-24px_rgba(12, 107, 99,0.55)] ${className}`}
    >
      <div className="flex items-start justify-between gap-3 px-5 py-4">
        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          aria-expanded={expanded}
          aria-controls="what-if-panel"
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-indigo-100 bg-indigo-50 text-[color:var(--ring)]">
            <SlidersIcon className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-black tracking-[-0.02em] text-slate-950">
              {isTarget
                ? "What if I change my profile?"
                : "What if I score differently?"}
            </span>
            <span className="mt-0.5 block text-[11px] leading-5 text-slate-500">
              {isTarget
                ? "Move the sliders to see how your target CAT score changes. Nothing is saved until you apply it."
                : "Move the sliders to see how your call chances and the GD/PI score you need change. Nothing is saved until you apply it."}
            </span>
          </span>
          <span className="hidden shrink-0 sm:inline-flex">
            <StatusPill tone={dirty ? "amber" : "slate"}>
              {dirty ? "Previewing changes" : "Your saved details"}
            </StatusPill>
          </span>
          <span
            aria-hidden="true"
            className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 transition duration-200 ${
              expanded ? "rotate-180" : ""
            }`}
          >
            <ChevronDownIcon className="h-3.5 w-3.5" />
          </span>
        </button>
        <button
          ref={guideButtonRef}
          type="button"
          onClick={() => setGuideOpen(true)}
          aria-label="How to use the what-if simulator"
          title="How to use the what-if simulator"
          aria-haspopup="dialog"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-indigo-200 bg-white text-base font-black text-indigo-700 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50"
        >
          ?
        </button>
      </div>

      {expanded && (
      <div id="what-if-panel" className="reveal-up border-t border-slate-100 px-5 pb-5 pt-4">
        <div className={`grid gap-5 ${isTarget ? "" : "xl:grid-cols-3"}`}>
          {!isTarget && (
            <>
          <section>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-[color:var(--ring)]">
                CAT percentiles
              </h3>
              <span className="text-[10px] font-semibold text-slate-400">Out of 100</span>
            </div>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
              <RangeControl
                label="Overall percentile"
                value={catPercentile ?? 50}
                display={percentileDisplay(catPercentile)}
                min={0}
                max={100}
                step={0.1}
                onChange={(value) => onChange({ cat_overall: value })}
              />
              {[
                ["varc_percentile", "VARC percentile"],
                ["dilr_percentile", "DILR percentile"],
                ["qa_percentile", "QA percentile"],
              ].map(([field, label]) => {
                const value = toFiniteNumber(simulatedProfile[field]);
                return (
                  <RangeControl
                    key={field}
                    label={label}
                    value={value ?? 50}
                    display={percentileDisplay(value)}
                    min={0}
                    max={100}
                    step={0.1}
                    onChange={(next) => onChange({ [field]: next })}
                  />
                );
              })}
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-[color:var(--ring)]">
                CAT marks
              </h3>
              <span className="text-[10px] font-semibold text-slate-400">Out of 204</span>
            </div>
            <div className="mt-2.5">
              <RangeControl
                label="Overall marks"
                value={overallMarks ?? 0}
                display={overallMarks === null ? "Not set" : formatNumber(overallMarks, 1)}
                min={0}
                max={204}
                step={1}
                hint="Changing your overall marks adjusts the section marks in proportion."
                onChange={updateOverallMarks}
              />
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {[
                ["varc_marks", "VARC"],
                ["dilr_marks", "DILR"],
                ["qa_marks", "QA"],
              ].map(([field, label]) => (
                <div key={field} className="rounded-lg border border-slate-100 bg-white px-2 py-1.5">
                  <p className="text-[8px] font-bold uppercase tracking-wider text-slate-400">
                    {label}
                  </p>
                  <p className="text-[10px] font-bold text-slate-700">
                    {formatNumber(simulatedProfile[field], 1)}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-3">
              <RangeControl
                label="Work experience"
                value={clamp(workEx, 0, 48)}
                display={`${formatNumber(workEx, 0)} mo`}
                min={0}
                max={48}
                step={1}
                hint={`Work experience score: ${formatNumber(workExCurve, 0)} out of 100. Many colleges give the most points around 21–24 months, then reduce the score after 36 months.`}
                onChange={(value) => onChange({ work_ex_months: value })}
              />
            </div>
          </section>
            </>
          )}

          <section className={isTarget ? "xl:col-span-3" : ""}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-[color:var(--ring)]">
                Marks &amp; other details
              </h3>
              <span className="text-[10px] font-semibold text-slate-400">Yes / No toggles</span>
            </div>
            <div className={`mt-2.5 grid gap-2 ${isTarget ? "sm:grid-cols-3" : ""}`}>
              {isTarget && (
                <RangeControl
                  label="Class 10 percentage"
                  value={toFiniteNumber(simulatedProfile.class_10_percentage) ?? 0}
                  display={percentileDisplay(
                    toFiniteNumber(simulatedProfile.class_10_percentage),
                  )}
                  min={0}
                  max={100}
                  step={0.1}
                  onChange={(value) => onChange({ class_10_percentage: value })}
                />
              )}
              {isTarget && (
                <RangeControl
                  label="Class 12 percentage"
                  value={toFiniteNumber(simulatedProfile.class_12_percentage) ?? 0}
                  display={percentileDisplay(
                    toFiniteNumber(simulatedProfile.class_12_percentage),
                  )}
                  min={0}
                  max={100}
                  step={0.1}
                  onChange={(value) => onChange({ class_12_percentage: value })}
                />
              )}
              <RangeControl
                label="Graduation percentage"
                value={graduation ?? 0}
                display={graduation === null ? "Not set" : formatNumber(graduation, 1)}
                min={0}
                max={100}
                step={0.1}
                onChange={(value) => onChange({ graduation_percentage: value })}
              />
            </div>
            {isTarget && (
              <div className="mt-3">
                <RangeControl
                  label="Work experience"
                  value={clamp(workEx, 0, 48)}
                  display={`${formatNumber(workEx, 0)} mo`}
                  min={0}
                  max={48}
                  step={1}
                  hint={`Work experience score: ${formatNumber(workExCurve, 0)} out of 100. Many colleges give the most points around 21–24 months, then reduce the score after 36 months.`}
                  onChange={(value) => onChange({ work_ex_months: value })}
                />
              </div>
            )}
            <div
              className={`mt-2 space-y-1.5 ${
                isTarget ? "sm:grid sm:grid-cols-2 sm:gap-2 sm:space-y-0" : ""
              }`}
            >
              {FLAG_FIELDS.map(([field, label]) => (
                <FlagToggle
                  key={field}
                  label={label}
                  active={toFiniteNumber(simulatedProfile[field]) === 1}
                  onChange={(value) => onChange({ [field]: value })}
                />
              ))}
            </div>
          </section>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onReset}
            disabled={!dirty}
            className="btn-secondary"
          >
            Reset changes
          </button>
          {onApply && (
            <button
              type="button"
              onClick={onApply}
              disabled={!dirty}
              className="btn-primary"
            >
              Save these changes to my profile
            </button>
          )}
          {onEditDetails && (
            <button
              type="button"
              onClick={onEditDetails}
              className="btn-secondary"
            >
              Update my details
            </button>
          )}
          <p className="text-[10px] leading-4 text-slate-400">
            These sliders only show a preview. Nothing is saved until you apply the
            changes or update the main form.
          </p>
        </div>
      </div>
      )}
      <WhatIfGuideDialog
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        returnFocusRef={guideButtonRef}
      />
    </section>
  );
}

