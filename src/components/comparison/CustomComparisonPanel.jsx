"use client";

import { useMemo, useState } from "react";
import {
  Card,
  DifficultyBadge,
  EmptyState,
  InlineAlert,
  StatusPill,
} from "@/components/ui";
import InstituteSelectors from "@/components/comparison/InstituteSelectors";
import TableScrollHint, {
  useHorizontalOverflow,
} from "@/components/TableScrollHint";
import ComparisonChart from "@/components/comparison/ComparisonChart";
import MultiAttributeChart from "@/components/comparison/MultiAttributeChart";
import PieChart from "@/components/comparison/PieChart";
import RoiBadge from "@/components/comparison/RoiBadge";
import SingleValueChart from "@/components/comparison/SingleValueChart";
import { GridIcon } from "@/components/icons";
import {
  COMPARISON_METRICS,
  COMPARISON_TABLE_METRICS,
  COMPARISON_YEARS,
  intakeDiversitySlices,
  metricValue,
  randomInstituteIds,
  roiForInstitute,
} from "@/utils/comparison";
import { displayText, formatNumber } from "@/utils/format";

const ROI_METRICS = new Set([
  "fees",
  "placement_trend",
  "avg_stipend_trend",
  "median_stipend_trend",
]);

function SegmentedButton({ active, disabled, title, children, onClick }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      title={title}
      onClick={onClick}
      className={`inline-flex min-h-8 min-w-11 items-center justify-center rounded-lg px-3 py-1.5 text-[10px] font-bold transition ${
        active
          ? "bg-indigo-600 text-white shadow-sm"
          : disabled
            ? "cursor-not-allowed bg-slate-100 text-slate-400"
            : "bg-white text-slate-600 hover:text-indigo-700"
      }`}
    >
      {children}
    </button>
  );
}

