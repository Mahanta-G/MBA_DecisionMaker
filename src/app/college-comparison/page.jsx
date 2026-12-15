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
import InstituteSelectors from "@/components/comparison/InstituteSelectors";
import RoiComparisonPanel from "@/components/comparison/RoiComparisonPanel";
import CustomComparisonPanel from "@/components/comparison/CustomComparisonPanel";
import { randomInstituteSets } from "@/utils/comparison";
import {
  displayText,
  formatCurrency,
  formatInteger,
  formatLpa,
  formatPercent,
  toFiniteNumber,
} from "@/utils/format";
import { latestAvgStipend } from "@/utils/predictionTable";

const TABS = [
  { id: "overview", label: "Overview Comparison" },
  { id: "placement", label: "ROI Comparison" },
  { id: "custom", label: "Custom Checks" },
];

const MAX_COMPARISONS = 4;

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

function ComparisonTable({ colleges, rows }) {
  if (colleges.length < 2) {
    return (
      <EmptyState
        icon="⌕"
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

function panelGridClass(count) {
  if (count <= 1) return "grid grid-cols-1 gap-4";
  if (count === 2) return "grid grid-cols-1 gap-4 lg:grid-cols-2";
  if (count === 3) return "grid grid-cols-1 gap-4 lg:grid-cols-3";
  return "grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4";
}

export default function CollegeComparison() {
  const { data, loading, error } = useInstituteData();
  const { profile } = useStudentProfile();
  const [activeTab, setActiveTab] = useState("overview");

  const [overviewSeed, setOverviewSeed] = useState(11);
  const [overviewActive, setOverviewActive] = useState(0);
  const [overviewCustom, setOverviewCustom] = useState([]);
  const [overviewPickerOpen, setOverviewPickerOpen] = useState(false);

  const [placementPanels, setPlacementPanels] = useState([
    { id: 1, seed: 23 },
  ]);
  const [customPanels, setCustomPanels] = useState([{ id: 1, seed: 37 }]);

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

  const activeOverviewIds = overviewCustom.length
    ? overviewCustom
    : overviewSets[overviewActive] ?? [];

  const collegesForIds = (ids) =>
    ids.map((id) => instituteById.get(String(id))).filter(Boolean);

  const overviewColleges = collegesForIds(activeOverviewIds);
  const overviewSetColleges = overviewSets.map((ids) => collegesForIds(ids));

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
            percentage={prediction.requiredGdPiPercentage}
          />
        ) : (
          "N/A"
        );
      },
    },
  ];

  const shuffleOverview = () => {
    setOverviewCustom([]);
    setOverviewPickerOpen(false);
    setOverviewSeed((seed) => seed + 1);
    setOverviewActive(0);
  };

  const addPlacementPanel = () => {
    setPlacementPanels((previous) => {
      if (previous.length >= MAX_COMPARISONS) return previous;
      const id = Math.max(...previous.map((panel) => panel.id), 0) + 1;
      return [...previous, { id, seed: 23 + id * 53 }];
    });
  };

  const addCustomPanel = () => {
    setCustomPanels((previous) => {
      if (previous.length >= MAX_COMPARISONS) return previous;
      const id = Math.max(...previous.map((panel) => panel.id), 0) + 1;
      return [...previous, { id, seed: 37 + id * 53 }];
    });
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
            icon="∅"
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
                  ROI comparison
                </p>
                <h2 className="mt-1 text-2xl font-black tracking-[-0.03em] text-slate-950">
                  ROI, placement &amp; stipend trends
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Compare placement percentages, average stipends, median stipends, and ROI
                  signals across four years. Add up to four comparisons side by side.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill tone="indigo">
                  {placementPanels.length}/{MAX_COMPARISONS} comparisons
                </StatusPill>
                <button
                  type="button"
                  onClick={addPlacementPanel}
                  disabled={placementPanels.length >= MAX_COMPARISONS}
                  className="btn-primary disabled:cursor-not-allowed disabled:opacity-60"
                  title={
                    placementPanels.length >= MAX_COMPARISONS
                      ? "Max 4 comparisons"
                      : "Add another ROI comparison"
                  }
                >
                  Add Comparison
                </button>
                {placementPanels.length >= MAX_COMPARISONS && (
                  <span className="text-[10px] font-bold text-amber-700">
                    Max 4 comparisons
                  </span>
                )}
              </div>
            </div>

            <div className={panelGridClass(placementPanels.length)}>
              {placementPanels.map((panel, index) => (
                <RoiComparisonPanel
                  key={panel.id}
                  institutes={data.institutes}
                  instituteById={instituteById}
                  predictionById={predictionById}
                  seed={panel.seed}
                  index={index}
                  canRemove={placementPanels.length > 1}
                  onRemove={() =>
                    setPlacementPanels((previous) =>
                      previous.filter((item) => item.id !== panel.id),
                    )
                  }
                />
              ))}
            </div>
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
                  Choose institutes, a metric, and a compatible chart type. Add up to four
                  custom comparisons side by side.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill tone="indigo">
                  {customPanels.length}/{MAX_COMPARISONS} comparisons
                </StatusPill>
                <button
                  type="button"
                  onClick={addCustomPanel}
                  disabled={customPanels.length >= MAX_COMPARISONS}
                  className="btn-primary disabled:cursor-not-allowed disabled:opacity-60"
                  title={
                    customPanels.length >= MAX_COMPARISONS
                      ? "Max 4 comparisons"
                      : "Add another custom comparison"
                  }
                >
                  Add Comparison
                </button>
                {customPanels.length >= MAX_COMPARISONS && (
                  <span className="text-[10px] font-bold text-amber-700">
                    Max 4 comparisons
                  </span>
                )}
              </div>
            </div>

            <div className={panelGridClass(customPanels.length)}>
              {customPanels.map((panel, index) => (
                <CustomComparisonPanel
                  key={panel.id}
                  institutes={data.institutes}
                  instituteById={instituteById}
                  predictionById={predictionById}
                  seed={panel.seed}
                  index={index}
                  canRemove={customPanels.length > 1}
                  onRemove={() =>
                    setCustomPanels((previous) =>
                      previous.filter((item) => item.id !== panel.id),
                    )
                  }
                />
              ))}
            </div>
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
