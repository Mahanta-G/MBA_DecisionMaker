import { StatusPill } from "@/components/ui";
import { formatNumber, toFiniteNumber } from "@/utils/format";

const FLAG_TONES = {
  "Very Easy": "emerald",
  Easy: "emerald",
  Moderate: "amber",
  Hard: "orange",
  "Stretch/High target": "rose",
  Impossible: "rose",
};

export function TargetFlagPill({ flag, className = "" }) {
  if (!flag) return null;
  return (
    <StatusPill tone={FLAG_TONES[flag] ?? "slate"} className={className}>
      {flag}
    </StatusPill>
  );
}

export default function TargetCatCell({ prediction, showNote = false }) {
  const percentile = toFiniteNumber(prediction?.targetPercentile);
  const scaledScore = toFiniteNumber(prediction?.targetScaledScore);
  const expectedPercentile = toFiniteNumber(
    prediction?.targetPercentileEquivalent,
  );

  if (percentile === null && scaledScore === null) {
    return <span className="text-slate-400">N/A</span>;
  }

  return (
    <div>
      {percentile !== null && (
        <p className="font-black text-slate-900">
          {formatNumber(percentile, 2)}{" "}
          <span className="text-[11px] font-bold text-slate-500">percentile</span>
        </p>
      )}
      {scaledScore !== null && (
        <p className="font-black text-slate-900">
          {formatNumber(scaledScore, 1)}{" "}
          <span className="text-[11px] font-bold text-slate-500">
            raw cat score
          </span>
        </p>
      )}
      {scaledScore !== null && expectedPercentile !== null && (
        <p className="mt-0.5 text-[10px] font-semibold text-slate-500">
          ≈ {formatNumber(expectedPercentile, 1)} percentile expected
        </p>
      )}
      <TargetFlagPill flag={prediction?.targetFlag} className="mt-1.5" />
      {showNote && prediction?.targetNote && (
        <p className="mt-1.5 max-w-56 text-[10px] leading-4 text-slate-500">
          {prediction.targetNote}
        </p>
      )}
    </div>
  );
}
