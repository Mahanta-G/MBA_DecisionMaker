"use client";

import { useMemo, useState } from "react";
import { Card, EmptyState, InlineAlert, StatusPill } from "@/components/ui";
import InstituteSelectors from "@/components/comparison/InstituteSelectors";
import ComparisonChart from "@/components/comparison/ComparisonChart";
import MultiAttributeChart from "@/components/comparison/MultiAttributeChart";
import RoiBadge from "@/components/comparison/RoiBadge";
import {
  COMPARISON_METRICS,
  randomInstituteIds,
} from "@/utils/comparison";

const ROI_METRICS = [
  "placement_trend",
  "avg_stipend_trend",
  "median_stipend_trend",
];

function SegmentedButton({ active, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex min-h-8 min-w-11 items-center justify-center rounded-lg px-3 py-1.5 text-[10px] font-bold transition ${
        active
          ? "bg-indigo-600 text-white shadow-sm"
          : "bg-white text-slate-600 hover:text-indigo-700"
      }`}
    >
      {children}
    </button>
  );
}

export default function RoiComparisonPanel({
  institutes = [],
  instituteById,
  predictionById,
  seed = 23,
  index = 0,
  canRemove = false,
  onRemove,
  canAddComparison = false,
  onAddComparison = null,
}) {
  const [seedState, setSeedState] = useState(seed);
  const [selection, setSelection] = useState(null);
  const [metrics, setMetrics] = useState(["placement_trend"]);
  const [chart, setChart] = useState("bar");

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
  const effectiveMetrics = singleInstitute
    ? metrics.length
      ? metrics
      : ["placement_trend"]
    : metrics.length
      ? metrics.slice(0, 1)
      : ["placement_trend"];
  const metricConfigs = effectiveMetrics.map((key) => COMPARISON_METRICS[key]);
  const metricConfig = metricConfigs[0];

  const shuffle = () => {
    setSelection(null);
    setSeedState((value) => value + 1);
    setMetrics((current) => current.slice(0, 1));
  };

  const toggleMetric = (key) => {
    if (!singleInstitute) {
      setMetrics([key]);
      return;
    }
    setMetrics((current) => {
      const next = current.includes(key)
        ? current.filter((metric) => metric !== key)
        : [...current, key];
      return next.length ? next : current;
    });
  };

  const updateSelection = (nextIds) => {
    setSelection(nextIds);
    if (nextIds.length >= 2) {
      setMetrics((current) => current.slice(0, 1));
    }
  };

  return (
    <Card className="flex min-w-0 flex-col p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">
            Placement & return on investment {index + 1}
          </p>
          <h3 className="mt-1 text-base font-black tracking-[-0.02em] text-slate-950">
            {effectiveMetrics.length > 1
              ? "Placement & stipend snapshot"
              : `${metricConfig?.label ?? "Placement"} by year`}
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          <StatusPill tone="emerald">
            {chart === "line" ? "Line" : "Bar"}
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
        />
      </div>

      {colleges.length === 0 ? (
        <EmptyState
          className="mt-3"
          title="Select colleges to compare"
          description="Search or pick at least one college above to start comparing placement and stipend trends."
          action={
            <button
              type="button"
              onClick={shuffle}
              className="btn-secondary min-h-9"
            >
              Try other colleges
            </button>
          }
        />
      ) : (
        <>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <StatusPill tone={singleInstitute ? "indigo" : "slate"}>
          {singleInstitute ? "One college selected" : "Several colleges selected"}
        </StatusPill>
        <p className="text-[10px] leading-4 text-slate-500">
          {singleInstitute
            ? "You can combine several metrics here. When units differ, they are shown on a common 0–100 scale."
            : "Compare one metric at a time for two or more colleges. Choose a single college to combine metrics."}
        </p>
      </div>

      {colleges.length > 4 && (
        <InlineAlert
          tone="info"
          title="Too many colleges for one chart?"
          className="mt-3"
        >
          <p>
            Comparing {colleges.length} colleges in one bar or line chart can be
            hard to read. Add another comparison panel and split them into smaller
            groups for easier visibility.
          </p>
          {canAddComparison && onAddComparison ? (
            <button
              type="button"
              onClick={onAddComparison}
              className="btn-secondary mt-2 min-h-9 px-3 py-1.5 text-[11px]"
            >
              Add another comparison
            </button>
          ) : (
            <p className="mt-2 text-[11px]">
              You already have the maximum of four comparison panels. Remove or
              reuse one to split these colleges.
            </p>
          )}
        </InlineAlert>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
          {ROI_METRICS.map((key) => {
            const metric = COMPARISON_METRICS[key];
            return (
              <SegmentedButton
                key={key}
                active={effectiveMetrics.includes(key)}
                onClick={() => toggleMetric(key)}
              >
                {metric.shortLabel}
              </SegmentedButton>
            );
          })}
        </div>
        <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
          <SegmentedButton
            active={chart === "bar"}
            onClick={() => setChart("bar")}
          >
            Bar
          </SegmentedButton>
          <SegmentedButton
            active={chart === "line"}
            onClick={() => setChart("line")}
          >
            Line
          </SegmentedButton>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/40 p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] text-slate-500">
            {effectiveMetrics.length > 1
              ? "Each metric is scaled to its own highest value. Hover or tap for exact numbers."
              : "Each bar or line is labelled with the college name."}
          </p>
          <button
            type="button"
            onClick={shuffle}
            className="inline-flex min-h-8 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-bold text-slate-600 hover:border-indigo-200 hover:text-indigo-700"
          >
            Try other colleges
          </button>
        </div>

        {chart !== "pie" && (
          <div className="mb-2 flex justify-end">
            <RoiBadge institutes={colleges} className="w-full max-w-xs" />
          </div>
        )}

        {effectiveMetrics.length > 1 ? (
          <MultiAttributeChart
            institute={colleges[0]}
            prediction={
              colleges[0]
                ? predictionById?.get(String(colleges[0].institute_id))
                : null
            }
            metricKeys={effectiveMetrics}
            metrics={COMPARISON_METRICS}
            chartType={chart}
          />
        ) : (
          <ComparisonChart
            colleges={colleges}
            metricKey={metricConfig.key}
            metricLabel={metricConfig.label}
            formatValue={metricConfig.format}
            isPercent={metricConfig.isPercent}
            unit={metricConfig.unit}
            chartType={chart}
          />
        )}
      </div>
        </>
      )}
    </Card>
  );
}
