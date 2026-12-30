"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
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
import {
  ChevronDownIcon,
  GridIcon,
  SlidersIcon,
} from "@/components/icons";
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

const ALL_TABLE_METRIC_KEYS = Object.keys(COMPARISON_TABLE_METRICS);
const ALL_CHART_METRIC_KEYS = Object.keys(COMPARISON_METRICS);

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

  const columns = metricKeys
    .map((key) => {
      if (key === "roi") {
        return {
          key,
          label: "ROI",
          title: "Return on investment (stipend ÷ fees)",
          render: (institute) => {
            const roi = roiForInstitute(institute);
            return roi.ratio === null
              ? "N/A"
              : `${formatNumber(roi.ratio, 2)}×`;
          },
        };
      }

      if (key === "difficulty") {
        return {
          key,
          label: "Difficulty",
          title: "Difficulty tier",
          render: (institute) => {
            const prediction = predictionById.get(
              String(institute.institute_id),
            );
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
        };
      }

      const config = COMPARISON_TABLE_METRICS[key] ?? COMPARISON_METRICS[key];
      if (!config) return null;

      return {
        key,
        label: config.shortLabel ?? config.label,
        title: config.label,
        render: (institute) => {
          if (config.kind === "multi") {
            return (
              <span className="block space-y-0.5 text-[11px] leading-4 tabular-nums">
                {COMPARISON_YEARS.map((year) => (
                  <span
                    key={year}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="font-semibold text-slate-400">
                      {year}
                    </span>
                    <span className="font-semibold text-slate-700">
                      {config.format(institute[`${config.key}_${year}`])}
                    </span>
                  </span>
                ))}
              </span>
            );
          }
          const prediction = predictionById.get(
            String(institute.institute_id),
          );
          const value = metricValue(institute, prediction, key);
          return value === null ? "N/A" : config.format(value);
        },
      };
    })
    .filter(Boolean);

  if (colleges.length === 0 || columns.length === 0) {
    return (
      <EmptyState
        icon={<GridIcon className="h-6 w-6" />}
        title="Choose a college and at least one attribute"
        description="Pick a college above and open the attributes filter to choose what to compare."
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200">
      <TableScrollHint show={overflowing}>
        Swipe or scroll left or right to compare colleges and attributes
      </TableScrollHint>
      <div
        ref={scrollRef}
        className="max-h-[70vh] overflow-auto thin-scrollbar"
        role="region"
        aria-label="Custom comparison table"
        tabIndex={0}
      >
        <table className="w-full min-w-[760px] border-collapse text-left text-xs">
          <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="sticky left-0 top-0 z-30 min-w-56 border-b border-r border-slate-200 bg-slate-50 px-3 py-3 text-left">
                College
              </th>
              {columns.map((column) => (
                <th
                  key={column.key}
                  title={column.title}
                  className="sticky top-0 z-20 min-w-[144px] border-b border-slate-200 bg-slate-50 px-3 py-3 align-bottom text-left text-[10px] font-bold uppercase tracking-[0.1em] text-slate-500"
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {colleges.map((institute) => (
              <tr key={institute.institute_id} className="group">
                <th
                  scope="row"
                  className="sticky left-0 z-10 border-r border-slate-100 bg-white px-3 py-3 text-left align-top group-hover:bg-slate-50"
                >
                  <p className="text-xs font-black leading-4 tracking-[-0.01em] text-slate-900">
                    {displayText(institute.institute_name)}
                  </p>
                  <p className="mt-1 text-[10px] font-semibold text-slate-500">
                    {displayText(institute.tier)} ·{" "}
                    {displayText(institute.location)}
                  </p>
                </th>
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className="px-3 py-3 align-top text-slate-700 group-hover:bg-slate-50/60"
                  >
                    {column.render(institute)}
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
  const [selection, setSelection] = useState(null);
  const [metrics, setMetrics] = useState(ALL_TABLE_METRIC_KEYS);
  const [chart, setChart] = useState("table");
  const [multiInstituteMetric, setMultiInstituteMetric] = useState("fees");
  const [attributeMenuOpen, setAttributeMenuOpen] = useState(false);
  const attributeMenuId = useId();
  const attributeMenuRef = useRef(null);

  useEffect(() => {
    if (!attributeMenuOpen) return undefined;
    const handlePointerDown = (event) => {
      if (
        attributeMenuRef.current &&
        !attributeMenuRef.current.contains(event.target)
      ) {
        setAttributeMenuOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setAttributeMenuOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [attributeMenuOpen]);

  const ids = useMemo(
    () =>
      selection !== null
        ? selection
        : randomInstituteIds(institutes, 3, seedState),
    [selection, institutes, seedState],
  );
  const colleges = useMemo(
    () => ids.map((id) => instituteById?.get(String(id))).filter(Boolean),
    [ids, instituteById],
  );
  const singleInstitute = colleges.length === 1;
  const tooManyForCharts = colleges.length >= 3;
  const effectiveChart = tooManyForCharts ? "table" : chart;
  const isTable = effectiveChart === "table";
  const isMultiCollegeChart = !isTable && !singleInstitute;

  const tableMetrics = useMemo(() => {
    const selected = ALL_TABLE_METRIC_KEYS.filter((key) =>
      metrics.includes(key),
    );
    return selected.length ? selected : ["fees"];
  }, [metrics]);
  const chartableSelected = useMemo(
    () => ALL_CHART_METRIC_KEYS.filter((key) => metrics.includes(key)),
    [metrics],
  );
  const chartableForCharts = singleInstitute
    ? chartableSelected.length
      ? chartableSelected
      : ["fees"]
    : [
        COMPARISON_METRICS[multiInstituteMetric]
          ? multiInstituteMetric
          : "fees",
      ];
  const effectiveMetrics = isTable ? tableMetrics : chartableForCharts;
  const metricConfigs = effectiveMetrics.map(
    (key) => COMPARISON_TABLE_METRICS[key] ?? COMPARISON_METRICS[key],
  );
  const metricConfig = metricConfigs[0];
  const chartMetricConfig = COMPARISON_METRICS[chartableForCharts[0]];
  const activeChartMetricKey = isMultiCollegeChart
    ? chartableForCharts[0]
    : null;
  const linePossible =
    chartableForCharts.length > 1 || Boolean(chartMetricConfig?.supportsLine);
  const piePossible =
    singleInstitute &&
    chartableForCharts.length === 1 &&
    chartableForCharts[0] === "intake_diversity";
  const chartLimitReason =
    "Charts work with one or two colleges. Three or more colleges are shown in the table.";
  const pieReason = tooManyForCharts
    ? chartLimitReason
    : !singleInstitute
      ? "Pie charts show one college's intake mix. Choose a single college."
      : chartableForCharts.length !== 1
        ? "Pie charts show one share-of-total metric at a time. Select only Diversity intake."
        : "Pie chart is only available for the Diversity intake metric.";
  const lineReason = tooManyForCharts
    ? chartLimitReason
    : chartableForCharts.length > 1
      ? ""
      : chartMetricConfig?.reason || "Line chart is not available for this metric.";
  const showRoi =
    effectiveChart !== "pie" &&
    effectiveChart !== "table" &&
    effectiveMetrics.some((key) => ROI_METRICS.has(key));

  const attributeButtonLabel = isTable
    ? tableMetrics.length === ALL_TABLE_METRIC_KEYS.length
      ? "Attributes: All"
      : `Attributes: ${tableMetrics.length} of ${ALL_TABLE_METRIC_KEYS.length}`
    : isMultiCollegeChart
      ? `Attribute: ${
          chartMetricConfig?.shortLabel ?? chartMetricConfig?.label ?? "Fees"
        }`
      : `Attributes: ${
          chartableSelected.length === ALL_CHART_METRIC_KEYS.length
            ? "All"
            : `${chartableForCharts.length} selected`
        }`;

  const shuffle = () => {
    setSelection(null);
    setSeedState((value) => value + 1);
    setChart("table");
    setAttributeMenuOpen(false);
  };

  const changeMultiMetric = (key) => {
    if (!COMPARISON_METRICS[key]) return;
    setMultiInstituteMetric(key);
    setAttributeMenuOpen(false);
    if (effectiveChart === "line" && !COMPARISON_METRICS[key].supportsLine) {
      setChart("bar");
    }
    if (effectiveChart === "pie") setChart("bar");
  };

  const selectAllMetrics = () => setMetrics(ALL_TABLE_METRIC_KEYS);

  const toggleMetric = (key) => {
    if (isTable) {
      setMetrics((current) => {
        const next = current.includes(key)
          ? current.filter((metric) => metric !== key)
          : [...current, key];
        return next.length ? next : current;
      });
      return;
    }

    if (!singleInstitute) return;

    setMetrics((current) => {
      const chartableCurrent = ALL_CHART_METRIC_KEYS.filter((metric) =>
        current.includes(metric),
      );
      const effectiveCurrent = chartableCurrent.length
        ? chartableCurrent
        : ["fees"];
      const base = chartableCurrent.length ? current : ["fees"];
      if (effectiveCurrent.includes(key)) {
        const remaining = effectiveCurrent.filter((metric) => metric !== key);
        if (!remaining.length) return current;
        return base.filter((metric) => metric !== key);
      }
      return base.includes(key) ? base : [...base, key];
    });
  };

  const updateSelection = (nextIds) => {
    setSelection(nextIds);
    setAttributeMenuOpen(false);
    if (nextIds.length >= 3) {
      setChart("table");
      return;
    }
    if (chart === "table") return;

    const nextChartable =
      nextIds.length === 1
        ? chartableSelected.length
          ? chartableSelected
          : ["fees"]
        : [
            COMPARISON_METRICS[multiInstituteMetric]
              ? multiInstituteMetric
              : "fees",
          ];
    const nextLinePossible =
      nextChartable.length > 1 ||
      Boolean(COMPARISON_METRICS[nextChartable[0]]?.supportsLine);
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

  const attributeOptions = isTable
    ? ALL_TABLE_METRIC_KEYS
    : ALL_CHART_METRIC_KEYS;

  const renderChart = () => {
    if (effectiveChart === "table") {
      return (
        <MultiAttributeComparisonTable
          colleges={colleges}
          predictionById={predictionById}
          metricKeys={effectiveMetrics}
        />
      );
    }

    if (effectiveChart === "pie") {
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
          chartType={effectiveChart === "line" ? "line" : "bar"}
        />
      );
    }

    if (effectiveChart === "line" && !linePossible) {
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
          chartType={effectiveChart === "line" ? "line" : "bar"}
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
            {effectiveChart === "table"
              ? "Side-by-side comparison table"
              : effectiveChart === "pie"
                ? "Intake diversity"
                : effectiveMetrics.length > 1
                  ? "Multiple details"
                  : metricConfig?.label}
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          <StatusPill
            tone={effectiveChart === "line" ? "emerald" : "indigo"}
          >
            {effectiveChart === "line"
              ? "Line chart"
              : effectiveChart === "table"
                ? "Table"
                : effectiveChart === "pie"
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
          min={1}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <StatusPill tone={singleInstitute ? "indigo" : "slate"}>
          {colleges.length === 0
            ? "No college selected"
            : singleInstitute
              ? "One college selected"
              : `${colleges.length} colleges selected`}
        </StatusPill>
        <p className="text-[10px] leading-4 text-slate-500">
          {colleges.length === 0
            ? "Choose at least one college."
            : isTable
              ? colleges.length >= 3
                ? "Table view is shown automatically for three or more colleges so every attribute stays easy to read."
                : "Every selected attribute is shown side by side for each college."
              : singleInstitute
                ? "Choose several attributes to plot them together on a common 0–100 scale."
                : "Compare one attribute at a time for two colleges. Choose a single college to combine attributes."}
        </p>
      </div>

      <div className="mt-3 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div ref={attributeMenuRef} className="relative min-w-0">
            <span className="field-label">Attributes</span>
            <div className="mt-1.5">
              <button
                type="button"
                onClick={() => setAttributeMenuOpen((open) => !open)}
                aria-expanded={attributeMenuOpen}
                aria-controls={attributeMenuId}
                className="btn-secondary min-h-11 max-w-full"
              >
                <SlidersIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{attributeButtonLabel}</span>
                <ChevronDownIcon
                  className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                    attributeMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

            {attributeMenuOpen && (
              <div
                id={attributeMenuId}
                role="dialog"
                aria-label="Choose attributes to compare"
                className="absolute left-0 z-40 mt-2 w-[min(22rem,calc(100vw-2.5rem))] rounded-xl border border-slate-200 bg-white p-3 shadow-xl"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                    {isMultiCollegeChart
                      ? "Choose chart attribute"
                      : "Show attributes"}
                  </p>
                  {isMultiCollegeChart ? (
                    <button
                      type="button"
                      onClick={() => setAttributeMenuOpen(false)}
                      className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800"
                    >
                      Close
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={selectAllMetrics}
                        className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800"
                      >
                        Select all
                      </button>
                      <button
                        type="button"
                        onClick={() => setAttributeMenuOpen(false)}
                        className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800"
                      >
                        Done
                      </button>
                    </div>
                  )}
                </div>

                <div
                  className={`mt-2 grid max-h-64 gap-1 overflow-y-auto pr-1 thin-scrollbar ${
                    isMultiCollegeChart ? "" : "sm:grid-cols-2"
                  }`}
                >
                  {attributeOptions.map((key) => {
                    const metric =
                      COMPARISON_TABLE_METRICS[key] ?? COMPARISON_METRICS[key];
                    if (!metric) return null;
                    const label = metric.shortLabel ?? metric.label;

                    if (isMultiCollegeChart) {
                      return (
                        <label
                          key={key}
                          className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <input
                            type="radio"
                            name={`${attributeMenuId}-chart-attribute`}
                            value={key}
                            checked={activeChartMetricKey === key}
                            onChange={() => changeMultiMetric(key)}
                            className="accent-indigo-600"
                          />
                          {label}
                        </label>
                      );
                    }

                    const active = isTable
                      ? tableMetrics.includes(key)
                      : chartableForCharts.includes(key);
                    const isLastSelected =
                      active &&
                      (isTable
                        ? tableMetrics.length === 1
                        : chartableForCharts.length === 1);
                    return (
                      <label
                        key={key}
                        className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold ${
                          isLastSelected
                            ? "cursor-not-allowed text-slate-400"
                            : "cursor-pointer text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={active}
                          disabled={isLastSelected}
                          onChange={() => toggleMetric(key)}
                          className="accent-indigo-600"
                        />
                        {label}
                      </label>
                    );
                  })}
                </div>

                {!isTable && !isMultiCollegeChart && (
                  <p className="mt-2 border-t border-slate-100 pt-2 text-[10px] leading-4 text-slate-400">
                    ROI and Difficulty are shown in table view only.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="min-w-0">
            <span className="field-label">Chart type</span>
            <div className="mt-1.5 flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1">
              <SegmentedButton
                active={effectiveChart === "bar"}
                disabled={tooManyForCharts}
                title={
                  tooManyForCharts ? chartLimitReason : "Bar chart"
                }
                onClick={() => setChart("bar")}
              >
                Bar
              </SegmentedButton>
              <SegmentedButton
                active={effectiveChart === "line"}
                disabled={tooManyForCharts || !linePossible}
                title={
                  tooManyForCharts
                    ? chartLimitReason
                    : linePossible
                      ? "Line chart"
                      : `Not available: ${lineReason}`
                }
                onClick={() => setChart("line")}
              >
                {linePossible
                  ? chartableForCharts.length > 1
                    ? "Line (scaled)"
                    : "Line"
                  : "Line not available"}
              </SegmentedButton>
              <SegmentedButton
                active={effectiveChart === "pie"}
                disabled={tooManyForCharts || !piePossible}
                title={
                  tooManyForCharts
                    ? chartLimitReason
                    : piePossible
                      ? "Pie chart"
                      : `Not available: ${pieReason}`
                }
                onClick={() => setChart("pie")}
              >
                {piePossible ? "Pie" : "Pie not available"}
              </SegmentedButton>
              <SegmentedButton
                active={effectiveChart === "table"}
                title={
                  tooManyForCharts
                    ? "Table view (automatic for three or more colleges)"
                    : "Table view"
                }
                onClick={() => setChart("table")}
              >
                Table
              </SegmentedButton>
            </div>
          </div>
        </div>

        {tooManyForCharts && (
          <p className="mt-2 text-[10px] leading-4 text-slate-500">
            Showing the table automatically for {colleges.length} colleges. Remove
            down to two colleges to switch to a chart.
          </p>
        )}
      </div>

      {!tooManyForCharts && !linePossible && effectiveChart !== "table" && (
        <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] leading-4 text-amber-800">
          <span className="font-bold">Line chart not available:</span> {lineReason}
        </p>
      )}
      {!tooManyForCharts && !piePossible && effectiveChart !== "table" && (
        <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] leading-4 text-amber-800">
          <span className="font-bold">Pie chart not available:</span> {pieReason}
        </p>
      )}

      <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/40 p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] text-slate-500">
            {effectiveChart === "table"
              ? "Colleges are rows and attributes are columns — scroll sideways to see every attribute."
              : effectiveChart === "pie"
                ? "Diverse / non-male seats vs the rest of the intake, with exact numbers and shares."
                : effectiveMetrics.length > 1
                  ? "Common 0–100 scale; hover or tap for exact numbers."
                  : effectiveChart === "line"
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