function MultiAttributeComparisonTable({ colleges, predictionById, metricKeys }) {
  const { scrollRef, overflowing } = useHorizontalOverflow();

  if (colleges.length < 2 || metricKeys.length === 0) {
    return (
      <EmptyState
        icon={<GridIcon className="h-6 w-6" />}
        title="Choose at least two colleges and a few details to compare"
        description="Pick two or more colleges and one or more details. The table view shows all of them side by side."
      />
    );
  }

  const rows = [];
  metricKeys.forEach((key) => {
    if (key === "roi") {
      rows.push({
        key,
        label: "Return on investment (stipend ÷ fees)",
        render: (institute) => {
          const roi = roiForInstitute(institute);
          return roi.ratio === null ? "N/A" : `${formatNumber(roi.ratio, 2)}×`;
        },
      });
      return;
    }

    if (key === "difficulty") {
      rows.push({
        key,
        label: "Difficulty tier",
        render: (institute) => {
          const prediction = predictionById.get(String(institute.institute_id));
          return prediction ? (
            <DifficultyBadge
              tier={prediction.difficultyTier}
              status={prediction.gdpiStatus}
              percentage={prediction.requiredGdPiPercentage}
            />
          ) : (
            "N/A"
          );
        },
      });
      return;
    }

    const config = COMPARISON_TABLE_METRICS[key] ?? COMPARISON_METRICS[key];
    if (!config) return;

    if (config.kind === "multi") {
      COMPARISON_YEARS.forEach((year) => {
        rows.push({
          key: `${key}-${year}`,
          label: `${config.label} ${year}`,
          render: (institute) => config.format(institute[`${config.key}_${year}`]),
        });
      });
      return;
    }

    rows.push({
      key,
      label: config.label,
      render: (institute) => {
        const prediction = predictionById.get(String(institute.institute_id));
        const value = metricValue(institute, prediction, key);
        return value === null ? "N/A" : config.format(value);
      },
    });
  });

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200">
      <TableScrollHint show={overflowing}>
        Swipe or scroll left or right to compare all colleges
      </TableScrollHint>
      <div
        ref={scrollRef}
        className="overflow-x-auto thin-scrollbar"
        role="region"
        aria-label="Custom comparison table"
        tabIndex={0}
      >
        <table className="w-full min-w-[680px] text-left text-xs">
        <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
          <tr>
            <th className="sticky left-0 z-10 min-w-44 border-r border-slate-200 bg-slate-50 px-3 py-2">
              Attribute
            </th>
            {colleges.map((institute) => (
              <th key={institute.institute_id} className="min-w-36 px-3 py-2 text-left">
                {displayText(institute.institute_name)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => (
            <tr key={row.key} className="group">
              <th className="sticky left-0 z-10 border-r border-slate-100 bg-white px-3 py-2 text-left font-bold text-slate-600 group-hover:bg-slate-50">
                {row.label}
              </th>
              {colleges.map((institute) => (
                <td
                  key={institute.institute_id}
                  className="px-3 py-2 text-slate-600 group-hover:bg-slate-50/60"
                >
                  {row.render(institute)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        </table>
      </div>
    </div>
  );
}

export default function CustomComparisonPanel({
  institutes = [],
  instituteById,
  predictionById,
  seed = 37,
  index = 0,
  canRemove = false,
  onRemove,
}) {
  const [seedState, setSeedState] = useState(seed);
  const [selection, setSelection] = useState([]);
  const [metrics, setMetrics] = useState(["fees"]);
  const [chart, setChart] = useState("bar");
  const [multiInstituteMetric, setMultiInstituteMetric] = useState("fees");

  const ids = useMemo(
    () =>
      selection.length
        ? selection
        : randomInstituteIds(institutes, 3, seedState),
    [selection, institutes, seedState],
  );
  const colleges = useMemo(
    () => ids.map((id) => instituteById?.get(String(id))).filter(Boolean),
    [ids, instituteById],
  );
  const singleInstitute = colleges.length === 1;
  const chartableSelected = metrics.filter((key) => COMPARISON_METRICS[key]);
  const tableSelected = metrics.filter((key) => COMPARISON_TABLE_METRICS[key]);
  const chartableForCharts = singleInstitute
    ? chartableSelected.length
      ? chartableSelected
      : ["fees"]
    : [COMPARISON_METRICS[multiInstituteMetric] ? multiInstituteMetric : "fees"];
  const effectiveMetrics =
    chart === "table"
      ? tableSelected.length
        ? tableSelected
        : ["fees"]
      : chartableForCharts;
  const metricConfigs = effectiveMetrics.map(
    (key) => COMPARISON_TABLE_METRICS[key] ?? COMPARISON_METRICS[key],
  );
  const metricConfig = metricConfigs[0];
  const chartMetricConfig = COMPARISON_METRICS[chartableForCharts[0]];
  const linePossible =
    chartableForCharts.length > 1 || Boolean(chartMetricConfig?.supportsLine);
  const piePossible =
    singleInstitute &&
    chartableForCharts.length === 1 &&
    chartableForCharts[0] === "intake_diversity";
  const pieReason = !singleInstitute
    ? "Pie charts show one college's intake mix. Choose a single college."
    : chartableForCharts.length !== 1
      ? "Pie charts show one share-of-total metric at a time. Select only Diversity intake."
      : "Pie chart is only available for the Diversity intake metric.";
  const lineReason =
    chartableForCharts.length > 1
      ? ""
      : chartMetricConfig?.reason || "Line chart is not available for this metric.";
  const showRoi =
    chart !== "pie" &&
    chart !== "table" &&
    effectiveMetrics.some((key) => ROI_METRICS.has(key));

  const shuffle = () => {
    setSelection([]);
    setSeedState((value) => value + 1);
    setChart((value) => (value === "pie" ? "bar" : value));
  };

  const changeMultiMetric = (key) => {
    setMultiInstituteMetric(key);
    if (chart === "line" && !COMPARISON_METRICS[key]?.supportsLine) {
      setChart("bar");
    }
    if (chart === "pie") setChart("bar");
  };

  const toggleMetric = (key) => {
    if (chart === "table") {
      setMetrics((current) => {
        const next = current.includes(key)
          ? current.filter((metric) => metric !== key)
          : [...current, key];
        return next.length ? next : current;
      });
      return;
    }

    if (!singleInstitute) {
      changeMultiMetric(key);
      return;
    }

    setMetrics((current) => {
      const next = current.includes(key)
        ? current.filter((metric) => metric !== key)
        : [...current, key];
      if (!next.length) return current;
      const chartable = next.filter((metric) => COMPARISON_METRICS[metric]);
      const nextLinePossible =
        chartable.length > 1 || Boolean(COMPARISON_METRICS[chartable[0]]?.supportsLine);
      const nextPiePossible =
        chartable.length === 1 && chartable[0] === "intake_diversity";
      if (chart === "line" && !nextLinePossible) setChart("bar");
      if (chart === "pie" && !nextPiePossible) setChart("bar");
      return next;
    });
  };

  const updateSelection = (nextIds) => {
    setSelection(nextIds);
    if (chart === "table") return;

    const nextChartable =
      nextIds.length === 1
        ? chartableSelected.length
          ? chartableSelected
          : ["fees"]
        : [COMPARISON_METRICS[multiInstituteMetric] ? multiInstituteMetric : "fees"];
    const nextLinePossible =
      nextChartable.length > 1 || Boolean(COMPARISON_METRICS[nextChartable[0]]?.supportsLine);
    const nextPiePossible =
      nextIds.length === 1 &&
      nextChartable.length === 1 &&
      nextChartable[0] === "intake_diversity";

    if (chart === "line" && !nextLinePossible) setChart("bar");
    if (chart === "pie" && !nextPiePossible) setChart("bar");
  };

  const prediction = colleges[0]
    ? predictionById?.get(String(colleges[0].institute_id))
    : null;
  const pieData = colleges[0] ? intakeDiversitySlices(colleges[0]) : null;
  const chartItems = colleges.map((institute) => {
    const itemPrediction = predictionById?.get(String(institute.institute_id));
    return {
      id: institute.institute_id,
      name: displayText(institute.institute_name),
      value: metricValue(institute, itemPrediction, effectiveMetrics[0]),
    };
  });

  const renderChart = () => {
    if (chart === "table") {
      return (
        <MultiAttributeComparisonTable
          colleges={colleges}
          predictionById={predictionById}
          metricKeys={effectiveMetrics}
        />
      );
    }

    if (chart === "pie") {
      if (!piePossible || !pieData) {
        return (
          <InlineAlert tone="warning" title="Pie chart not available">
            {pieData
              ? pieReason
              : "No diversity intake data is available for this college."}
          </InlineAlert>
        );
      }
      return (
        <PieChart
          slices={pieData.slices}
          centerValue={pieData.total}
          centerLabel="total seats"
        />
      );
    }

    if (effectiveMetrics.length > 1) {
      return (
        <MultiAttributeChart
          institute={colleges[0]}
          prediction={prediction}
          metricKeys={effectiveMetrics}
          metrics={COMPARISON_METRICS}
          chartType={chart === "line" ? "line" : "bar"}
        />
      );
    }

    if (chart === "line" && !linePossible) {
      return (
        <InlineAlert tone="warning" title="This chart is not available">
          {lineReason}
        </InlineAlert>
      );
    }

    if (metricConfig.kind === "multi") {
      return (
        <ComparisonChart
          colleges={colleges}
          metricKey={metricConfig.key}
          metricLabel={metricConfig.label}
          formatValue={metricConfig.format}
          isPercent={metricConfig.isPercent}
          unit={metricConfig.unit}
          chartType={chart === "line" ? "line" : "bar"}
        />
      );
    }

    return (
      <SingleValueChart
        items={chartItems}
        metricLabel={metricConfig.label}
        formatValue={metricConfig.format}
        unit={metricConfig.unit}
      />
    );
  };

  return (
    <Card className="flex min-w-0 flex-col p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">
            Custom comparison {index + 1}
          </p>
          <h3 className="mt-1 text-base font-black tracking-[-0.02em] text-slate-950">
            {chart === "table"
              ? "Side-by-side comparison table"
              : chart === "pie"
                ? "Intake diversity"
                : effectiveMetrics.length > 1
                  ? "Multiple details"
                  : metricConfig?.label}
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          <StatusPill tone={chart === "line" ? "emerald" : "indigo"}>
            {chart === "line"
              ? "Line chart"
              : chart === "table"
                ? "Table"
                : chart === "pie"
                  ? "Pie chart"
                  : "Bar chart"}
          </StatusPill>
          {canRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="inline-flex min-h-8 items-center justify-center rounded-lg border border-slate-200 px-3 py-1.5 text-[10px] font-bold text-slate-500 hover:border-rose-200 hover:text-rose-600"
              aria-label={`Remove comparison ${index + 1}`}
            >
              Remove
            </button>
          )}
        </div>
      </div>

      <div className="mt-3">
        <InstituteSelectors
          institutes={institutes}
          selected={ids}
          onChange={updateSelection}
          label="Colleges to compare"
          max={4}
          compact
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <StatusPill tone={singleInstitute ? "indigo" : "slate"}>
          {singleInstitute ? "One college selected" : "Several colleges selected"}
        </StatusPill>
        <p className="text-[10px] leading-4 text-slate-500">
          {colleges.length === 0
            ? "Choose at least one college."
            : chart === "table"
              ? "The table shows several colleges and details together. Charts show one metric at a time for two or more colleges."
              : singleInstitute
                ? "Choose several details to plot them together on a common 0–100 scale."
                : "Compare one metric at a time for two or more colleges. Choose a single college to combine metrics."}
        </p>
      </div>

      <div className="mt-3 border-t border-slate-100 pt-3">
        <div>
          <span className="field-label">
            {chart === "table"
              ? "Details (choose one or more)"
              : singleInstitute
                ? "Details (choose one or more)"
                : "Detail (one at a time)"}
          </span>
          {chart === "table" || singleInstitute ? (
            <div className="mt-1.5 flex max-h-32 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/60 p-2 thin-scrollbar">
              {Object.entries(
                chart === "table" ? COMPARISON_TABLE_METRICS : COMPARISON_METRICS,
              ).map(([key, metric]) => {
                const active =
                  chart === "table"
                    ? metrics.includes(key)
                    : effectiveMetrics.includes(key);
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleMetric(key)}
                    className={`inline-flex min-h-8 min-w-8 items-center justify-center rounded-full border px-2.5 py-1.5 text-[10px] font-bold transition ${
                      active
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700"
                    }`}
                  >
                    {metric.shortLabel ?? metric.label}
                  </button>
                );
              })}
            </div>
          ) : (
            <select
              value={multiInstituteMetric}
              onChange={(event) => changeMultiMetric(event.target.value)}
              className="field mt-1.5"
            >
              {Object.entries(COMPARISON_METRICS).map(([key, metric]) => (
                <option key={key} value={key}>
                  {metric.label}
                </option>
              ))}
            </select>
          )}
          {chart !== "table" &&
            metrics.some((key) => COMPARISON_TABLE_METRICS[key]?.tableOnly) && (
              <p className="mt-2 text-[10px] leading-4 text-slate-400">
                Return on investment and difficulty only appear in the table view; charts use numeric details only.
              </p>
            )}
        </div>

        <div className="mt-3">
          <span className="field-label">Chart type</span>
          <div className="mt-1.5 flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1">
            <SegmentedButton active={chart === "bar"} onClick={() => setChart("bar")}>
              Bar
            </SegmentedButton>
            <SegmentedButton
              active={chart === "line"}
              disabled={!linePossible}
              title={linePossible ? "Line chart" : `Not available: ${lineReason}`}
              onClick={() => setChart("line")}
            >
              {linePossible ? (chartableForCharts.length > 1 ? "Line (scaled)" : "Line") : "Line not available"}
            </SegmentedButton>
            <SegmentedButton
              active={chart === "pie"}
              disabled={!piePossible}
              title={piePossible ? "Pie chart" : `Not available: ${pieReason}`}
              onClick={() => setChart("pie")}
            >
              {piePossible ? "Pie" : "Pie not available"}
            </SegmentedButton>
            <SegmentedButton active={chart === "table"} onClick={() => setChart("table")}>
              Table
            </SegmentedButton>
          </div>
        </div>
      </div>

      {!linePossible && (
        <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] leading-4 text-amber-800">
          <span className="font-bold">Line chart not available:</span> {lineReason}
        </p>
      )}
      {!piePossible && chart !== "table" && (
        <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] leading-4 text-amber-800">
          <span className="font-bold">Pie chart not available:</span> {pieReason}
        </p>
      )}

      <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/40 p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-[10px] text-slate-500">
            {chart === "table"
              ? "Several colleges and several details, side by side."
              : chart === "pie"
                ? "Diverse / non-male seats vs the rest of the intake, with exact numbers and shares."
                : effectiveMetrics.length > 1
                  ? "Common 0–100 scale; hover or tap for exact numbers."
                  : chart === "line"
                    ? "Trends across years for the selected colleges."
                    : "Comparison across the selected colleges."}
          </p>
          <button
            type="button"
            onClick={shuffle}
            className="inline-flex min-h-8 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-bold text-slate-600 hover:border-indigo-200 hover:text-indigo-700"
          >
            Try other colleges
          </button>
        </div>
        {showRoi && (
          <div className="mb-2 flex justify-end">
            <RoiBadge institutes={colleges} className="w-full max-w-xs" />
          </div>
        )}
        {renderChart()}
      </div>
    </Card>
  );
}
