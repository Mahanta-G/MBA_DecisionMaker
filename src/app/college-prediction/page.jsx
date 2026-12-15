"use client";

import Link from "next/link";
import {
  Fragment,
  startTransition,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useInstituteData } from "@/hooks/useInstituteData";
import { usePredictionMode } from "@/hooks/usePredictionMode";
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
import TargetScoreBreakdown from "@/components/TargetScoreBreakdown";
import TargetCatCell from "@/components/TargetCatCell";
import TargetSectionalsCell from "@/components/TargetSectionalsCell";
import PredictionModeSelect from "@/components/PredictionModeSelect";
import WhatIfPanel from "@/components/WhatIfPanel";
import SortableHeader from "@/components/SortableHeader";
import {
  latestAvgStipend,
  roiRatioForInstitute,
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
  toFiniteNumber,
} from "@/utils/format";

const ACTUAL_COLUMN_OPTIONS = [
  { key: "chance", label: "Chance" },
  { key: "sectionals", label: "Sectionals" },
  { key: "piCall", label: "Pre-PI score / cutoff" },
  { key: "gdpi", label: "Required GD/PI score" },
  { key: "csCutoff", label: "Composite Score Cutoff" },
  { key: "difficulty", label: "Difficulty tier" },
  { key: "roi", label: "ROI" },
  { key: "fees", label: "Fees" },
  { key: "placement", label: "Avg placement" },
];

const DEFAULT_ACTUAL_VISIBLE_COLUMNS = ACTUAL_COLUMN_OPTIONS.map(
  (option) => option.key,
);

const TARGET_COLUMN_OPTIONS = [
  { key: "targetCat", label: "Target CAT" },
  { key: "callCutoff", label: "Call cutoff" },
  { key: "targetSectionals", label: "Sectional minimums" },
  { key: "fees", label: "Fees" },
  { key: "placement", label: "Avg placement" },
];

const DEFAULT_TARGET_VISIBLE_COLUMNS = TARGET_COLUMN_OPTIONS.map(
  (option) => option.key,
);

const TARGET_BANDS = [
  "All",
  "Very Easy",
  "Easy",
  "Moderate",
  "Hard",
  "Stretch/High target",
  "Impossible",
];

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

function matchesPredictionFilters(item, filters) {
  const { query, tier, location, eligibility, chance, isTarget, targetBand } =
    filters;
  const matchesSearch =
    !query ||
    [item.institute?.institute_name, item.institute?.location, item.institute?.tier]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  const matchesEligibility =
    isTarget ||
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
    (isTarget
      ? targetBand === "All" || item.targetFlag === targetBand
      : chance === "All" || item.chanceTier === chance)
  );
}

