"use client";

import Link from "next/link";
import { Fragment, useMemo, useState } from "react";
import { useInstituteData } from "@/hooks/useInstituteData";
import { hasProfileData, useStudentProfile } from "@/hooks/useStudentProfile";
import { useWhatIfProfile } from "@/hooks/useWhatIfProfile";
import { rankInstitutesForStudent } from "@/utils/predictorEngine";
import {
  Card,
  ChanceBadge,
  DifficultyBadge,
  EmptyState,
  InlineAlert,
  PageHeader,
  SkeletonTable,
  StatusPill,
} from "@/components/ui";
import ScoreBreakdown from "@/components/ScoreBreakdown";
import WhatIfPanel from "@/components/WhatIfPanel";
import SortableHeader from "@/components/SortableHeader";
import {
  latestAvgStipend,
  sortPredictionsByColumn,
} from "@/utils/predictionTable";
import {
  displayText,
  formatCurrency,
  formatLpa,
  formatNumber,
  formatPercent,
  piCallLabel,
  piCallScore,
} from "@/utils/format";

const COLUMN_OPTIONS = [
  { key: "chance", label: "Chance" },
  { key: "sectionals", label: "Sectionals" },
  { key: "piCall", label: "Pre-PI score / cutoff" },
  { key: "gdpi", label: "Required GD/PI score" },
  { key: "difficulty", label: "Difficulty tier" },
  { key: "fees", label: "Fees" },
  { key: "placement", label: "Avg placement" },
  { key: "csCutoff", label: "Composite cutoff" },
];

const DEFAULT_VISIBLE_COLUMNS = COLUMN_OPTIONS.map((option) => option.key);

function Filter({ label, value, options, onChange }) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="field mt-1.5"
      >
        {options.map((option) => {
          const value = option?.value ?? option;
          const label = option?.label ?? option;
          return (
            <option key={value} value={value}>
              {label}
            </option>
          );
        })}
      </select>
    </label>
  );
}

