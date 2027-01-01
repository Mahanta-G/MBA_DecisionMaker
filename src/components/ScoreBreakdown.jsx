import {
  ChanceBadge,
  DifficultyBadge,
  ProgressBar,
  StatusPill,
} from "@/components/ui";
import WaitlistInsight from "@/components/WaitlistInsight";
import CutoffTrendChart from "@/components/CutoffTrendChart";
import MethodologyNotice from "@/components/MethodologyNotice";
import {
  conversionChanceDisplay,
  formatNumber,
  formatPercent,
  currentScoreLabel,
  piCallScore,
  toFiniteNumber,
} from "@/utils/format";

const normalizeDiversityKey = (value) =>
  String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

function diversityFactorInfo(item) {
  const key = normalizeDiversityKey(item?.condition);
  const type = String(item?.type ?? "Diversity").trim();
  const labels = {
    nonmale: {
      label: "Gender diversity",
      detail: "Non-male / female candidate",
    },
    nonengg: {
      label: "Non-engineering background",
      detail: "Academic diversity",
    },
    profqualification: {
      label: "Professional qualification",
      detail: "CA, CFA, CS, ICWA or another professional certificate",
    },
    trailblazer: {
      label: "Trailblazer",
      detail: "Engineering, MBBS, Design/Architecture, or professional certificate",
    },
    diversityleadership: {
      label: "Diversity leadership",
      detail: type || "Diversity",
    },
    ini: {
      label: "Institute of National Importance",
      detail: type || "Diversity",
    },
    masters: {
      label: "Masters degree",
      detail: type || "Diversity",
    },
  };
  if (labels[key]) return labels[key];
  const condition = String(item?.condition ?? "").replace(/_/g, " ").trim();
  return {
    label: condition || type || "Diversity factor",
    detail: type || "Diversity",
  };
}

function buildDiversityItems(piDiversity, csDiversity) {
  const items = new Map();
  const add = (breakdown, field) => {
    if (!Array.isArray(breakdown)) return;
    breakdown.forEach((item) => {
      const key = `${normalizeDiversityKey(item?.type)}::${normalizeDiversityKey(
        item?.condition,
      )}`;
      const current = items.get(key) ?? {
        type: item?.type ?? "Diversity",
        condition: item?.condition ?? "",
        pi: 0,
        cs: 0,
      };
      current[field] += toFiniteNumber(item?.points) ?? 0;
      items.set(key, current);
    });
  };
  add(piDiversity?.breakdown, "pi");
  add(csDiversity?.breakdown, "cs");
  return [...items.values()].filter((item) => item.pi > 0 || item.cs > 0);
}

function conversionChanceDetail(result) {
  const display = conversionChanceDisplay(result);
  return [display.primary, display.secondary].filter(Boolean).join(". ");
}

