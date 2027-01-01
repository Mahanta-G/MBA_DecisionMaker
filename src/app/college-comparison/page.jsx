"use client";

import Link from "next/link";
import { useCallback, useMemo, useRef, useState } from "react";
import { useInstituteData } from "@/hooks/useInstituteData";
import { useStudentProfile } from "@/hooks/useStudentProfile";
import { rankInstitutesForStudent } from "@/utils/predictorEngine";
import {
  EmptyState,
  InlineAlert,
  PageHeader,
  Skeleton,
  StatusPill,
} from "@/components/ui";
import MethodologyNotice from "@/components/MethodologyNotice";
import ComparisonDataTable from "@/components/comparison/ComparisonDataTable";
import ComparisonGuideDialog from "@/components/comparison/ComparisonGuideDialog";
import RoiComparisonPanel from "@/components/comparison/RoiComparisonPanel";
import CustomComparisonPanel from "@/components/comparison/CustomComparisonPanel";
import ContributionCallout from "@/components/ContributionCallout";
import {
  ArrowRightIcon,
  CompassIcon,
  SlidersIcon,
} from "@/components/icons";
import {
  COMPARISON_TABLE_METRIC_KEYS,
  randomInstituteIds,
} from "@/utils/comparison";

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
      className={`min-h-11 shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
        active
          ? "bg-slate-900 text-white shadow-sm"
          : "border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700"
      }`}
    >
      {children}
    </button>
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
  const { profile, user } = useStudentProfile();
  const [activeTab, setActiveTab] = useState("overview");
  const [overviewSeed, setOverviewSeed] = useState(11);
  const [guideOpen, setGuideOpen] = useState(false);
  const guideButtonRef = useRef(null);
  const closeGuide = useCallback(() => setGuideOpen(false), []);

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
        predictions.map((result) => [
          String(result.institute?.institute_id),
          result,
        ]),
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
  const sampleOverviewColleges = useMemo(
    () =>
      randomInstituteIds(data.institutes, 3, overviewSeed)
        .map((id) => instituteById.get(String(id)))
        .filter(Boolean),
    [data.institutes, instituteById, overviewSeed],
  );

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
        description="Compare fees, placement, stipend, cutoffs, and call chances across all colleges, explore year-by-year trends, or build your own comparison table."
        actions={
          <Link href="/" className="btn-primary">
            Update my details
          </Link>
        }
      >
        <section
          aria-label="Comparison tools"
          className="mt-6 rounded-2xl border border-indigo-200/80 bg-indigo-50/50 p-3 shadow-[0_14px_34px_-26px_rgba(12,107,99,0.5)] sm:p-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-indigo-200 bg-white text-[color:var(--ring)]">
                <SlidersIcon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-black tracking-[-0.01em] text-slate-950">
                  Comparison tools
                </p>
                <p className="text-[11px] leading-4 text-slate-500">
                  Switch views, compare attributes, or build your own table.
                </p>
              </div>
            </div>
            <button
              ref={guideButtonRef}
              type="button"
              onClick={() => setGuideOpen(true)}
              aria-label="How to compare colleges"
              title="How to compare colleges"
              aria-haspopup="dialog"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-indigo-200 bg-white text-base font-black text-indigo-700 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50"
            >
              ?
            </button>
          </div>
          <div
            className="mt-3 flex gap-2 overflow-x-auto rounded-xl border border-slate-200/80 bg-white p-1.5 thin-scrollbar"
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
        </section>
      </PageHeader>

      <ComparisonGuideDialog
        open={guideOpen}
        onClose={closeGuide}
        returnFocusRef={guideButtonRef}
      />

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
            id="comparison-panel-overview"
            role="tabpanel"
            aria-labelledby="comparison-tab-overview"
            tabIndex={0}
            className="reveal-up space-y-6 outline-none"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-2xl font-black tracking-[-0.03em] text-slate-950">
                  All colleges at a glance
                </h2>
                <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">
                  Fees, seats, placements, stipends, cutoffs, call chances, and
                  difficulty for every college. Multi-year figures stay grouped in
                  one column per attribute.
                </p>
              </div>
              <StatusPill tone="indigo">
                {data.institutes.length} colleges
              </StatusPill>
            </div>

            <ComparisonDataTable
              colleges={data.institutes}
              predictionById={predictionById}
              metricKeys={COMPARISON_TABLE_METRIC_KEYS}
              ariaLabel="Complete college comparison table"
              hint="Swipe or scroll left or right to compare all colleges and attributes"
              maxHeightClass="max-h-[76vh]"
              minWidthClass="min-w-[980px]"
            />
            <p className="text-[11px] leading-5 text-slate-500">
              Fees are in INR. Stipends are in lakhs per year (LPA). Multi-year
              attributes show 2022–2025 values together in one cell. Missing values
              show as N/A.
            </p>

            <div className="space-y-3 border-t border-slate-200 pt-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h3 className="text-xl font-black tracking-[-0.025em] text-slate-950">
                    Sample comparison
                  </h3>
                  <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                    One small ready-made group so you can see a short side-by-side
                    comparison.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill tone="indigo">
                    {sampleOverviewColleges.length} colleges
                  </StatusPill>
                  <button
                    type="button"
                    onClick={() => setOverviewSeed((seed) => seed + 1)}
                    className="btn-secondary"
                  >
                    Try other colleges
                  </button>
                </div>
              </div>
              <ComparisonDataTable
                colleges={sampleOverviewColleges}
                predictionById={predictionById}
                metricKeys={COMPARISON_TABLE_METRIC_KEYS}
                ariaLabel="Sample comparison table"
                hint="Swipe or scroll left or right to compare this sample group"
                maxHeightClass="max-h-[60vh]"
                minWidthClass="min-w-[980px]"
              />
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
                  canAddComparison={placementPanels.length < MAX_COMPARISONS}
                  onAddComparison={addPlacementPanel}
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
                  Pick as many colleges as you like and filter the attributes you
                  want. One or two colleges can use charts; three or more switch to
                  the comparison table automatically. You can place up to four
                  comparisons side by side.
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

        <ContributionCallout signedIn={Boolean(user)} className="mt-6" />

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
          <p className="text-xs text-slate-500">
            Want the full score breakdown for one college?
          </p>
          <Link
            href="/college-prediction"
            className="-mx-1 -my-2 inline-flex items-center gap-1.5 px-1 py-2 text-xs font-bold text-indigo-700"
          >
            Open the full college list
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </main>
  );
}