function PredictionResultsCard({
  id,
  eyebrow,
  title,
  description,
  badgeText,
  badgeTone = "indigo",
  open,
  onToggle,
  rows,
  emptyMessage = "No institutes match these filters.",
  activeColumnKeys,
  columnConfigs,
  sortConfig,
  onSort,
  expandedId,
  user,
  authLoading,
  isTarget,
  onBreakdownToggle,
  footerNote,
}) {
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          {eyebrow && (
            <p
              className={`text-[10px] font-bold uppercase tracking-[0.18em] ${
                badgeTone === "rose" ? "text-rose-600" : "text-indigo-600"
              }`}
            >
              {eyebrow}
            </p>
          )}
          <h2
            id={`${id}-heading`}
            className={`text-xl font-black tracking-[-0.025em] text-slate-950 ${
              eyebrow ? "mt-1" : ""
            }`}
          >
            {title}
          </h2>
          {description && (
            <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-500">
              {description}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {badgeText && <StatusPill tone={badgeTone}>{badgeText}</StatusPill>}
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            aria-controls={`${id}-panel`}
            aria-label={`${open ? "Collapse" : "Expand"} ${title}`}
            className="btn-secondary whitespace-nowrap"
          >
            {open ? "Collapse" : "Expand"}
            <span
              aria-hidden="true"
              className={`inline-block text-[10px] transition-transform ${
                open ? "rotate-180" : ""
              }`}
            >
              ▾
            </span>
          </button>
        </div>
      </div>
      {open && (
        <div id={`${id}-panel`}>
          {rows.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-500">
              {emptyMessage}
            </p>
          ) : (
            <>
              <div className="max-h-[76vh] overflow-auto thin-scrollbar">
                <table className="w-full min-w-[1200px] text-left text-sm">
                  <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50/95 text-[10px] uppercase tracking-[0.12em] text-slate-500 backdrop-blur">
                    <tr>
                      <SortableHeader
                        label="Institute"
                        sortKey="institute"
                        sortConfig={sortConfig}
                        onSort={onSort}
                        className="px-5 py-3.5"
                      />
                      {activeColumnKeys.map((key) => (
                        <SortableHeader
                          key={key}
                          label={columnConfigs[key].label}
                          sortKey={columnConfigs[key].sortKey}
                          sortConfig={sortConfig}
                          onSort={onSort}
                          className="px-5 py-3.5"
                        />
                      ))}
                      <th className="px-5 py-3.5 font-bold">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((item) => {
                      const rowId = String(item.institute?.institute_id);
                      const isOpen = expandedId === rowId && Boolean(user);
                      return (
                        <Fragment key={rowId}>
                          <tr
                            className={`align-top transition ${
                              isOpen ? "bg-indigo-50/70" : "hover:bg-slate-50/70"
                            }`}
                          >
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
                                onClick={() => onBreakdownToggle(item)}
                                disabled={authLoading}
                                title={
                                  authLoading
                                    ? "Checking your session…"
                                    : !user
                                      ? "Login required to view detailed scoring breakdown"
                                      : isOpen
                                        ? "Hide breakdown"
                                        : "Open detailed breakdown"
                                }
                                className="btn-ghost whitespace-nowrap disabled:cursor-wait disabled:opacity-50"
                                aria-expanded={isOpen}
                                aria-controls={`breakdown-${rowId}`}
                              >
                                {authLoading
                                  ? "Checking…"
                                  : isOpen
                                    ? "Hide"
                                    : isTarget
                                      ? "Target details"
                                      : "Breakdown"}
                              </button>
                            </td>
                          </tr>
                          {isOpen && (
                            <tr id={`breakdown-${rowId}`} className="bg-indigo-50/40">
                              <td
                                colSpan={activeColumnKeys.length + 2}
                                className="px-5 py-5"
                              >
                                <div className="rounded-2xl border-2 border-indigo-300 bg-white p-4 shadow-[0_24px_60px_-24px_rgba(79,70,229,0.65)] ring-4 ring-indigo-100/80">
                                  {isTarget ? (
                                    <TargetScoreBreakdown result={item} />
                                  ) : (
                                    <ScoreBreakdown result={item} />
                                  )}
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {footerNote && (
                <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-[11px] leading-5 text-slate-500">
                  {footerNote}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </Card>
  );
}

export default function CollegePrediction() {
  const { profile, setProfile, user, loading: authLoading } = useStudentProfile();
  const { data, loading, error } = useInstituteData();
  const { mode, setMode } = usePredictionMode();
  const isTarget = mode === "target";
  const [search, setSearch] = useState("");
  const [tier, setTier] = useState("All");
  const [location, setLocation] = useState("All");
  const [eligibility, setEligibility] = useState("All");
  const [chance, setChance] = useState("All");
  const [targetBand, setTargetBand] = useState("All");
  const [sortConfig, setSortConfig] = useState(null);
  const [visibleColumns, setVisibleColumns] = useState({
    actual: DEFAULT_ACTUAL_VISIBLE_COLUMNS,
    target: DEFAULT_TARGET_VISIBLE_COLUMNS,
  });
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [loginPrompt, setLoginPrompt] = useState(null);
  const [deepLink, setDeepLink] = useState(null);
  const [eligibleTableOpen, setEligibleTableOpen] = useState(true);
  const [ineligibleTableOpen, setIneligibleTableOpen] = useState(false);
  const deepLinkHandled = useRef(false);
  const whatIf = useWhatIfProfile(profile);
  const activeProfile = whatIf.dirty ? whatIf.simulatedProfile : profile;
  const activeColumnOptions = isTarget
    ? TARGET_COLUMN_OPTIONS
    : ACTUAL_COLUMN_OPTIONS;
  const activeVisibleColumns = visibleColumns[mode];
  const defaultVisibleColumns = isTarget
    ? DEFAULT_TARGET_VISIBLE_COLUMNS
    : DEFAULT_ACTUAL_VISIBLE_COLUMNS;

  const { results, ineligibleResults } = useMemo(() => {
    const ranked = rankInstitutesForStudent(activeProfile, data, { mode });
    const eligible = [];
    const ineligible = [];

    ranked.forEach((item) => {
      const requiredGdpi = toFiniteNumber(item?.requiredGdPiPercentage);
      const chanceIneligible =
        item?.chanceTier === "Ineligible" ||
        item?.eligibleForCall === false ||
        toFiniteNumber(item?.chancePercentage) === 0;
      const isIneligible =
        mode === "target"
          ? item?.target?.feasible === false || item?.targetFlag === "Impossible"
          : Boolean(
              item?.unreachable ||
                item?.gdpiStatus === "Unreachable" ||
                item?.difficultyTier === "Unreachable" ||
                chanceIneligible ||
                (requiredGdpi !== null && requiredGdpi > 100),
            );
      if (isIneligible) ineligible.push(item);
      else eligible.push(item);
    });

    return { results: eligible, ineligibleResults: ineligible };
  }, [activeProfile, data, mode]);

  const ineligibleTableItems = useMemo(
    () =>
      ineligibleResults.map((item) => ({
        ...item,
        eligibleForCall: false,
        chanceTier: "Ineligible",
        chancePercentage: 0,
      })),
    [ineligibleResults],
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

  const changeMode = (nextMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setSortConfig(null);
    setExpandedId(null);
    setColumnsOpen(false);
    setEligibleTableOpen(true);
    setIneligibleTableOpen(false);
    setEligibility("All");
    setChance("All");
    setTargetBand("All");
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const rawId = params.get("instituteId");
    const rawCollege = params.get("college");
    const instituteId = rawId && rawId.trim() ? rawId.trim() : null;
    const college = rawCollege && rawCollege.trim() ? rawCollege.trim() : null;
    if (!instituteId && !college) return;
    startTransition(() => setDeepLink({ instituteId, college }));
  }, []);

  useEffect(() => {
    if (!deepLink || deepLinkHandled.current) return;
    if (loading || authLoading) return;

    const match = [...results, ...ineligibleResults].find((item) => {
      if (deepLink.instituteId) {
        return (
          String(item?.institute?.institute_id ?? "") === deepLink.instituteId
        );
      }
      const name = String(item?.institute?.institute_name ?? "")
        .trim()
        .toLowerCase();
      return name === String(deepLink.college ?? "").trim().toLowerCase();
    });

    deepLinkHandled.current = true;
    if (!match) return;

    const matchId = String(match.institute?.institute_id ?? "");
    if (!matchId) return;
    const matchIsIneligible = ineligibleResults.some(
      (item) => String(item?.institute?.institute_id ?? "") === matchId,
    );

    if (user) {
      startTransition(() => {
        if (matchIsIneligible) setIneligibleTableOpen(true);
        else setEligibleTableOpen(true);
        setExpandedId(matchId);
      });
    } else {
      startTransition(() =>
        setLoginPrompt({
          instituteId: matchId,
          instituteName: displayText(match.institute?.institute_name, "this institute"),
        }),
      );
    }
  }, [deepLink, loading, authLoading, results, ineligibleResults, user]);

  useEffect(() => {
    if (authLoading || !user || !loginPrompt?.instituteId) return;
    const pendingId = String(loginPrompt.instituteId);
    const pendingIsIneligible = ineligibleResults.some(
      (item) => String(item?.institute?.institute_id ?? "") === pendingId,
    );
    startTransition(() => {
      setLoginPrompt(null);
      if (pendingIsIneligible) setIneligibleTableOpen(true);
      else setEligibleTableOpen(true);
      setExpandedId(pendingId);
    });
  }, [authLoading, user, loginPrompt, ineligibleResults]);

  useEffect(() => {
    if (!expandedId) return;
    const target = document.getElementById(`breakdown-${expandedId}`);
    if (!target) return;
    const timer = window.setTimeout(() => {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
    return () => window.clearTimeout(timer);
  }, [expandedId]);

  useEffect(() => {
    if (!loginPrompt) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setLoginPrompt(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [loginPrompt]);

  const handleBreakdownToggle = (item) => {
    const id = String(item?.institute?.institute_id ?? "");
    if (!id || authLoading) return;
    if (!user) {
      setLoginPrompt({
        instituteId: id,
        instituteName: displayText(item?.institute?.institute_name, "this institute"),
      });
      return;
    }
    setExpandedId((previous) => (previous === id ? null : id));
  };

  const filterQuery = search.trim().toLowerCase();
  const filterState = {
    query: filterQuery,
    tier,
    location,
    eligibility,
    chance,
    isTarget,
    targetBand,
  };

  const filtered = useMemo(
    () => results.filter((item) => matchesPredictionFilters(item, filterState)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [results, filterQuery, tier, location, eligibility, chance, isTarget, targetBand],
  );

  const filteredIneligible = useMemo(
    () =>
      ineligibleTableItems.filter((item) =>
        matchesPredictionFilters(item, filterState),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      ineligibleTableItems,
      filterQuery,
      tier,
      location,
      eligibility,
      chance,
      isTarget,
      targetBand,
    ],
  );

  const displayedResults = useMemo(() => {
    if (sortConfig) {
      return sortPredictionsByColumn(
        filtered,
        sortConfig.key,
        sortConfig.direction,
      );
    }
    return mode === "actual"
      ? sortPredictionsByColumn(filtered, "roiChance", "desc")
      : filtered;
  }, [filtered, sortConfig, mode]);

  const displayedIneligibleResults = useMemo(() => {
    if (sortConfig) {
      return sortPredictionsByColumn(
        filteredIneligible,
        sortConfig.key,
        sortConfig.direction,
      );
    }
    return sortPredictionsByColumn(
      filteredIneligible,
      isTarget ? "targetCat" : "gdpi",
      "asc",
    );
  }, [filteredIneligible, sortConfig, isTarget]);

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

  const activeColumnKeys = activeColumnOptions
    .filter((option) => activeVisibleColumns.includes(option.key))
    .map((option) => option.key);

  const setActiveVisibleColumns = (next) => {
    setVisibleColumns((previous) => ({
      ...previous,
      [mode]: typeof next === "function" ? next(previous[mode]) : next,
    }));
  };

  const toggleColumn = (key) => {
    const isVisible = activeVisibleColumns.includes(key);
    if (isVisible && activeVisibleColumns.length === 1) return;
    const next = isVisible
      ? activeVisibleColumns.filter((column) => column !== key)
      : [...activeVisibleColumns, key];
    setActiveVisibleColumns(next);
    if (isVisible && sortConfig?.key === key) setSortConfig(null);
  };

  const actualColumnConfigs = {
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
            percentage={item.requiredGdPiPercentage}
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
      label: "Composite Score Cutoff",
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
    roi: {
      label: "ROI",
      sortKey: "roi",
      render: (item) => {
        const ratio = roiRatioForInstitute(item.institute);
        return (
          <>
            <p className="font-semibold text-slate-800">
              {ratio === null ? "N/A" : `${formatNumber(ratio, 2)}×`}
            </p>
            <p className="mt-0.5 text-[10px] text-slate-400">
              Latest stipend ÷ fees
            </p>
          </>
        );
      },
    },
  };

  const targetColumnConfigs = {
    targetCat: {
      label: "Target CAT",
      sortKey: "targetCat",
      render: (item) => <TargetCatCell prediction={item} showNote={false} />,
    },
    callCutoff: {
      label: "Call cutoff",
      sortKey: "targetCutoff",
      render: (item) => (
        <>
          <p className="font-semibold text-slate-800">
            {formatNumber(item.targetCutoff, 2)}
          </p>
          <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {displayText(item.targetCutoffType, "N/A")}
          </p>
          <p className="mt-0.5 text-[10px] text-slate-400">
            {item.target?.cutoffMethod === "Latest Cutoff"
              ? "Latest"
              : item.targetProjectedYear
                ? "Projected"
                : "Latest"}{" "}
            {item.targetProjectedYear ?? item.targetCutoffYear ?? "available"} ·{" "}
            {displayText(item.targetCategory, "N/A")}
          </p>
        </>
      ),
    },
    targetSectionals: {
      label: "Sectional minimums",
      sortKey: "targetSectional",
      render: (item) => <TargetSectionalsCell prediction={item} />,
    },
    fees: actualColumnConfigs.fees,
    placement: actualColumnConfigs.placement,
  };

  const columnConfigs = isTarget ? targetColumnConfigs : actualColumnConfigs;

  const reset = () => {
    setSearch("");
    setTier("All");
    setLocation("All");
    setEligibility("All");
    setChance("All");
    setTargetBand("All");
  };

  const hasTargetProfileSignals =
    ["class_10_percentage", "class_12_percentage", "graduation_percentage"].some(
      (field) => toFiniteNumber(activeProfile?.[field]) !== null,
    ) || (toFiniteNumber(activeProfile?.work_ex_months) ?? 0) > 0;

  const tableFooterNote = isTarget ? (
    <>
      Target mode inverts each institute&apos;s Pre-PI cutoff using your non-CAT
      profile points and the latest or YoY-projected call cutoff. CAT targets
      assume even sectional performance; sectional and academic minimums must
      still be cleared separately. Actual-score mode keeps using the latest
      published cutoff.
    </>
  ) : (
    <>
      PI and CS composite cutoffs of 1 or less are treated as a 0–1 institute scale
      and normalized to 100 for comparison. Fees are in INR; avg placement uses the
      most recent non-null average stipend from 2025 back to 2022. Waitlist insight
      remains available inside each breakdown.
    </>
  );

  return (
    <main className="min-h-screen pb-16">
      <PageHeader
        eyebrow="Prediction explorer"
        title={isTarget ? "Find the CAT score each B-school needs" : "Every institute, one comparison surface"}
        description={
          isTarget
            ? "See the target CAT percentile or raw CAT score each institute needs from your academics, work experience, category, and diversity profile. Filter by target band, tier, and location."
            : "Filter the full B-school universe by tier, location, sectionals, and call chance. Open any row to inspect the exact weighted components behind the prediction."
        }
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
        {!isTarget && !hasProfileData(activeProfile) && (
          <InlineAlert tone="warning" title="Your profile is empty" className="mb-5">
            Percentile and marks inputs are needed for a meaningful call chance.{" "}
            <Link href="/" className="font-bold underline">
              Complete the predictor form
            </Link>{" "}
            or use the simulation panel below.
          </InlineAlert>
        )}
        {isTarget && !hasTargetProfileSignals && (
          <InlineAlert tone="info" title="Add profile details" className="mb-5">
            CAT scores are not required in target mode. Add 10th, 12th, graduation,
            work experience, and diversity details on the{" "}
            <Link href="/" className="font-bold underline">
              predictor form
            </Link>{" "}
            to make each target more precise.
          </InlineAlert>
        )}
        {error && (
          <InlineAlert tone="error" title="Institute data unavailable" className="mb-5">
            {error}
          </InlineAlert>
        )}

        <Card className="p-4">
          <div className="border-b border-slate-100 pb-4">
            <PredictionModeSelect value={mode} onChange={changeMode} />
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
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
            {isTarget ? (
              <Filter
                label="Target band"
                value={targetBand}
                options={TARGET_BANDS}
                onChange={setTargetBand}
              />
            ) : (
              <>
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
              </>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs text-slate-500">
                <span className="font-bold text-slate-800">{filtered.length}</span> of{" "}
                {results.length} eligible institutes
              </p>
              {ineligibleResults.length > 0 && (
                <StatusPill tone="rose">
                  {ineligibleResults.length} ineligible
                </StatusPill>
              )}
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
          mode={mode}
        />

        {!loading && (filtered.length > 0 || filteredIneligible.length > 0) && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              {isTarget
                ? "Click a column header to sort ascending or descending."
                : "Default order: ROI + call chance. Click a column header to sort ascending or descending."}
            </p>
            <div className="relative">
              <button
                type="button"
                onClick={() => setColumnsOpen((open) => !open)}
                aria-expanded={columnsOpen}
                aria-haspopup="dialog"
                className="btn-secondary"
              >
                Columns ({activeVisibleColumns.length})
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
                    {activeColumnOptions.map((option) => (
                      <label
                        key={option.key}
                        className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
                      >
                        <input
                          type="checkbox"
                          checked={activeVisibleColumns.includes(option.key)}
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
                      onClick={() => setActiveVisibleColumns(defaultVisibleColumns)}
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
          ) : filtered.length === 0 && filteredIneligible.length === 0 ? (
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
            <div className="space-y-4">
              {results.length > 0 ? (
                <section aria-labelledby="eligible-colleges-heading">
                  <PredictionResultsCard
                    id="eligible-colleges"
                    eyebrow="Eligible results"
                    title="Eligible Colleges"
                    description={
                      isTarget
                        ? "Institutes with a feasible target score for your current profile. Required sectional minimums remain visible in each row."
                        : "Institutes with a reachable call outcome and a required GD/PI score at or below 100%."
                    }
                    badgeText={`${filtered.length} of ${results.length} eligible`}
                    open={eligibleTableOpen}
                    onToggle={() => setEligibleTableOpen((value) => !value)}
                    rows={displayedResults}
                    emptyMessage="No eligible colleges match these filters. Ineligible colleges, if any, are shown below."
                    activeColumnKeys={activeColumnKeys}
                    columnConfigs={columnConfigs}
                    sortConfig={sortConfig}
                    onSort={handleSort}
                    expandedId={expandedId}
                    user={user}
                    authLoading={authLoading}
                    isTarget={isTarget}
                    onBreakdownToggle={handleBreakdownToggle}
                    footerNote={tableFooterNote}
                  />
                </section>
              ) : (
                <Card className="p-5 text-center text-sm text-slate-500">
                  No eligible colleges match these filters. Ineligible colleges are shown
                  below.
                </Card>
              )}

              {filteredIneligible.length > 0 && (
                <section aria-labelledby="ineligible-colleges-heading">
                  <PredictionResultsCard
                    id="ineligible-colleges"
                    title="Ineligible Colleges"
                    badgeText={`${displayedIneligibleResults.length} of ${ineligibleResults.length}`}
                    badgeTone="rose"
                    open={ineligibleTableOpen}
                    onToggle={() => setIneligibleTableOpen((value) => !value)}
                    rows={displayedIneligibleResults}
                    activeColumnKeys={activeColumnKeys}
                    columnConfigs={columnConfigs}
                    sortConfig={sortConfig}
                    onSort={handleSort}
                    expandedId={expandedId}
                    user={user}
                    authLoading={authLoading}
                    isTarget={isTarget}
                    onBreakdownToggle={handleBreakdownToggle}
                  />
                </section>
              )}
            </div>
          )}
        </div>
      </div>

      {loginPrompt && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="breakdown-login-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setLoginPrompt(null);
          }}
        >
          <Card className="w-full max-w-md p-6 shadow-2xl">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">
              Detailed scoring breakdown
            </p>
            <h2
              id="breakdown-login-title"
              className="mt-2 text-xl font-black tracking-[-0.03em] text-slate-950"
            >
              Login required to view detailed scoring breakdown
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Sign in to inspect the weighted PI/CS components, academic slabs, and cutoff
              history for{" "}
              <span className="font-bold text-slate-900">
                {loginPrompt.instituteName || "this institute"}
              </span>
              .
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link
                href={`/login?next=${encodeURIComponent(
                  `/college-prediction?instituteId=${encodeURIComponent(
                    String(loginPrompt.instituteId ?? ""),
                  )}`,
                )}`}
                className="btn-primary"
              >
                Sign In
              </Link>
              <button
                type="button"
                onClick={() => setLoginPrompt(null)}
                className="btn-secondary"
              >
                Cancel
              </button>
            </div>
          </Card>
        </div>
      )}
    </main>
  );
}
