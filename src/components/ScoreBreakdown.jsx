import {
  DifficultyBadge,
  ProgressBar,
  StatusPill,
} from "@/components/ui";
import WaitlistInsight from "@/components/WaitlistInsight";
import {
  formatNumber,
  formatPercent,
  piCallLabel,
  piCallScore,
  toFiniteNumber,
} from "@/utils/format";

function BreakdownList({ title, subtitle, items, totalWeight, accent = "indigo" }) {
  const normalized = totalWeight > 100;
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
            {title}
          </h4>
          {subtitle && <p className="mt-1 text-xs text-slate-400">{subtitle}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusPill tone={normalized ? "amber" : "slate"}>
            Weight {formatNumber(totalWeight, 2)}%
          </StatusPill>
          {normalized && <StatusPill tone="amber">Normalized (&gt;100%)</StatusPill>}
        </div>
      </div>
      <div className="space-y-3">
        {items.length === 0 && (
          <p className="rounded-lg border border-dashed border-slate-200 px-3 py-4 text-xs text-slate-500">
            No component weightage available for this stage.
          </p>
        )}
        {items.map((item) => {
          const awaitingGdpi = item.key === "gdpi" && item.value === 0;
          const isDiversity = item.isDiversity === true;
          const diversityEmpty = isDiversity && item.value === 0;
          const progressValue = isDiversity
            ? item.weight > 0
              ? Math.min(100, (item.value / item.weight) * 100)
              : item.value > 0
                ? 100
                : 0
            : item.value;

          return (
            <div
              key={item.key}
              className={`rounded-xl border p-3 ${
                isDiversity && !diversityEmpty
                  ? "border-emerald-200 bg-emerald-50/50"
                  : "border-slate-100 bg-slate-50/60"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-bold text-slate-700">
                  {item.label}{" "}
                  {isDiversity && (
                    <span className="ml-1.5 text-[10px] font-semibold text-slate-400">
                      {diversityEmpty ? "no matching bonus" : "bonus points"}
                    </span>
                  )}
                </p>
                <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-500">
                  <span>{formatNumber(item.weight, 2)} wt</span>
                  <span className="text-slate-300">·</span>
                  <span>
                    {isDiversity
                      ? `${formatNumber(item.value, 2)} pts`
                      : awaitingGdpi
                        ? "To be earned"
                        : `${formatNumber(item.value, 1)}/100`}
                  </span>
                </div>
              </div>
              <ProgressBar
                value={progressValue}
                tone={isDiversity ? "emerald" : awaitingGdpi ? "slate" : accent}
                size="sm"
                className="mt-2"
              />
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-400">
                <span>
                  {isDiversity
                    ? diversityEmpty
                      ? "Diversity contribution 0.00 pts"
                      : `Raw bonus ${formatNumber(item.rawContribution, 2)} pts`
                    : awaitingGdpi
                      ? "Maximum GD/PI contribution"
                      : `Sub-score ${formatNumber(item.value, 1)}/100`}
                </span>
                <span>
                  {isDiversity
                    ? `Contribution ${formatNumber(item.contribution, 2)} pts`
                    : awaitingGdpi
                      ? `${formatNumber(item.maxContribution, 2)} pts max`
                      : normalized
                        ? `Raw ${formatNumber(item.rawContribution, 2)} pts → Applied ${formatNumber(item.contribution, 2)} pts`
                        : `Contribution ${formatNumber(item.contribution, 2)} pts`}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function ScoreBreakdown({ result }) {
  if (!result) return null;

  const piItems = Array.isArray(result.piBreakdown) ? result.piBreakdown : [];
  const csItems = Array.isArray(result.csBreakdown) ? result.csBreakdown : [];
  const piTotal = result.weightNormalization?.pi?.totalWeight ?? 0;
  const csTotal = result.weightNormalization?.cs?.totalWeight ?? 0;
  const piDiversityRow = piItems.find((item) => item.isDiversity);
  const csDiversityRow = csItems.find((item) => item.isDiversity);
  const postPi = result.postPi ?? {};
  const targetFinalScore = toFiniteNumber(postPi.targetFinalCompositeScore);
  const preGdpiScore = toFiniteNumber(postPi.preGdpiCompositeScore);
  const preGdpiGap =
    targetFinalScore !== null && preGdpiScore !== null
      ? targetFinalScore - preGdpiScore
      : null;

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
            {piCallLabel(result)}
          </p>
          <p className="mt-1 text-lg font-black text-slate-900">
            {formatNumber(piCallScore(result), 2)}
          </p>
          <p className="text-[11px] text-slate-500">
            Cutoff {formatNumber(result.targetPiCutoff, 2)}
          </p>
          <p className="text-[10px] text-slate-400">
            {result.piCutoffYear ? `Latest ${result.piCutoffYear}` : "Latest available"}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
            Pre-GD/PI CS
          </p>
          <p className="mt-1 text-lg font-black text-slate-900">
            {formatNumber(result.calculatedCsScore, 2)}
          </p>
          <p className="text-[11px] text-slate-500">
            Target {formatNumber(result.targetCsCutoff, 2)}
          </p>
          <p className="text-[10px] text-slate-400">
            {result.csCutoffYear ? `Latest ${result.csCutoffYear}` : "Latest available"}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
            GD/PI needed
          </p>
          <p className="mt-1 text-lg font-black text-slate-900">
            {result.requiredGdPiPercentage === null
              ? "N/A"
              : formatPercent(result.requiredGdPiPercentage, 1)}
          </p>
          <p className="text-[11px] text-slate-500">{result.gdpiStatus || "Unavailable"}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
            Difficulty
          </p>
          <div className="mt-2">
            <DifficultyBadge
              tier={result.difficultyTier}
              status={result.gdpiStatus}
              percentage={result.requiredGdPiPercentage}
            />
          </div>
          {result.unreachable && (
            <p className="mt-1 text-[10px] font-semibold text-rose-600">Unreachable</p>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">
              Post-PI composite conversion
            </p>
            <h4 className="mt-1 text-sm font-bold text-slate-900">
              What it takes to convert
            </h4>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <StatusPill tone="indigo">
              PI CAT: {result.piCatOption === "percentile" ? "Percentile" : "Scaled marks"}
            </StatusPill>
            <StatusPill tone="emerald">
              CS CAT: {result.csCatOption === "percentile" ? "Percentile" : "Scaled marks"}
            </StatusPill>
          </div>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
            <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
              Target final composite
            </p>
            <p className="mt-0.5 text-xs font-bold text-slate-800">
              {formatNumber(postPi.targetFinalCompositeScore, 2)}
            </p>
            <p className="text-[10px] text-slate-400">
              {postPi.targetYear ? `Latest ${postPi.targetYear}` : "Latest available"}
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
            <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
              Pre-GD/PI CS contribution
            </p>
            <p className="mt-0.5 text-xs font-bold text-slate-800">
              {formatNumber(postPi.preGdpiCompositeScore, 2)}
            </p>
            <p className="text-[10px] text-slate-400">
              Cutoff gap {formatNumber(preGdpiGap, 2)}
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
            <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
              Post-PI / GD-PI needed
            </p>
            <p className="mt-0.5 text-xs font-bold text-slate-800">
              {postPi.requiredGdPiPercentage === null
                ? "N/A"
                : formatPercent(postPi.requiredGdPiPercentage, 1)}
            </p>
            <p className="text-[10px] text-slate-400">
              {formatNumber(postPi.requiredGdPiPoints, 2)} composite pts ·{" "}
              {formatNumber(postPi.maxGdpiContribution, 2)} max
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
            <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
              Best case at 100% GD/PI
            </p>
            <p className="mt-0.5 text-xs font-bold text-slate-800">
              {formatNumber(postPi.bestCaseCompositeScore, 2)}
            </p>
            <p className="text-[10px] text-slate-400">
              {postPi.bestCaseGap === null
                ? "N/A"
                : postPi.bestCaseGap > 0
                  ? `${formatNumber(postPi.bestCaseGap, 2)} pts short`
                  : `${formatNumber(Math.abs(postPi.bestCaseGap), 2)} pts above`}
            </p>
          </div>
        </div>
        <WaitlistInsight waitlist={result.waitlist} className="mt-3" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <BreakdownList
          title="Pre-PI weighted components"
          subtitle="CAT source follows the institute's cat_option_pi setting."
          items={piItems}
          totalWeight={piTotal}
          accent="indigo"
        />
        <BreakdownList
          title="Final composite components"
          subtitle="CAT source follows the institute's cat_option_final setting; GD/PI weight is reserved."
          items={csItems}
          totalWeight={csTotal}
          accent="emerald"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <StatusPill tone="indigo">
          PI diversity {formatNumber(piDiversityRow?.contribution ?? 0, 2)} pts
        </StatusPill>
        <StatusPill tone="emerald">
          CS diversity {formatNumber(csDiversityRow?.contribution ?? 0, 2)} pts
        </StatusPill>
        {piTotal > 100 && (
          <StatusPill tone="amber">
            PI normalized: {formatNumber(piTotal, 2)}% → 100%
          </StatusPill>
        )}
        {piTotal > 0 && piTotal <= 100 && (
          <StatusPill tone="slate">
            PI weight pool {formatNumber(piTotal, 2)}% · no scaling
          </StatusPill>
        )}
        {csTotal > 100 && (
          <StatusPill tone="amber">
            CS normalized: {formatNumber(csTotal, 2)}% → 100%
          </StatusPill>
        )}
        {csTotal > 0 && csTotal <= 100 && (
          <StatusPill tone="slate">
            CS weight pool {formatNumber(csTotal, 2)}% · no scaling
          </StatusPill>
        )}
      </div>

      {result.unmetReasons?.length > 0 && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-rose-700">
            Eligibility notes
          </p>
          <ul className="mt-2 space-y-1 text-xs leading-5 text-rose-700">
            {result.unmetReasons.map((reason) => (
              <li key={reason}>• {reason}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
