import {
  DifficultyBadge,
  ProgressBar,
  StatusPill,
} from "@/components/ui";
import { getAcademicLevelWeights } from "@/utils/predictorEngine";
import {
  displayText,
  formatCurrency,
  formatInteger,
  formatLpa,
  formatNumber,
  formatPercent,
  piCallLabel,
  piCallScore,
  toFiniteNumber,
} from "@/utils/format";

const YEARS = [2022, 2023, 2024, 2025];
const CATEGORY_ORDER = ["GEN", "EWS", "OBC", "SC", "ST", "PWD"];

const weightValue = (row, key) => Math.max(0, toFiniteNumber(row?.[key]) ?? 0);

function latestByCategory(rows, valueKey) {
  const map = new Map();
  (Array.isArray(rows) ? rows : []).forEach((row) => {
    const value = toFiniteNumber(row?.[valueKey]);
    if (value === null) return;
    const category = String(row?.category ?? "GEN").toUpperCase();
    const existing = map.get(category);
    if (!existing || (toFiniteNumber(row?.year) ?? 0) > (toFiniteNumber(existing?.year) ?? 0)) {
      map.set(category, row);
    }
  });
  return [...map.values()].sort(
    (left, right) =>
      CATEGORY_ORDER.indexOf(String(left.category).toUpperCase()) -
      CATEGORY_ORDER.indexOf(String(right.category).toUpperCase()),
  );
}

function normalizeLevel(level) {
  const value = String(level ?? "").toLowerCase();
  if (value.startsWith("10")) return "10th";
  if (value.startsWith("12")) return "12th";
  return "Grad";
}

function WeightPanel({ title, row, accent }) {
  if (!row) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-sm text-slate-500">
        No {title.toLowerCase()} data available.
      </div>
    );
  }

  const catWeight = weightValue(row, "cat_score_weight");
  const sections = ["varc", "dilr", "qa"].map((key) => ({
    key,
    label: key.toUpperCase(),
    weight: weightValue(row, `${key}_weight`),
  }));
  const sectionTotal = sections.reduce((total, item) => total + item.weight, 0);
  const levelWeights = [
    { key: "class_10", label: "Class 10", weight: weightValue(row, "class_10_weight") },
    { key: "class_12", label: "Class 12", weight: weightValue(row, "class_12_weight") },
    { key: "grad", label: "Graduation", weight: weightValue(row, "grad_weight") },
  ];
  const hasLevelWeights = levelWeights.some((item) => item.weight > 0);
  const academicWeight = weightValue(row, "acad_profile_weight");

  const items = [];
  if (sectionTotal > 0) {
    sections.forEach((item) => {
      if (item.weight > 0) items.push({ ...item, key: `section-${item.key}` });
    });
  } else if (catWeight > 0) {
    items.push({ key: "cat", label: "CAT score", weight: catWeight });
  }
  if (academicWeight > 0 && !hasLevelWeights) {
    items.push({
      key: "acad-profile",
      label: "Academic profile (equal split)",
      weight: academicWeight,
    });
  } else {
    levelWeights.forEach((item) => {
      if (item.weight > 0) items.push({ ...item, key: `level-${item.key}` });
    });
  }
  if (weightValue(row, "work_ex_weight") > 0) {
    items.push({
      key: "work-ex",
      label: "Work experience",
      weight: weightValue(row, "work_ex_weight"),
    });
  }
  if (weightValue(row, "gdpi_weight") > 0) {
    items.push({
      key: "gdpi",
      label: "GD/PI",
      weight: weightValue(row, "gdpi_weight"),
    });
  }
  if (weightValue(row, "diversity_weight") > 0) {
    items.push({
      key: "diversity",
      label: "Diversity",
      weight: weightValue(row, "diversity_weight"),
    });
  }

  const total = items.reduce((sum, item) => sum + item.weight, 0);
  const catOption = row.cat_option_pi ?? row.cat_option_final;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-sm font-bold text-slate-900">{title}</h4>
        <div className="flex flex-wrap justify-end gap-1.5">
          {catOption && (
            <StatusPill tone="emerald">
              CAT: {String(catOption).toLowerCase().includes("percent") ? "Percentile" : "Scaled"}
            </StatusPill>
          )}
          <StatusPill tone={total > 100 ? "amber" : "indigo"}>
            {total > 0 ? `Total weighting ${formatNumber(total, 2)}%` : "N/A"}
          </StatusPill>
          {total > 100 && <StatusPill tone="amber">Scaled to 100%</StatusPill>}
        </div>
      </div>
      {sectionTotal > 0 && (
        <p className="mt-1 text-[11px] leading-5 text-slate-500">
          Sectional weights decompose the CAT component, so they are not added on top of a
          separate CAT weight.
        </p>
      )}
      {total > 100 ? (
        <p className="mt-1 text-[11px] leading-5 text-amber-700">
          Weightings add up to more than 100%, so they are scaled down to total 100%.
        </p>
      ) : (
        <p className="mt-1 text-[11px] leading-5 text-slate-500">
          Weightings add up to 100% or less, so they are used exactly as published.
        </p>
      )}
      <div className="mt-3 space-y-2.5">
        {items.length === 0 && (
          <p className="text-xs text-slate-500">No active weightings.</p>
        )}
        {items.map((item) => (
          <ProgressBar
            key={item.key}
            label={item.label}
            valueLabel={`${formatNumber(item.weight, 2)} wt${
              total > 0 ? ` · ${formatPercent((item.weight / total) * 100, 1)}` : ""
            }`}
            value={total > 0 ? (item.weight / total) * 100 : 0}
            tone={accent}
            size="sm"
            showValue
          />
        ))}
      </div>
      {weightValue(row, "diversity_weight") > 0 && (
        <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-[11px] leading-5 text-slate-500">
          Diversity weight is included in the pool; awarded bonus points are shown in the
          prediction breakdown and remain 0.00 pts when no diversity row matches.
        </p>
      )}
    </div>
  );
}

