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
        <span className="field-label">Prediction mode</span>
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
            ? "CAT scores are not required. We will solve for the percentile or raw CAT score each institute needs from your academics, work experience, category, and diversity profile."
            : "Enter the CAT percentile and/or scaled marks you have already scored. We will evaluate your call chances and the GD/PI score needed to convert."}
        </p>
      )}
    </div>
  );
}
