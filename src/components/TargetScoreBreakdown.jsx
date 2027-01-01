import {
  Metric,
  ProgressBar,
  StatusPill,
} from "@/components/ui";
import { TargetFlagPill } from "@/components/TargetCatCell";
import CutoffTrendChart from "@/components/CutoffTrendChart";
import MethodologyNotice from "@/components/MethodologyNotice";
import { formatNumber, toFiniteNumber } from "@/utils/format";

function formatCutoffType(type) {
  if (type === "percentile") return "Percentile cutoff";
  if (type === "composite") return "Final score cutoff";
  return "Cutoff";
}

function sectionalValue(value, suffix = "") {
  const parsed = toFiniteNumber(value);
  return parsed === null ? "N/A" : `${formatNumber(parsed, 2)}${suffix}`;
}

export default function TargetScoreBreakdown({ result }) {
  const target = result?.target;
  if (!target) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-500">
        Target score details are not available for this college yet.
      </div>
    );
  }

  if (!target.available) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm leading-6 text-amber-900">
        <p className="font-bold">Target score not available</p>
        <p className="mt-1 text-xs leading-5">
          {target.reason || target.note || "This college is missing cutoff data for this category."}
        </p>
      </div>
    );
  }

  const percentile = toFiniteNumber(target.targetPercentile);
  const scaledScore = toFiniteNumber(target.targetScaledScore);
  const percentileEquivalent = toFiniteNumber(
    target.targetPercentileEquivalent ?? result?.targetPercentileEquivalent,
  );
  const cutoff = toFiniteNumber(target.cutoff);
  const rawCutoffHistory = Array.isArray(target.cutoffHistory)
    ? target.cutoffHistory
    : [];
  const validCutoffHistory = rawCutoffHistory.filter(
    (row) =>
      toFiniteNumber(row?.year) !== null &&
      toFiniteNumber(row?.value) !== null,
  );
  const cutoffYearNumber = toFiniteNumber(target.cutoffYear);
  const chartHistory =
    validCutoffHistory.length > 0
      ? validCutoffHistory.map((row) => ({
          year: row.year,
          value: row.value,
          cutoffType: row.cutoffType ?? target.cutoffType ?? null,
        }))
      : cutoffYearNumber !== null && cutoff !== null
        ? [
            {
              year: cutoffYearNumber,
              value: cutoff,
              cutoffType: target.cutoffType ?? null,
            },
          ]
        : [];
  const chartProjectedValue =
    toFiniteNumber(target.projectedCutoff) ?? cutoff;
  const profilePoints = toFiniteNumber(target.profilePoints);
  const rawComponent = toFiniteNumber(target.requiredCatComponentPercent);
  const profileShare = toFiniteNumber(target.profileShare);
  const sectional = target.sectional ?? {};
  const profileItems = Array.isArray(target.profileBreakdown)
    ? target.profileBreakdown
    : [];
  const isPercentileTarget = percentile !== null;
  const targetLabel = isPercentileTarget
    ? `${formatNumber(percentile, 2)} percentile`
    : `${formatNumber(scaledScore, 1)} raw cat score`;

  return (
    <div className="space-y-4">
      <MethodologyNotice compact variant="cutoff" />
      {result.pwdCutoffNote && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs leading-5 text-amber-900">
          {result.pwdCutoffNote}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Metric
          label="CAT score you need"
          value={targetLabel}
          hint={
            target.sectionalFloor !== null && target.sectionalFloor !== undefined
              ? `Minimum sectional percentile ${formatNumber(target.sectionalFloor, 2)}`
              : "Based on the current profile"
          }
          className="rounded-xl border border-indigo-100 bg-white p-3"
        />
        <Metric
          label="Call cutoff"
          value={formatNumber(cutoff, 2)}
          hint={`${formatCutoffType(target.cutoffType)}${
            target.cutoffYear ? ` · latest ${target.cutoffYear}` : ""
          }`}
          className="rounded-xl border border-slate-200 bg-white p-3"
        />
        <Metric
          label="Points from your profile"
          value={
            profilePoints === null
              ? "N/A"
              : `${formatNumber(profilePoints, 2)}${
                  cutoff !== null ? ` / ${formatNumber(cutoff, 2)}` : ""
                }`
          }
          hint={
            profileShare === null
              ? "Not used for a direct percentile cutoff"
              : `${formatNumber(profileShare * 100, 1)}% of the cutoff`
          }
          className="rounded-xl border border-slate-200 bg-white p-3"
        />
        <Metric
          label="CAT score needed for the call"
          value={
            rawComponent === null
              ? "N/A"
              : target.catOption === "scaled"
                ? `${formatNumber((rawComponent / 100) * 204, 1)} raw cat score`
                : `${formatNumber(rawComponent, 2)} percentile`
          }
          hint={
            target.feasible === false
              ? "Even full CAT marks leave a gap"
              : target.catOption === "scaled"
                ? "Before checking sectional minimums"
                : "Before checking sectional minimums"
          }
          className="rounded-xl border border-slate-200 bg-white p-3"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h4 className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
            Points from your profile (not CAT)
          </h4>
          {profileItems.length === 0 ? (
            <p className="mt-2 text-xs leading-5 text-slate-500">
              {target.method === "direct-percentile"
                ? "This is a direct percentile cutoff. Other profile details do not change the CAT percentile you need."
                : "This college does not give extra points for past marks, work experience, or other profile details in this step, so the CAT target comes straight from the cutoff."}
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {profileItems.map((item) => {
                const points = toFiniteNumber(item.points) ?? 0;
                const maxPoints = toFiniteNumber(item.maxPoints) ?? 0;
                const percent = maxPoints > 0 ? (points / maxPoints) * 100 : 0;
                return (
                  <div key={item.key}>
                    <div className="flex items-center justify-between gap-3 text-[11px]">
                      <span className="font-semibold text-slate-700">{item.label}</span>
                      <span className="font-bold tabular-nums text-slate-600">
                        {formatNumber(points, 2)}
                        {maxPoints > 0 ? ` / ${formatNumber(maxPoints, 2)}` : ""}
                      </span>
                    </div>
                    {maxPoints > 0 && (
                      <ProgressBar value={percent} size="sm" className="mt-1.5" />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h4 className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
            Section and academic minimums
          </h4>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[
              ["VARC", sectional.varc],
              ["DILR", sectional.dilr],
              ["QA", sectional.qa],
              ["Class 10", sectional.class10],
              ["Class 12", sectional.class12],
              ["Graduation", sectional.graduation],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-lg border border-slate-100 bg-slate-50/70 px-2 py-1.5"
              >
                <p className="text-[8px] font-bold uppercase tracking-wider text-slate-400">
                  {label}
                </p>
                <p className="mt-0.5 text-[11px] font-bold tabular-nums text-slate-700">
                  {sectionalValue(value, label.startsWith("Class") || label === "Graduation" ? "%" : "")}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[10px] leading-4 text-slate-400">
            The raw CAT score target assumes even sectional performance. Clear every
            sectional and academic minimum separately; a sectional shortfall makes the
            call ineligible regardless of the overall target.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-indigo-600">
              Target to get a PI call
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900">
              What you need for a PI call
            </p>
          </div>
          <TargetFlagPill flag={target.flag} />
        </div>
        <p className="mt-2 text-xs leading-6 text-slate-600">{target.note}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {target.cutoffMethod && target.cutoffMethod !== "N/A" && (
            <StatusPill tone={target.cutoffMethod === "Latest Cutoff" ? "slate" : "indigo"}>
              {target.cutoffMethod === "Latest Cutoff" ? "Latest cutoff" : target.cutoffMethod === "Capped YoY Increase" || target.cutoffMethod === "Capped YoY Decrease" ? "Projected from recent trend" : target.cutoffMethod === "Rebound Toward Previous Cutoff" ? "Projected with a partial rebound" : target.cutoffMethod}
              {target.cutoffYears?.length ? ` · ${target.cutoffYears.join("–")}` : ""}
            </StatusPill>
          )}
          {target.projectedYear && (
            <StatusPill tone="sky">Projected {target.projectedYear}</StatusPill>
          )}
          {target.category && <StatusPill tone="slate">{target.category}</StatusPill>}
          {target.categoryFallback && (
            <StatusPill tone="amber">Category fallback</StatusPill>
          )}
          {!target.feasible && <StatusPill tone="rose">Profile gap</StatusPill>}
        </div>
        {target.catOption === "scaled" && percentile === null && (
          <p className="mt-2 text-[10px] leading-4 text-slate-400">
            {percentileEquivalent !== null
              ? `Expected percentile equivalent: about ${formatNumber(
                  percentileEquivalent,
                  2,
                )} percentile, based on recent CAT score vs percentile trends.`
              : "A percentile equivalent is not available from the stored scaled-score cutoff data."}
          </p>
        )}
      </div>

      <CutoffTrendChart
        history={chartHistory}
        projectedValue={chartProjectedValue}
        projectedYear={target.projectedYear}
        hasProjection={Boolean(target.hasProjectedCutoff)}
        cutoffType={target.cutoffType}
        cutoffMethod={target.cutoffMethod === "Latest Cutoff" ? "Latest cutoff" : target.cutoffMethod === "Capped YoY Increase" || target.cutoffMethod === "Capped YoY Decrease" ? "Projected from recent trend" : target.cutoffMethod === "Rebound Toward Previous Cutoff" ? "Projected with a partial rebound" : target.cutoffMethod}
      />

      

      {target.missingAcademics && (
        <p className="text-[10px] leading-4 text-amber-700">
          Some of your academic details are missing. Add Class 10, Class 12, and graduation percentages on
          the calculator page to make this target more accurate.
        </p>
      )}
    </div>
  );
}

