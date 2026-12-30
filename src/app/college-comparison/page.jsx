"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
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
import TableScrollHint, {
  useHorizontalOverflow,
} from "@/components/TableScrollHint";
import MethodologyNotice from "@/components/MethodologyNotice";
import InstituteSelectors from "@/components/comparison/InstituteSelectors";
import RoiComparisonPanel from "@/components/comparison/RoiComparisonPanel";
import CustomComparisonPanel from "@/components/comparison/CustomComparisonPanel";
import { ArrowRightIcon, CompassIcon, SearchIcon } from "@/components/icons";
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
  { id: "overview", label: "Overview" },
  { id: "placement", label: "Placement & stipend" },
  { id: "custom", label: "Custom compare" },
];

const MAX_COMPARISONS = 4;

function TabButton({ id, controls, active, children, onClick }) {
  return (
    <button
      id={id}
      type="button"
      role="tab"
      aria-selected={active}
      aria-controls={controls}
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
  const { scrollRef, overflowing } = useHorizontalOverflow();

  if (colleges.length < 2) {
    return (
      <EmptyState
        icon={<SearchIcon className="h-6 w-6" />}
        title="Choose at least two colleges"
        description="Pick two or more colleges from the selectors above and the table will update right away."
      />
    );
  }

  return (
    <Card className="overflow-hidden">
      <TableScrollHint show={overflowing}>
        Swipe or scroll left or right to compare attributes across colleges
      </TableScrollHint>
      <div
        ref={scrollRef}
        className="max-h-[68vh] overflow-auto thin-scrollbar"
        role="region"
        aria-label="Selected colleges comparison table"
        tabIndex={0}
      >
        <table className="w-full min-w-[900px] border-collapse text-left text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 top-0 z-30 min-w-56 border-b border-r border-slate-200 bg-slate-50 px-4 py-4 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">
                College
              </th>
              {rows.map((row) => (
                <th
                  key={row.label}
                  className="sticky top-0 z-20 min-w-[136px] border-b border-slate-200 bg-slate-50 px-4 py-4 align-bottom text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500"
                >
                  {row.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {colleges.map((institute) => (
              <tr key={institute.institute_id} className="group">
                <th
                  scope="row"
                  className="sticky left-0 z-10 border-r border-slate-100 bg-white px-4 py-3 text-left align-top group-hover:bg-slate-50"
                >
                  <p className="text-sm font-black tracking-[-0.02em] text-slate-900">
                    {displayText(institute.institute_name)}
                  </p>
                  <p className="mt-1 text-[10px] font-semibold text-slate-500">
                    {displayText(institute.tier)} · {displayText(institute.location)}
                  </p>
                </th>
                {rows.map((row) => (
                  <td
                    key={row.label}
                    className="px-4 py-3 align-top text-xs text-slate-700 group-hover:bg-slate-50/60"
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
        Fees are in INR. Stipends are in lakhs per year (LPA). Missing values show as
        N/A.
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
            Sample set {index + 1}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {colleges.length} colleges · 2025 placement avg{" "}
            {formatPercent(avgPlacement, 0)} · Avg stipend {formatLpa(avgStipend)}
          </p>
        </div>
        {active && <StatusPill tone="indigo">Showing</StatusPill>}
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
                  {prediction ? `${prediction.chancePercentage}% call chance` : "N/A"}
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
        Compare these colleges
        <ArrowRightIcon className="h-3.5 w-3.5" />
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
  const overviewPanelRef = useRef(null);
  const overviewComparisonRef = useRef(null);
  const hasCustomOverview = overviewCustom.length > 0;
  const showSampleSets = !overviewPickerOpen && !hasCustomOverview;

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

  const scrollOverviewTo = (ref) => {
    window.requestAnimationFrame(() =>
      window.requestAnimationFrame(() => {
        const reduceMotion = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        ref.current?.scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
          block: "start",
        });
      }),
    );
  };

  const finishChoosing = () => {
    setOverviewPickerOpen(false);
    if (hasCustomOverview) scrollOverviewTo(overviewComparisonRef);
  };

  const resetOverviewToSamples = () => {
    setOverviewCustom([]);
    setOverviewPickerOpen(false);
    scrollOverviewTo(overviewPanelRef);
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
        title="Compare B-schools side by side"
        description="Start with a ready-made set of colleges, compare placement and stipend trends across years, or build your own comparison in a few clicks."
        actions={
          <Link href="/" className="btn-primary">
            Update my details
          </Link>
        }
      >
        <div
          className="mt-5 -mx-2 flex gap-2 overflow-x-auto p-2 thin-scrollbar"
          role="tablist"
          aria-label="Comparison tabs"
        >
          {TABS.map((tab) => (
            <TabButton
              key={tab.id}
              id={`comparison-tab-${tab.id}`}
              controls={`comparison-panel-${tab.id}`}
              active={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </TabButton>
          ))}
        </div>
      </PageHeader>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <MethodologyNotice compact className="mb-5" />
        {error && (
          <InlineAlert tone="error" title="College data unavailable" className="mb-5">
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
            icon={<CompassIcon className="h-6 w-6" />}
            title="No college data yet"
            description="College data is empty or could not be loaded right now."
          />
        ) : activeTab === "overview" ? (
          <section
            key="overview"
            ref={overviewPanelRef}
            id="comparison-panel-overview"
            role="tabpanel"
            aria-labelledby="comparison-tab-overview"
            tabIndex={0}
            className="reveal-up space-y-6 outline-none"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-2xl font-black tracking-[-0.03em] text-slate-950">
                  {overviewPickerOpen
                    ? "Choose colleges to compare"
                    : hasCustomOverview
                      ? "Your comparison"
                      : "Sample comparison sets"}
                </h2>
                <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                  {overviewPickerOpen
                    ? "Pick as many colleges as you like below. The comparison table updates as you choose."
                    : hasCustomOverview
                      ? "Comparing only the colleges you picked. Change them anytime or switch back to sample sets."
                      : "Three ready-made groups so you can start comparing right away."}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {showSampleSets && (
                  <button
                    type="button"
                    onClick={shuffleOverview}
                    className="btn-primary"
                  >
                    Try other sets
                  </button>
                )}
                {overviewPickerOpen ? (
                  <button
                    type="button"
                    onClick={() => setOverviewPickerOpen(false)}
                    aria-expanded={true}
                    aria-controls="overview-picker"
                    className="btn-primary"
                  >
                    Done choosing
                  </button>
                ) : hasCustomOverview ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setOverviewPickerOpen(true)}
                      aria-expanded={false}
                      aria-controls="overview-picker"
                      className="btn-primary"
                    >
                      Change colleges
                    </button>
                    <button
                      type="button"
                      onClick={resetOverviewToSamples}
                      className="btn-secondary"
                    >
                      Back to sample sets
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setOverviewPickerOpen(true)}
                    aria-expanded={false}
                    aria-controls="overview-picker"
                    className="btn-secondary"
                  >
                    Choose colleges
                  </button>
                )}
              </div>
            </div>

            {overviewPickerOpen && (
              <Card id="overview-picker" className="reveal-up p-4">
                <InstituteSelectors
                  institutes={data.institutes}
                  selected={
                    overviewCustom.length ? overviewCustom : activeOverviewIds
                  }
                  onChange={setOverviewCustom}
                  min={2}
                  label="Choose colleges to compare"
                />
                {overviewCustom.length > 0 && overviewCustom.length < 2 && (
                  <p className="mt-2 text-xs font-semibold text-amber-700">
                    Pick at least two colleges to see a detailed comparison.
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={finishChoosing}
                    className="btn-primary"
                  >
                    Use these colleges
                  </button>
                  <button
                    type="button"
                    onClick={resetOverviewToSamples}
                    className="btn-secondary"
                  >
                    Back to sample sets
                  </button>
                </div>
              </Card>
            )}

            {showSampleSets && (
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
            )}

            <div ref={overviewComparisonRef}>
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <h3 className="text-xl font-black tracking-[-0.025em] text-slate-950">
                  {hasCustomOverview
                    ? overviewPickerOpen
                      ? "Live comparison"
                      : "Selected colleges"
                    : `Sample set ${overviewActive + 1}`}
                </h3>
                <StatusPill tone="indigo">
                  {overviewColleges.length} colleges
                </StatusPill>
              </div>
              <ComparisonTable colleges={overviewColleges} rows={overviewRows} />
            </div>
          </section>
        ) : activeTab === "placement" ? (
          <section
            key="placement"
            id="comparison-panel-placement"
            role="tabpanel"
            aria-labelledby="comparison-tab-placement"
            tabIndex={0}
            className="reveal-up space-y-5 outline-none"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-2xl font-black tracking-[-0.03em] text-slate-950">
                  Placement, stipend &amp; return on investment
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Compare placement rates, average and median stipends, and return on
                  investment across four years. You can place up to four comparisons
                  side by side.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill tone="indigo">
                  {placementPanels.length}/{MAX_COMPARISONS} shown
                </StatusPill>
                <button
                  type="button"
                  onClick={addPlacementPanel}
                  disabled={placementPanels.length >= MAX_COMPARISONS}
                  className="btn-primary disabled:cursor-not-allowed disabled:opacity-60"
                  title={
                    placementPanels.length >= MAX_COMPARISONS
                      ? "You can add up to 4 comparisons"
                      : "Add another comparison"
                  }
                >
                  Add another
                </button>
                {placementPanels.length >= MAX_COMPARISONS && (
                  <span className="text-[10px] font-bold text-amber-700">
                    Up to 4 side by side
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
          <section
            key="custom"
            id="comparison-panel-custom"
            role="tabpanel"
            aria-labelledby="comparison-tab-custom"
            tabIndex={0}
            className="reveal-up space-y-5 outline-none"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-2xl font-black tracking-[-0.03em] text-slate-950">
                  Build your own comparison
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Pick as many colleges as you like and filter the attributes you want.
                  One or two colleges can use charts; three or more switch to the
                  comparison table automatically. You can place up to four comparisons
                  side by side.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill tone="indigo">
                  {customPanels.length}/{MAX_COMPARISONS} shown
                </StatusPill>
                <button
                  type="button"
                  onClick={addCustomPanel}
                  disabled={customPanels.length >= MAX_COMPARISONS}
                  className="btn-primary disabled:cursor-not-allowed disabled:opacity-60"
                  title={
                    customPanels.length >= MAX_COMPARISONS
                      ? "You can add up to 4 comparisons"
                      : "Add another comparison"
                  }
                >
                  Add another
                </button>
                {customPanels.length >= MAX_COMPARISONS && (
                  <span className="text-[10px] font-bold text-amber-700">
                    Up to 4 side by side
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
            Want the full score breakdown for one college?
          </p>
          <Link href="/college-prediction" className="-mx-1 -my-2 inline-flex items-center gap-1.5 px-1 py-2 text-xs font-bold text-indigo-700">
            Open the full college list
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </main>
  );
}