export default function CollegePrediction() {
  const { profile, setProfile } = useStudentProfile();
  const { data, loading, error } = useInstituteData();
  const [search, setSearch] = useState("");
  const [tier, setTier] = useState("All");
  const [location, setLocation] = useState("All");
  const [eligibility, setEligibility] = useState("All");
  const [chance, setChance] = useState("All");
  const [sortConfig, setSortConfig] = useState(null);
  const [visibleColumns, setVisibleColumns] = useState(DEFAULT_VISIBLE_COLUMNS);
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const whatIf = useWhatIfProfile(profile);
  const activeProfile = whatIf.dirty ? whatIf.simulatedProfile : profile;

  const results = useMemo(
    () => rankInstitutesForStudent(activeProfile, data),
    [activeProfile, data],
  );
  const tiers = useMemo(
    () => ["All", ...new Set(data.institutes.map((item) => item.tier).filter(Boolean))],
    [data.institutes],
  );
  const locations = useMemo(
    () => [
      "All",
      ...new Set(data.institutes.map((item) => item.location).filter(Boolean)),
    ],
    [data.institutes],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return results.filter((item) => {
      const matchesSearch =
        !query ||
        [item.institute?.institute_name, item.institute?.location, item.institute?.tier]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));
      const matchesEligibility =
        eligibility === "All" ||
        (eligibility === "Eligible for call" && item.eligibleForCall) ||
        (eligibility === "Not eligible" && !item.eligibleForCall) ||
        (eligibility === "Sectionals cleared" && item.clearedSectionals) ||
        (eligibility === "Sectionals unmet" && !item.clearedSectionals);
      return (
        matchesSearch &&
        (tier === "All" || item.institute?.tier === tier) &&
        (location === "All" || item.institute?.location === location) &&
        matchesEligibility &&
        (chance === "All" || item.chanceTier === chance)
      );
    });
  }, [results, search, tier, location, eligibility, chance]);

  const displayedResults = useMemo(
    () =>
      sortConfig
        ? sortPredictionsByColumn(
            filtered,
            sortConfig.key,
            sortConfig.direction,
          )
        : filtered,
    [filtered, sortConfig],
  );

  const handleSort = (key) => {
    setSortConfig((previous) =>
      previous?.key === key
        ? {
            key,
            direction: previous.direction === "asc" ? "desc" : "asc",
          }
        : { key, direction: "asc" },
    );
  };

  const activeColumnKeys = COLUMN_OPTIONS.filter((option) =>
    visibleColumns.includes(option.key),
  ).map((option) => option.key);

  const toggleColumn = (key) => {
    const isVisible = visibleColumns.includes(key);
    if (isVisible && visibleColumns.length === 1) return;
    const next = isVisible
      ? visibleColumns.filter((column) => column !== key)
      : [...visibleColumns, key];
    setVisibleColumns(next);
    if (isVisible && sortConfig?.key === key) setSortConfig(null);
  };

  const columnConfigs = {
    chance: {
      label: "Chance",
      sortKey: "chance",
      render: (item) => (
        <>
          <ChanceBadge
            tier={item.chanceTier}
            percentage={item.chancePercentage}
          />
          <p
            className={`mt-1.5 text-[11px] font-semibold ${
              item.eligibleForCall ? "text-emerald-700" : "text-rose-600"
            }`}
          >
            {item.eligibleForCall ? "Eligible" : "Not eligible"}
          </p>
        </>
      ),
    },
    sectionals: {
      label: "Sectionals",
      sortKey: "sectionals",
      render: (item) => (
        <>
          <StatusPill tone={item.clearedSectionals ? "emerald" : "rose"}>
            {item.clearedSectionals ? "Cleared" : "Unmet"}
          </StatusPill>
          {!item.clearedSectionals && (
            <p className="mt-1.5 max-w-44 text-[10px] leading-4 text-slate-500">
              {item.unmetCriteria?.slice(0, 2).join(" · ")}
            </p>
          )}
        </>
      ),
    },
    piCall: {
      label: "Pre-PI score / cutoff",
      sortKey: "piCall",
      render: (item) => (
        <>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            {piCallLabel(item)}
          </p>
          <p className="font-bold text-slate-800">
            {formatNumber(piCallScore(item), 1)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Cutoff {formatNumber(item.targetPiCutoff, 1)}
          </p>
          <p className="mt-0.5 text-[10px] uppercase tracking-wider text-slate-400">
            {displayText(item.targetPiCutoffType, "N/A")}
          </p>
        </>
      ),
    },
    gdpi: {
      label: "Required GD/PI score",
      sortKey: "gdpi",
      render: (item) => (
        <>
          {item.requiredGdPiPercentage === null ? (
            <span className="text-slate-400">{item.gdpiStatus || "N/A"}</span>
          ) : (
            <>
              <p className="font-bold text-slate-800">
                {formatPercent(item.requiredGdPiPercentage, 1)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                +{formatNumber(item.requiredGdPiPoints, 2)} pts
              </p>
            </>
          )}
          <p className="mt-1.5 text-[10px] text-slate-400">
            Pre-CS {formatNumber(item.calculatedCsScore, 2)} / target{" "}
            {formatNumber(item.targetCsCutoff, 2)}
          </p>
        </>
      ),
    },
    difficulty: {
      label: "Difficulty tier",
      sortKey: "difficulty",
      render: (item) => (
        <>
          <DifficultyBadge
            tier={item.difficultyTier}
            status={item.gdpiStatus}
          />
          <p className="mt-1.5 max-w-36 text-[10px] leading-4 text-slate-500">
            {item.unreachable ? "Unreachable" : item.gdpiStatus}
          </p>
        </>
      ),
    },
    fees: {
      label: "Fees",
      sortKey: "fees",
      render: (item) => (
        <p className="font-semibold text-slate-800">
          {formatCurrency(item.institute?.fees)}
        </p>
      ),
    },
    placement: {
      label: "Avg placement",
      sortKey: "placement",
      render: (item) => (
        <>
          <p className="font-semibold text-slate-800">
            {formatLpa(latestAvgStipend(item.institute))}
          </p>
          <p className="mt-0.5 text-[10px] text-slate-400">Latest available</p>
        </>
      ),
    },
    csCutoff: {
      label: "Composite cutoff",
      sortKey: "csCutoff",
      render: (item) => (
        <>
          <p className="font-semibold text-slate-800">
            {formatNumber(item.targetCsCutoff, 2)}
          </p>
          <p className="mt-0.5 text-[10px] text-slate-400">Final composite</p>
        </>
      ),
    },
  };

  const reset = () => {
    setSearch("");
    setTier("All");
    setLocation("All");
    setEligibility("All");
    setChance("All");
  };

  return (
    <main className="min-h-screen pb-16">
      <PageHeader
        eyebrow="Prediction explorer"
        title="Every institute, one comparison surface"
        description="Filter the full B-school universe by tier, location, sectionals, and call chance. Open any row to inspect the exact weighted components behind the prediction."
        actions={
          <>
            <Link href="/" className="btn-secondary">
              Update profile
            </Link>
            <Link href="/home" className="btn-primary">
              Dashboard
            </Link>
          </>
        }
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {!hasProfileData(activeProfile) && (
          <InlineAlert tone="warning" title="Your profile is empty" className="mb-5">
            Percentile and marks inputs are needed for a meaningful call chance.{" "}
            <Link href="/" className="font-bold underline">
              Complete the predictor form
            </Link>{" "}
            or use the simulation panel below.
          </InlineAlert>
        )}
        {error && (
          <InlineAlert tone="error" title="Institute data unavailable" className="mb-5">
            {error}
          </InlineAlert>
        )}

        <Card className="p-4">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <label className="block lg:col-span-2">
              <span className="field-label">Search</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Institute, city, or tier…"
                className="field mt-1.5"
              />
            </label>
            <Filter label="Tier" value={tier} options={tiers} onChange={setTier} />
            <Filter
              label="Location"
              value={location}
              options={locations}
              onChange={setLocation}
            />
            <Filter
              label="Eligibility"
              value={eligibility}
              options={[
                "All",
                "Eligible for call",
                "Not eligible",
                "Sectionals cleared",
                "Sectionals unmet",
              ]}
              onChange={setEligibility}
            />
            <Filter
              label="Chance"
              value={chance}
              options={["All", "High", "Moderate", "Reach", "Ineligible"]}
              onChange={setChance}
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs text-slate-500">
                <span className="font-bold text-slate-800">{filtered.length}</span> of{" "}
                {results.length} institutes
              </p>
              {whatIf.dirty && <StatusPill tone="amber">Simulation active</StatusPill>}
            </div>
            <button type="button" onClick={reset} className="btn-ghost">
              Reset filters
            </button>
          </div>
        </Card>

        <WhatIfPanel
          simulatedProfile={whatIf.simulatedProfile}
          dirty={whatIf.dirty}
          onChange={whatIf.update}
          onReset={whatIf.reset}
          onApply={() => {
            setProfile(whatIf.simulatedProfile);
            whatIf.reset();
          }}
          className="mt-4"
        />

        {!loading && filtered.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              Click a column header to sort ascending or descending.
            </p>
            <div className="relative">
              <button
                type="button"
                onClick={() => setColumnsOpen((open) => !open)}
                aria-expanded={columnsOpen}
                aria-haspopup="dialog"
                className="btn-secondary"
              >
                Columns ({visibleColumns.length})
              </button>
              {columnsOpen && (
                <div
                  role="dialog"
                  aria-label="Choose prediction table columns"
                  className="absolute right-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-3 shadow-xl"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                      Visible columns
                    </p>
                    <button
                      type="button"
                      onClick={() => setColumnsOpen(false)}
                      className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800"
                    >
                      Done
                    </button>
                  </div>
                  <label className="mt-3 flex items-center gap-2 rounded-lg bg-slate-50 px-2 py-1.5 text-xs font-semibold text-slate-500">
                    <input type="checkbox" checked disabled className="accent-indigo-600" />
                    Institute name (pinned)
                  </label>
                  <div className="mt-1 space-y-1">
                    {COLUMN_OPTIONS.map((option) => (
                      <label
                        key={option.key}
                        className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
                      >
                        <input
                          type="checkbox"
                          checked={visibleColumns.includes(option.key)}
                          onChange={() => toggleColumn(option.key)}
                          className="accent-indigo-600"
                        />
                        {option.label}
                      </label>
                    ))}
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                    <button
                      type="button"
                      onClick={() => setVisibleColumns(DEFAULT_VISIBLE_COLUMNS)}
                      className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800"
                    >
                      Show all columns
                    </button>
                    <span className="text-[10px] text-slate-400">
                      At least one stays visible
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="mt-3">
          {loading ? (
            <SkeletonTable rows={8} columns={activeColumnKeys.length + 2} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon="⌕"
              title="No institutes match these filters"
              description="Try widening the tier, location, or eligibility filters."
              action={
                <button type="button" onClick={reset} className="btn-primary">
                  Reset filters
                </button>
              }
            />
          ) : (
            <Card className="overflow-hidden">
              <div className="max-h-[76vh] overflow-auto thin-scrollbar">
                <table className="w-full min-w-[1200px] text-left text-sm">
                  <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50/95 text-[10px] uppercase tracking-[0.12em] text-slate-500 backdrop-blur">
                    <tr>
                      <SortableHeader
                        label="Institute"
                        sortKey="institute"
                        sortConfig={sortConfig}
                        onSort={handleSort}
                        className="px-5 py-3.5"
                      />
                      {activeColumnKeys.map((key) => (
                        <SortableHeader
                          key={key}
                          label={columnConfigs[key].label}
                          sortKey={columnConfigs[key].sortKey}
                          sortConfig={sortConfig}
                          onSort={handleSort}
                          className="px-5 py-3.5"
                        />
                      ))}
                      <th className="px-5 py-3.5 font-bold">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {displayedResults.map((item) => {
                      const id = String(item.institute?.institute_id);
                      const isOpen = expandedId === id;
                      return (
                        <Fragment key={id}>
                          <tr className="align-top transition hover:bg-slate-50/70">
                            <td className="px-5 py-4">
                              <p className="font-bold text-slate-900">
                                {displayText(item.institute?.institute_name)}
                              </p>
                              <p className="mt-1 text-[11px] text-slate-500">
                                {displayText(item.institute?.tier)} ·{" "}
                                {displayText(item.institute?.location)}
                              </p>
                            </td>
                            {activeColumnKeys.map((key) => (
                              <td key={key} className="px-5 py-4">
                                {columnConfigs[key].render(item)}
                              </td>
                            ))}
                            <td className="px-5 py-4">
                              <button
                                type="button"
                                onClick={() => setExpandedId(isOpen ? null : id)}
                                className="btn-ghost whitespace-nowrap"
                                aria-expanded={isOpen}
                                aria-controls={`breakdown-${id}`}
                              >
                                {isOpen ? "Hide" : "Breakdown"}
                              </button>
                            </td>
                          </tr>
                          {isOpen && (
                            <tr id={`breakdown-${id}`} className="bg-slate-50/70">
                              <td
                                colSpan={activeColumnKeys.length + 2}
                                className="px-5 py-5"
                              >
                                <ScoreBreakdown result={item} />
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-[11px] leading-5 text-slate-500">
                PI and CS composite cutoffs of 1 or less are treated as a 0–1 institute scale
                and normalized to 100 for comparison. Fees are in INR; avg placement uses the most
                recent non-null average stipend from 2025 back to 2022. Waitlist insight remains
                available inside each breakdown.
              </div>
            </Card>
          )}
        </div>
      </div>
    </main>
  );
}
