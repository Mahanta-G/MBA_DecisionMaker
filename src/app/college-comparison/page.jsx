"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useInstituteData } from "@/hooks/useInstituteData";
import { useStudentProfile } from "@/hooks/useStudentProfile";
import { rankInstitutesForStudent } from "@/utils/predictorEngine";
import {
  Card,
  ChanceBadge,
  DifficultyBadge,
  EmptyState,
  InlineAlert,
  PageHeader,
  Skeleton,
  StatusPill,
} from "@/components/ui";
import ComparisonChart from "@/components/comparison/ComparisonChart";
import MultiAttributeChart from "@/components/comparison/MultiAttributeChart";
import PieChart from "@/components/comparison/PieChart";
import RoiBadge from "@/components/comparison/RoiBadge";
import SingleValueChart from "@/components/comparison/SingleValueChart";
import InstituteSelectors from "@/components/comparison/InstituteSelectors";
import {
  COMPARISON_METRICS,
  COMPARISON_TABLE_METRICS,
  COMPARISON_YEARS,
  intakeDiversitySlices,
  metricValue,
  randomInstituteIds,
  randomInstituteSets,
  roiForInstitute,
} from "@/utils/comparison";
import {
  displayText,
  formatCurrency,
  formatInteger,
  formatLpa,
  formatNumber,
  formatPercent,
  toFiniteNumber,
} from "@/utils/format";
import { latestAvgStipend } from "@/utils/predictionTable";

const TABS = [
  { id: "overview", label: "Overview Comparison" },
  { id: "placement", label: "Placement Differences" },
  { id: "custom", label: "Custom Checks" },
];

const PLACEMENT_METRICS = [
  "placement_trend",
  "avg_stipend_trend",
  "median_stipend_trend",
];