function DiversityCard({ items, total, stage }) {
  const isCallStage = stage === "pi";
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">
            Diversity score
          </p>
          <h3 className="mt-1 text-sm font-bold text-slate-900">
            Diversity points added
          </h3>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            These factors matched your profile and add points at this stage.
          </p>
        </div>
        <StatusPill tone={isCallStage ? "indigo" : "emerald"}>
          {isCallStage ? "Before PI" : "Final score"}: +{formatNumber(total, 2)} pts
        </StatusPill>
      </div>
      {items.length === 0 ? (
        <p className="mt-3 rounded-lg border border-dashed border-slate-200 px-3 py-4 text-xs text-slate-500">
          No diversity points were added at this stage for your profile.
        </p>
      ) : (
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {items.map((item) => {
            const info = diversityFactorInfo(item);
            const points = isCallStage ? item.pi : item.cs;
            return (
              <li
                key={`${item.type}-${item.condition}`}
                className="flex items-start justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800">
                    {info.label}
                  </p>
                  <p className="mt-0.5 text-[10px] leading-4 text-slate-500">
                    {info.detail}
                  </p>
                </div>
                <StatusPill tone={isCallStage ? "indigo" : "emerald"}>
                  +{formatNumber(points, 2)} {isCallStage ? "PI" : "final"}
                </StatusPill>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function BreakdownList({ title, subtitle, items, totalWeight, accent = "indigo" }) {
  const overHundred = totalWeight > 100;
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
            {title}
          </h3>
          {subtitle && <p className="mt-1 text-xs text-slate-400">{subtitle}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusPill tone="slate">
            Weight {formatNumber(totalWeight, 2)}%
          </StatusPill>
          {overHundred && (
            <StatusPill tone="slate">Total above 100% kept as published</StatusPill>
          )}
        </div>
      </div>
      <div className="space-y-3">
        {items.length === 0 && (
          <p className="rounded-lg border border-dashed border-slate-200 px-3 py-4 text-xs text-slate-500">
            No weighting details are available for this stage.
          </p>
        )}
        {items.map((item) => {
          const awaitingGdpi = item.key === "gdpi" && item.value === 0;
          const isDiversity = item.isDiversity === true;
          const diversityEmpty = isDiversity && item.value === 0;
          const applicationRating =
            item.key === "appRating" && item.applicationRating
              ? item.applicationRating
              : null;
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
                      : applicationRating
                        ? `Raw AR ${formatNumber(
                            applicationRating.rawPoints,
                            2,
                          )} / ${formatNumber(
                            applicationRating.rawMaxPoints,
                            2,
                          )} pts`
                        : `Sub-score ${formatNumber(item.value, 1)}/100`}
                </span>
                <span>
                  {isDiversity
                    ? `Contribution ${formatNumber(item.contribution, 2)} pts`
                    : awaitingGdpi
                      ? `${formatNumber(item.maxContribution, 2)} pts max`
                      : `Contribution ${formatNumber(item.contribution, 2)} pts`}
                </span>
              </div>
              {applicationRating?.details?.length > 0 && (
                <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {applicationRating.details.map((detail) => (
                    <div
                      key={detail.key}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-2"
                    >
                      <p className="text-[9px] font-bold uppercase tracking-[0.1em] text-slate-400">
                        {detail.label}
                      </p>
                      <p className="mt-0.5 text-[11px] font-bold tabular-nums text-slate-700">
                        {formatNumber(detail.rawPoints, 1)} /{" "}
                        {formatNumber(detail.maxRawPoints, 1)} pts
                      </p>
                      {detail.key === "workEx" &&
                        detail.months !== null &&
                        detail.months !== undefined && (
                          <p className="mt-0.5 text-[9px] font-semibold text-slate-400">
                            {formatNumber(
                              detail.months,
                              Number.isInteger(Number(detail.months)) ? 0 : 1,
                            )}{" "}
                            months
                          </p>
                        )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function ScoreBreakdown({ result, activeScreen = "call" }) {
  if (!result) return null;

  const piItems = Array.isArray(result.piBreakdown) ? result.piBreakdown : [];
  const csItems = Array.isArray(result.csBreakdown) ? result.csBreakdown : [];
  const piTotal = result.weightNormalization?.pi?.totalWeight ?? 0;
  const csTotal = result.weightNormalization?.cs?.totalWeight ?? 0;
  const diversityItems = buildDiversityItems(
    result.piDiversity,
    result.csDiversity,
  );
  const piDiversityTotal = toFiniteNumber(result.piDiversity?.bonus) ?? 0;
  const csDiversityTotal = toFiniteNumber(result.csDiversity?.bonus) ?? 0;
  const piDiversityItems = diversityItems.filter((item) => item.pi > 0);
  const csDiversityItems = diversityItems.filter((item) => item.cs > 0);
  const conversionDetail = conversionChanceDetail(result);
  const postPi = result.postPi ?? {};
  const targetFinalScore = toFiniteNumber(postPi.targetFinalCompositeScore);
  const preGdpiScore = toFiniteNumber(postPi.preGdpiCompositeScore);
  const preGdpiGap =
    targetFinalScore !== null && preGdpiScore !== null
      ? targetFinalScore - preGdpiScore
      : null;
  const rawCsCutoffHistory = Array.isArray(result.csCutoffHistory)
    ? result.csCutoffHistory
    : [];
  const validCsCutoffHistory = rawCsCutoffHistory.filter(
    (row) =>
      toFiniteNumber(row?.year) !== null &&
      toFiniteNumber(row?.value) !== null,
  );
  const csCutoffYearNumber = toFiniteNumber(result.csCutoffYear);
  const csChartHistory =
    validCsCutoffHistory.length > 0
      ? validCsCutoffHistory
      : csCutoffYearNumber !== null && targetFinalScore !== null
        ? [{ year: csCutoffYearNumber, value: targetFinalScore }]
        : [];
  const csProjectedCutoff =
    toFiniteNumber(result.projectedCsCutoff) ?? targetFinalScore;
  const rawPiCutoffHistory = Array.isArray(result.piCutoffHistory)
    ? result.piCutoffHistory
    : [];
  const validPiCutoffHistory = rawPiCutoffHistory.filter(
    (row) =>
      toFiniteNumber(row?.year) !== null &&
      toFiniteNumber(row?.value) !== null,
  );
  const latestPiCutoffYearNumber = toFiniteNumber(
    result.latestPiCutoffYear ?? result.piCutoffYear,
  );
  const latestPiCutoffValue = toFiniteNumber(
    result.latestPiCutoff ?? result.targetPiCutoff,
  );
  const piChartHistory =
    validPiCutoffHistory.length > 0
      ? validPiCutoffHistory
      : latestPiCutoffYearNumber !== null && latestPiCutoffValue !== null
        ? [
            {
              year: latestPiCutoffYearNumber,
              value: latestPiCutoffValue,
              cutoffType: result.targetPiCutoffType ?? null,
            },
          ]
        : [];
  const piProjectedCutoff =
    toFiniteNumber(result.projectedPiCutoff) ??
    toFiniteNumber(result.targetPiCutoff);
  const piProjectedCutoffYear = toFiniteNumber(
    result.piCutoffProjectedYear ?? result.piCutoffYear,
  );

  return (
    <div className="space-y-5 pb-16">
      <MethodologyNotice compact variant="cutoff" />

      {result.pwdCutoffNote && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs leading-5 text-amber-900">
          {result.pwdCutoffNote}
        </div>
      )}

      {activeScreen === "call" ? (
        <div
          id="breakdown-call-panel"
          role="tabpanel"
          aria-labelledby="breakdown-call-tab"
          className="space-y-5"
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                Current score vs PI cutoff
              </p>
              <p className="mt-1 text-lg font-black text-slate-900">
                {formatNumber(piCallScore(result), 2)}
              </p>
              <p className="text-[11px] text-slate-500">
                {currentScoreLabel(result)}
              </p>
              <p className="text-[11px] text-slate-500">
                Predicted cutoff {formatNumber(piProjectedCutoff, 2)}
              </p>
              <p className="text-[10px] text-slate-400">
                {piProjectedCutoffYear
                  ? `Predicted ${piProjectedCutoffYear}`
                  : "Predicted cutoff"}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                Call chance
              </p>
              <div className="mt-2">
                <ChanceBadge
                  tier={result.chanceTier}
                  percentage={result.chancePercentage}
                />
              </div>
              <p
                className={`mt-1.5 text-[11px] font-semibold ${
                  result.chanceTier === "Borderline"
                    ? "text-amber-700"
                    : result.eligibleForCall
                      ? "text-emerald-700"
                      : "text-rose-600"
                }`}
              >
                {result.chanceTier === "Borderline"
                  ? result.eligibleForCall
                    ? "Just above the predicted cutoff"
                    : "Needs a lil bit of good luck maybe"
                  : result.eligibleForCall
                    ? "Meets call criteria"
                    : "Needs a lil bit of good luck maybe"}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                Sectional and academic minimums
              </p>
              <div className="mt-2">
                <StatusPill
                  tone={result.clearedSectionals ? "emerald" : "rose"}
                >
                  {result.clearedSectionals ? "Met" : "Not met"}
                </StatusPill>
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500">
                {result.clearedSectionals
                  ? "All minimum criteria met"
                  : `${result.unmetCriteria?.length ?? 0} unmet ${
                      (result.unmetCriteria?.length ?? 0) === 1
                        ? "criterion"
                        : "criteria"
                    }`}
              </p>
            </div>
          </div>

          <BreakdownList
            title="What counts before the PI"
            subtitle="How the college uses your CAT score and other details at this stage."
            items={piItems}
            totalWeight={piTotal}
            accent="indigo"
          />

          <CutoffTrendChart
            history={piChartHistory}
            projectedValue={piProjectedCutoff}
            projectedYear={result.piCutoffProjectedYear}
            hasProjection={Boolean(result.piCutoffHasProjection)}
            cutoffType={result.targetPiCutoffType}
            cutoffMethod={result.piCutoffProjectionMethod}
            eyebrow="Call cutoff trend"
            title="How the PI call cutoff has moved over the years"
            historicalLabel="Past cutoff"
            projectionLabel="Projected cutoff"
            cutoffLabel="PI call cutoff"
            usageNote="Your current score is compared against the predicted next-year cutoff. The dashed point is that trend estimate, while past points are published cutoffs."
          />

          <DiversityCard
            items={piDiversityItems}
            total={piDiversityTotal}
            stage="pi"
          />

          <div className="flex flex-wrap gap-2">
            {piTotal > 0 && (
              <StatusPill tone="slate">
                PI weight total {formatNumber(piTotal, 2)}% · kept as published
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
      ) : (
        <div
          id="breakdown-conversion-panel"
          role="tabpanel"
          aria-labelledby="breakdown-conversion-tab"
          className="space-y-5"
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                Conversion chance
                {!result.eligibleForCall ? " if you get a PI call" : ""}
              </p>
              <div className="mt-2">
                <ChanceBadge
                  tier={result.conversionChanceTier}
                  percentage={result.conversionChancePercentage}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500">
                {conversionDetail}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                Score before GD/PI
              </p>
              <p className="mt-1 text-lg font-black text-slate-900">
                {formatNumber(result.calculatedCsScore, 2)}
              </p>
              <p className="text-[11px] text-slate-500">
                Target {formatNumber(result.targetCsCutoff, 2)}
              </p>
              <p className="text-[10px] text-slate-400">
                {result.csCutoffYear
                  ? `Latest ${result.csCutoffYear}`
                  : "Latest available"}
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
              <p className="text-[11px] text-slate-500">
                {result.gdpiStatus || "Unavailable"}
              </p>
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
                <p className="mt-1 text-[10px] font-semibold text-rose-600">
                  Slightly short of previous year cutoff at full GD/PI
                </p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">
                  After the PI stage
                </p>
                <h3 className="mt-1 text-sm font-bold text-slate-900">
                  What you need to convert the call
                </h3>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <StatusPill tone="indigo">
                  CAT score for PI:{" "}
                  {result.piCatOption === "percentile"
                    ? "Percentile"
                    : "Scaled marks"}
                </StatusPill>
                <StatusPill tone="emerald">
                  CAT score for final score:{" "}
                  {result.csCatOption === "percentile"
                    ? "Percentile"
                    : "Scaled marks"}
                </StatusPill>
              </div>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
                <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
                  Final cutoff score
                </p>
                <p className="mt-0.5 text-xs font-bold text-slate-800">
                  {formatNumber(postPi.targetFinalCompositeScore, 2)}
                </p>
                <p className="text-[10px] text-slate-400">
                  {postPi.targetYear
                    ? `Latest ${postPi.targetYear}`
                    : "Latest available"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
                <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
                  Score before GD/PI contribution
                </p>
                <p className="mt-0.5 text-xs font-bold text-slate-800">
                  {formatNumber(postPi.preGdpiCompositeScore, 2)}
                </p>
                <p className="text-[10px] text-slate-400">
                  Gap to cutoff {formatNumber(preGdpiGap, 2)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
                <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
                  GD/PI score needed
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
                  Best case if you score 100% in GD/PI
                </p>
                <p className="mt-0.5 text-xs font-bold text-slate-800">
                  {formatNumber(postPi.bestCaseCompositeScore, 2)}
                </p>
                <p className="text-[10px] text-slate-400">
                  {postPi.bestCaseGap === null
                    ? "N/A"
                    : postPi.bestCaseGap > 0
                      ? `${formatNumber(postPi.bestCaseGap, 2)} pts short`
                      : `${formatNumber(
                          Math.abs(postPi.bestCaseGap),
                          2,
                        )} pts above`}
                </p>
              </div>
            </div>
            <WaitlistInsight waitlist={result.waitlist} className="mt-3" />
          </div>

          <CutoffTrendChart
            history={csChartHistory}
            projectedValue={csProjectedCutoff}
            projectedYear={result.csCutoffProjectedYear}
            hasProjection={Boolean(result.csHasProjectedCutoff)}
            cutoffType="composite"
            cutoffMethod={result.csCutoffProjectionMethod}
            eyebrow="Final cutoff trend"
            title="How the final cutoff has moved over the years"
            historicalLabel="Past cutoff"
            projectionLabel="Projected cutoff"
            cutoffLabel="Final cutoff score"
            usageNote="The actual-score view uses the latest published cutoff directly. The dashed point shows a simple trend estimate for the next year."
          />

          <BreakdownList
            title="What counts in the final score"
            subtitle="How the college uses your CAT score and other details for the final cutoff. GD/PI points are added after this stage."
            items={csItems}
            totalWeight={csTotal}
            accent="emerald"
          />

          <DiversityCard
            items={csDiversityItems}
            total={csDiversityTotal}
            stage="cs"
          />

          <div className="flex flex-wrap gap-2">
            {csTotal > 0 && (
              <StatusPill tone="slate">
                Final-score weight total {formatNumber(csTotal, 2)}% · kept as
                published
              </StatusPill>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