function SlabTable({ slabs, piWeight, csWeight }) {
  const piLevelWeights = getAcademicLevelWeights(piWeight);
  const csLevelWeights = getAcademicLevelWeights(csWeight);
  const groups = ["10th", "12th", "Grad"].map((level) => ({
    level,
    weightKey: level === "Grad" ? "grad" : level,
    rows: (Array.isArray(slabs) ? slabs : [])
      .filter((row) => normalizeLevel(row?.level) === level)
      .sort(
        (left, right) =>
          (toFiniteNumber(left?.min_percentage) ?? 0) -
          (toFiniteNumber(right?.min_percentage) ?? 0),
      ),
  }));
  const hasStandardized = (Array.isArray(slabs) ? slabs : []).some((row) =>
    String(row?.point_type ?? "").toLowerCase().startsWith("standard"),
  );

  if (!groups.some((group) => group.rows.length)) {
    return <p className="text-sm text-slate-500">No past-marks score bands are available.</p>;
  }

  return (
    <div className="space-y-4">
      {hasStandardized && (
        <p className="rounded-lg border border-indigo-100 bg-indigo-50/60 px-3 py-2 text-[11px] leading-5 text-indigo-800">
          Standardized slabs award 11% of the slab points per 5% band from 55%, reaching
          full slab points at 95%+. Bracket boundaries use 59.99 / 64.99 / 74.99 / 89.99
          cleanly.
        </p>
      )}
      {groups.map((group) => {
        if (!group.rows.length) return null;
        const piMax = piLevelWeights[group.weightKey] ?? 0;
        const csMax = csLevelWeights[group.weightKey] ?? 0;
        return (
          <div key={group.level}>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
              {group.level}
            </p>
            {(piMax > 0 || csMax > 0) && (
              <p className="mb-2 text-[10px] leading-4 text-slate-500">
                Maximum points at this stage — before PI:{" "}
                <span className="font-bold text-slate-700">
                  {formatNumber(piMax, 2)} pts
                </span>{" "}
                · CS{" "}
                <span className="font-bold text-slate-700">
                  {formatNumber(csMax, 2)} pts
                </span>
                . The points below are scaled to this maximum in your breakdown.
              </p>
            )}
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Range</th>
                    <th className="px-3 py-2">Type</th>
                    <th className="px-3 py-2 text-right">Before PI</th>
                    <th className="px-3 py-2 text-right">Final score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {group.rows.map((row) => (
                    <tr key={row.id ?? `${group.level}-${row.min_percentage}-${row.max_percentage}`}>
                      <td className="px-3 py-2 font-medium text-slate-700">
                        {formatNumber(row.min_percentage, 0)}–{formatNumber(row.max_percentage, 0)}%
                      </td>
                      <td className="px-3 py-2 text-slate-500">
                        {String(row.point_type ?? "").toLowerCase().startsWith("standard")
                          ? "Bracket"
                          : "Absolute"}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold text-slate-700">
                        {formatNumber(row.points_awarded_pi, 1)}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold text-slate-700">
                        {formatNumber(row.points_awarded_cs, 1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CutoffTable({ rows, valueKey, typeLabel, valueLabel }) {
  const latest = latestByCategory(rows, valueKey);
  if (!latest.length) return <p className="text-sm text-slate-500">No cutoff data is available yet.</p>;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200">
      <table className="w-full text-left text-xs">
        <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
          <tr>
            <th className="px-3 py-2">Category</th>
            <th className="px-3 py-2">Year</th>
            <th className="px-3 py-2">Type</th>
            <th className="px-3 py-2 text-right">{valueLabel}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {latest.map((row) => (
            <tr key={`${row.category}-${row.year}-${valueKey}`}>
              <td className="px-3 py-2 font-semibold text-slate-700">{row.category ?? "GEN"}</td>
              <td className="px-3 py-2 text-slate-500">{formatInteger(row.year)}</td>
              <td className="px-3 py-2 text-slate-500">
                {row.cutoff_type ? displayText(row.cutoff_type) : typeLabel}
              </td>
              <td className="px-3 py-2 text-right font-bold text-slate-800">
                {formatNumber(row[valueKey], 4)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function InstituteAnalytics({
  institute,
  piWeight,
  csWeight,
  slabs,
  piCutoffs,
  csCutoffs,
  prediction,
}) {
  if (!institute) return null;

  return (
    <div className="space-y-7 px-5 py-6 sm:px-7">
      <section>
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill tone="indigo">{displayText(institute.tier)}</StatusPill>
          <StatusPill>{displayText(institute.location)}</StatusPill>
          {prediction && (
            <DifficultyBadge
              tier={prediction.difficultyTier}
              status={prediction.gdpiStatus}
              percentage={prediction.requiredGdPiPercentage}
            />
          )}
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-3">
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
              Fees
            </dt>
            <dd className="mt-1 text-sm font-bold text-slate-900">
              {formatCurrency(institute.fees)}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
              Total seats
            </dt>
            <dd className="mt-1 text-sm font-bold text-slate-900">
              {formatInteger(institute.intake)}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
              Total seats diversity
            </dt>
            <dd className="mt-1 text-sm font-bold text-slate-900">
              {formatPercent(institute.intake_diversity, 0)}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
              Placement 2025
            </dt>
            <dd className="mt-1 text-sm font-bold text-slate-900">
              {formatPercent(institute.placement_percentage_2025, 1)}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
              Average stipend 2025
            </dt>
            <dd className="mt-1 text-sm font-bold text-slate-900">
              {formatLpa(institute.avg_stipend_2025)}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
              Median stipend 2025
            </dt>
            <dd className="mt-1 text-sm font-bold text-slate-900">
              {formatLpa(institute.median_stipend_2025)}
            </dd>
          </div>
        </dl>
      </section>

      {prediction && (
        <section>
          <h3 className="text-sm font-bold text-slate-900">Your snapshot</h3>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                Call chance
              </p>
              <p className="mt-1 text-lg font-black text-slate-900">
                {formatPercent(prediction.chancePercentage, 0)}
              </p>
              <p className="text-[11px] text-slate-500">{prediction.chanceTier}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                {piCallLabel(prediction)}
              </p>
              <p className="mt-1 text-lg font-black text-slate-900">
                {formatNumber(piCallScore(prediction), 2)}
              </p>
              <p className="text-[11px] text-slate-500">
                Cutoff {formatNumber(prediction.targetPiCutoff, 2)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                Score before GD/PI
              </p>
              <p className="mt-1 text-lg font-black text-slate-900">
                {formatNumber(prediction.calculatedCsScore, 2)}
              </p>
              <p className="text-[11px] text-slate-500">
                Target {formatNumber(prediction.targetCsCutoff, 2)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                GD/PI needed
              </p>
              <p className="mt-1 text-lg font-black text-slate-900">
                {prediction.requiredGdPiPercentage === null
                  ? "N/A"
                  : formatPercent(prediction.requiredGdPiPercentage, 1)}
              </p>
              <p className="text-[11px] text-slate-500">{prediction.gdpiStatus}</p>
            </div>
          </div>
        </section>
      )}

      <section>
        <h3 className="text-sm font-bold text-slate-900">Placement over four years</h3>
        <div className="mt-3 space-y-3 rounded-xl border border-slate-200 bg-white p-4">
          {YEARS.map((year) => (
            <ProgressBar
              key={year}
              label={String(year)}
              value={institute[`placement_percentage_${year}`]}
              valueLabel={formatPercent(institute[`placement_percentage_${year}`], 1)}
              tone="emerald"
              showValue
            />
          ))}
        </div>
      </section>

      <section>
        <h3 className="text-sm font-bold text-slate-900">Stipends over four years</h3>
        <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[420px] text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-3 py-2">Year</th>
                <th className="px-3 py-2 text-right">Average</th>
                <th className="px-3 py-2 text-right">Median</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {YEARS.map((year) => (
                <tr key={year}>
                  <td className="px-3 py-2 font-semibold text-slate-700">{year}</td>
                  <td className="px-3 py-2 text-right text-slate-600">
                    {formatLpa(institute[`avg_stipend_${year}`])}
                  </td>
                  <td className="px-3 py-2 text-right text-slate-600">
                    {formatLpa(institute[`median_stipend_${year}`])}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h3 className="text-sm font-bold text-slate-900">How the score is weighted</h3>
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <WeightPanel title="Weightings before PI" row={piWeight} accent="indigo" />
          <WeightPanel title="Weightings in final score" row={csWeight} accent="emerald" />
        </div>
      </section>

      <section>
        <h3 className="text-sm font-bold text-slate-900">Past marks score bands</h3>
        <div className="mt-3">
          <SlabTable slabs={slabs} piWeight={piWeight} csWeight={csWeight} />
        </div>
      </section>

      <section>
        <h3 className="text-sm font-bold text-slate-900">Past cutoffs</h3>
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
              Call cutoffs
            </p>
            <CutoffTable
              rows={piCutoffs}
              valueKey="call_cutoff_score"
              typeLabel="Final score"
              valueLabel="Cutoff"
            />
          </div>
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
              Final cutoffs
            </p>
            <CutoffTable
              rows={csCutoffs}
              valueKey="final_composite_score"
              typeLabel="Final score"
              valueLabel="Cutoff"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