function TabButton({ active, children, onClick }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
        active
          ? "bg-slate-900 text-white shadow-sm"
          : "border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700"
      }`}
    >
      {children}
    </button>
  );
}

function SegmentedButton({ active, disabled, title, children, onClick }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      title={title}
      onClick={onClick}
      className={`rounded-lg px-3 py-2 text-[11px] font-bold transition ${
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

function ComparisonTable({ colleges, rows }) {
  if (colleges.length < 2) {
    return (
      <EmptyState
        icon="⇄"
        title="Select at least two institutes"
        description="Use the institute selectors to build a comparison. The table updates as soon as two or more institutes are selected."
      />
    );
  }

  return (
    <Card className="overflow-hidden">
      <div className="max-h-[68vh] overflow-auto thin-scrollbar">
        <table className="w-full min-w-[820px] border-collapse text-left text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 top-0 z-30 min-w-44 border-b border-r border-slate-200 bg-slate-50 px-4 py-4 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">
                Metric
              </th>
              {colleges.map((institute) => (
                <th
                  key={institute.institute_id}
                  className="sticky top-0 z-20 min-w-52 border-b border-slate-200 bg-slate-50 px-4 py-4 align-top"
                >
                  <p className="text-sm font-black tracking-[-0.02em] text-slate-900">
                    {displayText(institute.institute_name)}
                  </p>
                  <p className="mt-1 text-[10px] font-semibold text-slate-500">
                    {displayText(institute.tier)} · {displayText(institute.location)}
                  </p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row.label} className="group">
                <th className="sticky left-0 z-10 border-r border-slate-100 bg-white px-4 py-3 text-left text-[11px] font-bold text-slate-500 group-hover:bg-slate-50">
                  {row.label}
                </th>
                {colleges.map((institute) => (
                  <td
                    key={institute.institute_id}
                    className="px-4 py-3 text-xs text-slate-700 group-hover:bg-slate-50/60"
                  >
                    {row.render(institute)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-[11px] leading-5 text-slate-500">
        Fees are shown in INR. Stipends are reported in lakhs per annum (LPA). Missing source
        fields render as N/A.
      </div>
    </Card>
  );
}

function OverviewSetCard({ index, colleges, active, onUse, predictionById }) {
  const placementValues = colleges
    .map((institute) => toFiniteNumber(institute.placement_percentage_2025))
    .filter((value) => value !== null);
  const stipendValues = colleges
    .map((institute) => latestAvgStipend(institute))
    .filter((value) => value !== null);
  const avgPlacement =
    placementValues.length > 0
      ? placementValues.reduce((total, value) => total + value, 0) /
        placementValues.length
      : null;
  const avgStipend =
    stipendValues.length > 0
      ? stipendValues.reduce((total, value) => total + value, 0) /
        stipendValues.length
      : null;

  return (
    <Card
      className={`flex flex-col p-4 transition ${
        active ? "border-indigo-300 ring-2 ring-indigo-100" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">
            Random set {index + 1}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {colleges.length} institutes · Placement 2025 avg{" "}
            {formatPercent(avgPlacement, 0)} · Avg stipend {formatLpa(avgStipend)}
          </p>
        </div>
        {active && <StatusPill tone="indigo">Active</StatusPill>}
      </div>
      <div className="mt-3 space-y-2">
        {colleges.map((institute) => {
          const prediction = predictionById.get(String(institute.institute_id));
          return (
            <div
              key={institute.institute_id}
              className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/60 px-2.5 py-2"
            >
              <div className="min-w-0">
                <p className="truncate text-[11px] font-bold text-slate-800">
                  {displayText(institute.institute_name)}
                </p>
                <p className="text-[9px] text-slate-400">
                  {displayText(institute.tier)} · {displayText(institute.location)}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[10px] font-bold text-slate-700">
                  {formatPercent(institute.placement_percentage_2025, 0)}
                </p>
                <p className="text-[9px] text-slate-400">
                  {prediction ? `${prediction.chancePercentage}% call` : "N/A"}
                </p>
              </div>
            </div>
          );
        })}
      </div>
      <button
        type="button"
        onClick={onUse}
        className="mt-4 flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600 hover:border-indigo-200 hover:text-indigo-700"
      >
        Use this comparison
        <span aria-hidden="true">→</span>
      </button>
    </Card>
  );
}

function MultiAttributeComparisonTable({
  colleges,
  predictionById,
  metricKeys,
}) {
  if (colleges.length < 2 || metricKeys.length === 0) {
    return (
      <EmptyState
        icon="▦"
        title="Build a multi-college, multi-attribute table"
        description="Select at least two institutes and one or more attributes. This Table view supports multiple colleges and multiple attributes together."
      />
    );
  }

  const rows = [];
  metricKeys.forEach((key) => {
    if (key === "roi") {
      rows.push({
        key,
        label: "ROI (latest stipend ÷ fees)",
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
          const prediction = predictionById.get(
            String(institute.institute_id),
          );
          return prediction ? (
            <DifficultyBadge
              tier={prediction.difficultyTier}
              status={prediction.gdpiStatus}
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
          render: (institute) =>
            config.format(institute[`${config.key}_${year}`]),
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
    <div className="overflow-x-auto rounded-xl border border-slate-200 thin-scrollbar">
      <table className="w-full min-w-[720px] text-left text-xs">
        <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
          <tr>
            <th className="sticky left-0 z-10 min-w-52 border-r border-slate-200 bg-slate-50 px-3 py-2">
              Attribute
            </th>
            {colleges.map((institute) => (
              <th
                key={institute.institute_id}
                className="min-w-44 px-3 py-2 text-left"
              >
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
  );
}

function ChartArea({ showRoi, institutes, children }) {
  return (
    <div className="relative mt-4">
      {showRoi && (
        <div className="mb-2 flex justify-end">
          <RoiBadge institutes={institutes} className="w-full max-w-xs" />
        </div>
      )}
      {children}
    </div>
  );
}

export default function CollegeComparison() {
  const { data, loading, error } = useInstituteData();
  const { profile } = useStudentProfile();
  const [activeTab, setActiveTab] = useState("overview");

  const [overviewSeed, setOverviewSeed] = useState(11);
  const [overviewActive, setOverviewActive] = useState(0);
  const [overviewCustom, setOverviewCustom] = useState([]);
  const [overviewPickerOpen, setOverviewPickerOpen] = useState(false);

  const [placementSeed, setPlacementSeed] = useState(23);
  const [placementSelection, setPlacementSelection] = useState([]);
  const [placementMetrics, setPlacementMetrics] = useState(["placement_trend"]);
  const [placementChart, setPlacementChart] = useState("bar");

  const [customSeed, setCustomSeed] = useState(37);
  const [customSelection, setCustomSelection] = useState([]);
  const [customMetrics, setCustomMetrics] = useState(["fees"]);
  const [customChart, setCustomChart] = useState("bar");
  const [multiInstituteMetric, setMultiInstituteMetric] = useState("fees");

  const predictions = useMemo(
    () => rankInstitutesForStudent(profile, data),
    [profile, data],
  );
  const predictionById = useMemo(
    () =>
      new Map(
        predictions.map((result) => [String(result.institute?.institute_id), result]),
      ),
    [predictions],
  );
  const instituteById = useMemo(
    () =>
      new Map(
        data.institutes.map((institute) => [
          String(institute.institute_id),
          institute,
        ]),
      ),
    [data.institutes],
  );

  const overviewSets = useMemo(
    () => randomInstituteSets(data.institutes, 3, 3, overviewSeed),
    [data.institutes, overviewSeed],
  );
  const randomPlacementIds = useMemo(
    () => randomInstituteIds(data.institutes, 3, placementSeed),
    [data.institutes, placementSeed],
  );
  const randomCustomIds = useMemo(
    () => randomInstituteIds(data.institutes, 3, customSeed),
    [data.institutes, customSeed],
  );

  const placementIds = placementSelection.length
    ? placementSelection
    : randomPlacementIds;
  const customIds = customSelection.length ? customSelection : randomCustomIds;
  const activeOverviewIds = overviewCustom.length
    ? overviewCustom
    : overviewSets[overviewActive] ?? [];

  const collegesForIds = (ids) =>
    ids.map((id) => instituteById.get(String(id))).filter(Boolean);

  const overviewColleges = collegesForIds(activeOverviewIds);
  const placementColleges = collegesForIds(placementIds);
  const customColleges = collegesForIds(customIds);
  const overviewSetColleges = overviewSets.map((ids) => collegesForIds(ids));

  const placementSingleInstitute = placementColleges.length === 1;
  const effectivePlacementMetrics = placementSingleInstitute
    ? placementMetrics.length
      ? placementMetrics
      : ["placement_trend"]
    : placementMetrics.length
      ? placementMetrics.slice(0, 1)
      : ["placement_trend"];
  const placementMetricConfigs = effectivePlacementMetrics.map(
    (key) => COMPARISON_METRICS[key],
  );
  const placementMetricConfig = placementMetricConfigs[0];

  const customSingleInstitute = customColleges.length === 1;
  const customChartableSelected = customMetrics.filter(
    (key) => COMPARISON_METRICS[key],
  );
  const customTableSelected = customMetrics.filter(
    (key) => COMPARISON_TABLE_METRICS[key],
  );
  const chartableForCharts = customSingleInstitute
    ? customChartableSelected.length
      ? customChartableSelected
      : ["fees"]
    : [COMPARISON_METRICS[multiInstituteMetric] ? multiInstituteMetric : "fees"];

  const effectiveCustomMetrics =
    customChart === "table"
      ? customTableSelected.length
        ? customTableSelected
        : ["fees"]
      : chartableForCharts;
  const customMetricConfigs = effectiveCustomMetrics.map(
    (key) => COMPARISON_TABLE_METRICS[key] ?? COMPARISON_METRICS[key],
  );
  const customMetricConfig = customMetricConfigs[0];
  const chartMetricConfig = COMPARISON_METRICS[chartableForCharts[0]];
  const linePossible =
    chartableForCharts.length > 1 ||
    Boolean(chartMetricConfig?.supportsLine);
  const piePossible =
    customSingleInstitute &&
    chartableForCharts.length === 1 &&
    chartableForCharts[0] === "intake_diversity";
  const pieReason = !customSingleInstitute
    ? "Pie charts show one institute's intake composition. Select a single institute."
    : chartableForCharts.length !== 1
      ? "Pie charts show one part-to-whole metric at a time. Select only Intake diversity."
      : "Pie is only available for the Intake diversity composition metric.";
  const lineReason =
    chartableForCharts.length > 1
      ? ""
      : chartMetricConfig?.reason ||
        "Line chart is not available for this metric.";
  const ROI_METRICS = new Set([
    "fees",
    "placement_trend",
    "avg_stipend_trend",
    "median_stipend_trend",
  ]);
  const placementShowRoi = placementChart !== "pie";
  const customShowRoi =
    customChart !== "pie" &&
    customChart !== "table" &&
    effectiveCustomMetrics.some((key) => ROI_METRICS.has(key));

  const shuffleOverview = () => {
    setOverviewCustom([]);
    setOverviewPickerOpen(false);
    setOverviewSeed((seed) => seed + 1);
    setOverviewActive(0);
  };

  const shufflePlacement = () => {
    setPlacementSelection([]);
    setPlacementSeed((seed) => seed + 1);
    setPlacementMetrics((metrics) => metrics.slice(0, 1));
  };

  const shuffleCustom = () => {
    setCustomSelection([]);
    setCustomSeed((seed) => seed + 1);
    setCustomChart((chart) => (chart === "pie" ? "bar" : chart));
  };

  const togglePlacementMetric = (key) => {
    if (!placementSingleInstitute) {
      setPlacementMetrics([key]);
      return;
    }
    setPlacementMetrics((metrics) => {
      const next = metrics.includes(key)
        ? metrics.filter((metric) => metric !== key)
        : [...metrics, key];
      return next.length ? next : metrics;
    });
  };

  const updatePlacementSelection = (ids) => {
    setPlacementSelection(ids);
    if (ids.length >= 2) {
      setPlacementMetrics((metrics) => metrics.slice(0, 1));
    }
  };

  const changeCustomSingleMetric = (key) => {
    setMultiInstituteMetric(key);
    if (customChart === "line" && !COMPARISON_METRICS[key]?.supportsLine) {
      setCustomChart("bar");
    }
    if (customChart === "pie") setCustomChart("bar");
  };

  const toggleCustomMetric = (key) => {
    if (customChart === "table") {
      setCustomMetrics((metrics) => {
        const next = metrics.includes(key)
          ? metrics.filter((metric) => metric !== key)
          : [...metrics, key];
        return next.length ? next : metrics;
      });
      return;
    }

    if (!customSingleInstitute) {
      changeCustomSingleMetric(key);
      return;
    }

    setCustomMetrics((metrics) => {
      const next = metrics.includes(key)
        ? metrics.filter((metric) => metric !== key)
        : [...metrics, key];
      if (!next.length) return metrics;
      const chartable = next.filter((metric) => COMPARISON_METRICS[metric]);
      const nextLinePossible =
        chartable.length > 1 ||
        Boolean(COMPARISON_METRICS[chartable[0]]?.supportsLine);
      const nextPiePossible =
        chartable.length === 1 && chartable[0] === "intake_diversity";
      if (customChart === "line" && !nextLinePossible) setCustomChart("bar");
      if (customChart === "pie" && !nextPiePossible) setCustomChart("bar");
      return next;
    });
  };

  const updateCustomSelection = (ids) => {
    setCustomSelection(ids);
    if (customChart === "table") return;

    const nextChartable =
      ids.length === 1
        ? customChartableSelected.length
          ? customChartableSelected
          : ["fees"]
        : [COMPARISON_METRICS[multiInstituteMetric] ? multiInstituteMetric : "fees"];
    const nextLinePossible =
      nextChartable.length > 1 ||
      Boolean(COMPARISON_METRICS[nextChartable[0]]?.supportsLine);
    const nextPiePossible =
      ids.length === 1 &&
      nextChartable.length === 1 &&
      nextChartable[0] === "intake_diversity";

    if (customChart === "line" && !nextLinePossible) setCustomChart("bar");
    if (customChart === "pie" && !nextPiePossible) setCustomChart("bar");
  };

  const overviewRows = [
    { label: "Tier", render: (institute) => displayText(institute.tier) },
    { label: "Location", render: (institute) => displayText(institute.location) },
    { label: "Fees", render: (institute) => formatCurrency(institute.fees) },
    { label: "Intake", render: (institute) => formatInteger(institute.intake) },
    {
      label: "Intake diversity",
      render: (institute) => formatPercent(institute.intake_diversity, 1),
    },
    {
      label: "Placement 2025",
      render: (institute) => formatPercent(institute.placement_percentage_2025, 1),
    },
    {
      label: "Avg placement",
      render: (institute) => formatLpa(latestAvgStipend(institute)),
    },
    {
      label: "Median stipend 2025",
      render: (institute) => formatLpa(institute.median_stipend_2025),
    },
    {
      label: "Call chance",
      render: (institute) => {
        const prediction = predictionById.get(String(institute.institute_id));
        return prediction ? (
          <ChanceBadge
            tier={prediction.chanceTier}
            percentage={prediction.chancePercentage}
          />
        ) : (
          "N/A"
        );
      },
    },
    {
      label: "Difficulty",
      render: (institute) => {
        const prediction = predictionById.get(String(institute.institute_id));
        return prediction ? (
          <DifficultyBadge
            tier={prediction.difficultyTier}
            status={prediction.gdpiStatus}
          />
        ) : (
          "N/A"
        );
      },
    },
  ];

  const primaryCustomMetric = effectiveCustomMetrics[0];
  const customPrediction = customColleges[0]
    ? predictionById.get(String(customColleges[0].institute_id))
    : null;
  const pieData = customColleges[0]
    ? intakeDiversitySlices(customColleges[0])
    : null;
  const customChartItems = customColleges.map((institute) => {
    const prediction = predictionById.get(String(institute.institute_id));
    return {
      id: institute.institute_id,
      name: displayText(institute.institute_name),
      value: metricValue(institute, prediction, primaryCustomMetric),
    };
  });

  const renderChart = () => {
    if (customChart === "table") {
      return (
        <MultiAttributeComparisonTable
          colleges={customColleges}
          predictionById={predictionById}
          metricKeys={effectiveCustomMetrics}
        />
      );
    }

    if (customChart === "pie") {
      if (!piePossible || !pieData) {
        return (
          <InlineAlert tone="warning" title="Pie chart not possible">
            {pieData ? pieReason : "No intake diversity data is available for this institute."}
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

    if (effectiveCustomMetrics.length > 1) {
      return (
        <MultiAttributeChart
          institute={customColleges[0]}
          prediction={customPrediction}
          metricKeys={effectiveCustomMetrics}
          metrics={COMPARISON_METRICS}
          chartType={customChart === "line" ? "line" : "bar"}
        />
      );
    }

    if (customChart === "line" && !linePossible) {
      return (
        <InlineAlert tone="warning" title="Chart combination not possible">
          {lineReason}
        </InlineAlert>
      );
    }

    if (customMetricConfig.kind === "multi") {
      return (
        <ComparisonChart
          colleges={customColleges}
          metricKey={customMetricConfig.key}
          metricLabel={customMetricConfig.label}
          formatValue={customMetricConfig.format}
          isPercent={customMetricConfig.isPercent}
          unit={customMetricConfig.unit}
          chartType={customChart === "line" ? "line" : "bar"}
        />
      );
    }

    return (
      <SingleValueChart
        items={customChartItems}
        metricLabel={customMetricConfig.label}
        formatValue={customMetricConfig.format}
        unit={customMetricConfig.unit}
      />
    );
  };

  return (
    <main className="min-h-screen pb-16">
      <PageHeader
        eyebrow="College comparison"
        title="Compare programmes from every angle"
        description="Start with a ready-made random comparison, explore four-year placement and stipend trends, or build a custom metric chart with compatibility checks."
        actions={
          <>
            <Link href="/college-prediction" className="btn-secondary">
              Prediction explorer
            </Link>
            <Link href="/" className="btn-primary">
              Update profile
            </Link>
          </>
        }
      >
        <div
          className="mt-6 flex gap-2 overflow-x-auto pb-1 thin-scrollbar"
          role="tablist"
          aria-label="Comparison modes"
        >
          {TABS.map((tab) => (
            <TabButton
              key={tab.id}
              active={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </TabButton>
          ))}
        </div>
      </PageHeader>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {error && (
          <InlineAlert tone="error" title="Institute data unavailable" className="mb-5">
            {error}
          </InlineAlert>
        )}

        {loading ? (
          <div className="grid gap-4 lg:grid-cols-3">
            <Skeleton className="h-56 w-full rounded-2xl" />
            <Skeleton className="h-56 w-full rounded-2xl" />
            <Skeleton className="h-56 w-full rounded-2xl" />
          </div>
        ) : data.institutes.length === 0 ? (
          <EmptyState
            icon="◎"
            title="No institutes available"
            description="The institute dataset is empty or could not be loaded."
          />
        ) : activeTab === "overview" ? (
          <section className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">
                  Ready-made comparisons
                </p>
                <h2 className="mt-1 text-2xl font-black tracking-[-0.03em] text-slate-950">
                  Random comparison sets
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Three sample groups are preloaded so you can start exploring immediately.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={shuffleOverview} className="btn-primary">
                  Shuffle sets
                </button>
                <button
                  type="button"
                  onClick={() => setOverviewPickerOpen((open) => !open)}
                  className="btn-secondary"
                >
                  {overviewPickerOpen ? "Close institute picker" : "Change institutes"}
                </button>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              {overviewSetColleges.map((colleges, index) => (
                <OverviewSetCard
                  key={`${overviewSeed}-${index}`}
                  index={index}
                  colleges={colleges}
                  active={!overviewCustom.length && overviewActive === index}
                  onUse={() => {
                    setOverviewActive(index);
                    setOverviewCustom([]);
                    setOverviewPickerOpen(false);
                  }}
                  predictionById={predictionById}
                />
              ))}
            </div>

            {overviewPickerOpen && (
              <Card className="p-4">
                <InstituteSelectors
                  institutes={data.institutes}
                  selected={
                    overviewCustom.length ? overviewCustom : activeOverviewIds
                  }
                  onChange={setOverviewCustom}
                  label="Change the active comparison"
                />
                {overviewCustom.length > 0 && overviewCustom.length < 2 && (
                  <p className="mt-2 text-xs font-semibold text-amber-700">
                    Select at least two institutes to build a detailed comparison.
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setOverviewPickerOpen(false)}
                    className="btn-primary"
                  >
                    Use selected institutes
                  </button>
                  <button
                    type="button"
                    onClick={() => setOverviewCustom([])}
                    className="btn-secondary"
                  >
                    Back to random set
                  </button>
                </div>
              </Card>
            )}

            <div>
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-600">
                    Detailed comparison
                  </p>
                  <h3 className="mt-1 text-xl font-black tracking-[-0.025em] text-slate-950">
                    {overviewCustom.length
                      ? "Your selected institutes"
                      : `Random set ${overviewActive + 1}`}
                  </h3>
                </div>
                <StatusPill tone="indigo">
                  {overviewColleges.length} institutes
                </StatusPill>
              </div>
              <ComparisonTable colleges={overviewColleges} rows={overviewRows} />
            </div>
          </section>
        ) : activeTab === "placement" ? (
          <section className="space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">
                  Placement differences
                </p>
                <h2 className="mt-1 text-2xl font-black tracking-[-0.03em] text-slate-950">
                  2022–2025 trends
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Compare placement percentages, average stipends, and median stipends across
                  four years.
                </p>
              </div>
              <button type="button" onClick={shufflePlacement} className="btn-primary">
                Shuffle institutes
              </button>
            </div>

            <Card className="p-4">
              <InstituteSelectors
                institutes={data.institutes}
                selected={placementIds}
                onChange={updatePlacementSelection}
                label="Comparison institutes"
              />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <StatusPill tone={placementSingleInstitute ? "indigo" : "slate"}>
                  {placementSingleInstitute
                    ? "Single-institute mode"
                    : "Multi-institute mode"}
                </StatusPill>
                <p className="text-[11px] leading-5 text-slate-500">
                  {placementColleges.length === 0
                    ? "Select at least one institute."
                    : placementSingleInstitute
                      ? "Select multiple placement or stipend trends to plot them together. Mixed units use a normalized 0–100 index."
                      : "Comparing multiple institutes supports 1 metric at a time; select a single institute to combine multiple metrics at once."}
                </p>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1">
                  {PLACEMENT_METRICS.map((key) => {
                    const metric = COMPARISON_METRICS[key];
                    return (
                      <SegmentedButton
                        key={key}
                        active={effectivePlacementMetrics.includes(key)}
                        onClick={() => togglePlacementMetric(key)}
                      >
                        {metric.shortLabel}
                      </SegmentedButton>
                    );
                  })}
                </div>
                <div className="flex gap-1.5 rounded-xl bg-slate-100 p-1">
                  <SegmentedButton
                    active={placementChart === "bar"}
                    onClick={() => setPlacementChart("bar")}
                  >
                    Bar chart
                  </SegmentedButton>
                  <SegmentedButton
                    active={placementChart === "line"}
                    onClick={() => setPlacementChart("line")}
                  >
                    Line chart
                  </SegmentedButton>
                </div>
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-950">
                    {effectivePlacementMetrics.length > 1
                      ? "Placement & stipend profile"
                      : `${placementMetricConfig?.label ?? "Placement"} by year`}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {effectivePlacementMetrics.length > 1
                      ? "Each metric is normalized to its own maximum; tooltips show exact raw values and units."
                      : "Each line/bar series is labelled by institute name."}
                  </p>
                </div>
                <StatusPill tone="emerald">
                  {placementChart === "line" ? "Line chart" : "Bar chart"}
                </StatusPill>
              </div>
              <ChartArea showRoi={placementShowRoi} institutes={placementColleges}>
                {effectivePlacementMetrics.length > 1 ? (
                  <MultiAttributeChart
                    institute={placementColleges[0]}
                    prediction={
                      placementColleges[0]
                        ? predictionById.get(
                            String(placementColleges[0].institute_id),
                          )
                        : null
                    }
                    metricKeys={effectivePlacementMetrics}
                    metrics={COMPARISON_METRICS}
                    chartType={placementChart}
                  />
                ) : (
                  <ComparisonChart
                    colleges={placementColleges}
                    metricKey={placementMetricConfig.key}
                    metricLabel={placementMetricConfig.label}
                    formatValue={placementMetricConfig.format}
                    isPercent={placementMetricConfig.isPercent}
                    unit={placementMetricConfig.unit}
                    chartType={placementChart}
                  />
                )}
              </ChartArea>
            </Card>
          </section>
        ) : (
          <section className="space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">
                  Custom checks
                </p>
                <h2 className="mt-1 text-2xl font-black tracking-[-0.03em] text-slate-950">
                  Build your own comparison
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Choose institutes, a metric, and a compatible chart type.
                </p>
              </div>
              <button type="button" onClick={shuffleCustom} className="btn-primary">
                Shuffle institutes
              </button>
            </div>

            <Card className="p-4">
              <InstituteSelectors
                institutes={data.institutes}
                selected={customIds}
                onChange={updateCustomSelection}
                label="Comparison institutes"
              />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <StatusPill tone={customSingleInstitute ? "indigo" : "slate"}>
                  {customSingleInstitute
                    ? "Single-institute mode"
                    : "Multi-institute mode"}
                </StatusPill>
                <p className="text-[11px] leading-5 text-slate-500">
                  {customColleges.length === 0
                    ? "Select at least one institute."
                    : customChart === "table"
                      ? "Table view supports multiple colleges and multiple attributes together. Charts still use 1 metric at a time for 2+ institutes."
                      : customSingleInstitute
                        ? "Select multiple attributes to plot them together. Mixed units are normalized to a 0–100 index with raw-value tooltips."
                        : "Comparing multiple institutes supports 1 metric at a time; select a single institute to combine multiple metrics at once."}
                </p>
              </div>
              <div className="mt-4 grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                <div>
                  <span className="field-label">
                    {customChart === "table"
                      ? "Attributes (select multiple)"
                      : customSingleInstitute
                        ? "Metrics (select multiple)"
                        : "Metric (1 at a time)"}
                  </span>
                  {customChart === "table" || customSingleInstitute ? (
                    <div className="mt-1.5 flex max-h-40 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/60 p-2 thin-scrollbar">
                      {Object.entries(
                        customChart === "table"
                          ? COMPARISON_TABLE_METRICS
                          : COMPARISON_METRICS,
                      ).map(([key, metric]) => {
                        const active =
                          customChart === "table"
                            ? customMetrics.includes(key)
                            : effectiveCustomMetrics.includes(key);
                        return (
                          <button
                            key={key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => toggleCustomMetric(key)}
                            className={`rounded-full border px-2.5 py-1.5 text-[10px] font-bold transition ${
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
                      onChange={(event) =>
                        changeCustomSingleMetric(event.target.value)
                      }
                      className="field mt-1.5"
                    >
                      {Object.entries(COMPARISON_METRICS).map(([key, metric]) => (
                        <option key={key} value={key}>
                          {metric.label}
                        </option>
                      ))}
                    </select>
                  )}
                  {customChart !== "table" &&
                    customMetrics.some(
                      (key) => COMPARISON_TABLE_METRICS[key]?.tableOnly,
                    ) && (
                      <p className="mt-2 text-[10px] leading-4 text-slate-400">
                        ROI and Difficulty remain selected for the Table view; charts
                        use chartable metrics only.
                      </p>
                    )}
                </div>
                <div>
                  <span className="field-label">Chart type</span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1">
                    <SegmentedButton
                      active={customChart === "bar"}
                      onClick={() => setCustomChart("bar")}
                    >
                      Bar
                    </SegmentedButton>
                    <SegmentedButton
                      active={customChart === "line"}
                      disabled={!linePossible}
                      title={linePossible ? "Line chart" : `Not possible: ${lineReason}`}
                      onClick={() => setCustomChart("line")}
                    >
                      {linePossible
                        ? chartableForCharts.length > 1
                          ? "Line (normalized)"
                          : "Line"
                        : "Line · Not possible"}
                    </SegmentedButton>
                    <SegmentedButton
                      active={customChart === "pie"}
                      disabled={!piePossible}
                      title={piePossible ? "Pie chart" : `Not possible: ${pieReason}`}
                      onClick={() => setCustomChart("pie")}
                    >
                      {piePossible ? "Pie" : "Pie · Not possible"}
                    </SegmentedButton>
                    <SegmentedButton
                      active={customChart === "table"}
                      onClick={() => setCustomChart("table")}
                    >
                      Table
                    </SegmentedButton>
                  </div>
                </div>
              </div>
              {!linePossible && (
                <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-5 text-amber-800">
                  <span className="font-bold">Line not possible:</span> {lineReason}{" "}
                  Bar, Pie, and Table views are available where compatible.
                </p>
              )}
              {!piePossible && (
                <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-5 text-amber-800">
                  <span className="font-bold">Pie not possible:</span> {pieReason}
                </p>
              )}
            </Card>

            <Card className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-950">
                    {customChart === "table"
                      ? "Multi-attribute comparison table"
                      : customChart === "pie"
                        ? "Intake gender diversity"
                        : effectiveCustomMetrics.length > 1
                          ? "Multi-attribute profile"
                          : customMetricConfig?.label}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {customChart === "table"
                      ? "Multiple colleges × multiple attributes, side by side."
                      : customChart === "pie"
                        ? "Diverse / non-male vs remaining intake, with exact counts and shares."
                        : effectiveCustomMetrics.length > 1
                          ? "Normalized 0–100 index; tooltips show exact raw values and units."
                          : customChart === "line"
                            ? "Multi-year series across the selected institutes."
                            : "Comparison across the selected institutes."}
                  </p>
                </div>
                <StatusPill
                  tone={customChart === "line" ? "emerald" : "indigo"}
                >
                  {customChart === "line"
                    ? "Line chart"
                    : customChart === "table"
                      ? "Table"
                      : customChart === "pie"
                        ? "Pie chart"
                        : "Bar chart"}
                </StatusPill>
              </div>
              <ChartArea showRoi={customShowRoi} institutes={customColleges}>
                {renderChart()}
              </ChartArea>
            </Card>
          </section>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
          <p className="text-xs text-slate-500">
            Need the weighted PI/CS breakdown for a single institute?
          </p>
          <Link href="/college-prediction" className="text-xs font-bold text-indigo-700">
            Open the prediction explorer →
          </Link>
        </div>
      </div>
    </main>
  );
}
