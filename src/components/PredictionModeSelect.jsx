"use client";

import { PREDICTION_MODES } from "@/hooks/usePredictionMode";

/**
 * Shared mode selector for the landing predictor and the prediction explorer.
 * "actual" evaluates an existing CAT score; "target" solves for the CAT score
 * an aspirant still needs.
 */
export default function PredictionModeSelect({
  value,
  onChange,
  className = "",
  compact = false,
}) {
  const isTarget = value === "target";
  return (
    <div className={className}>
      <label className="block">
        <span className="field-label">What would you like to check?</span>
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="field mt-1.5"
        >
          {PREDICTION_MODES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      {!compact && (
        <p className="mt-2 text-[11px] leading-5 text-slate-500">
          {isTarget
            ? "You don't need a CAT score for this. Tell us about your marks, work experience, category, and other details, and we'll estimate the CAT score each college would need from you."
            : "Enter the CAT percentile or marks you already have. We'll estimate your chance of a call and the GD/PI score that may be needed next."}
        </p>
      )}
    </div>
  );
}
