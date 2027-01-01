"use client";

import Link from "next/link";
import {
  startTransition,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useInstituteData } from "@/hooks/useInstituteData";
import { usePredictionMode } from "@/hooks/usePredictionMode";
import { hasProfileData, useStudentProfile } from "@/hooks/useStudentProfile";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useWhatIfProfile } from "@/hooks/useWhatIfProfile";
import { useSiteStats } from "@/components/SiteStatsProvider";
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
import CollegeSearchInput from "@/components/CollegeSearchInput";
import ProfileEditorCard from "@/components/ProfileEditorCard";
import ProfileSummaryCard, {
  getProfileSummaryItems,
} from "@/components/ProfileSummaryCard";
import WhatIfPanel from "@/components/WhatIfPanel";
import ContributionCallout from "@/components/ContributionCallout";
import TargetCutoffNotice from "@/components/TargetCutoffNotice";
import DataSourceCredit from "@/components/DataSourceCredit";
import TableScrollHint, {
  useHorizontalOverflow,
} from "@/components/TableScrollHint";
import MethodologyNotice from "@/components/MethodologyNotice";
import SortableHeader from "@/components/SortableHeader";
import { ChevronDownIcon, SearchIcon } from "@/components/icons";
import { trapTabKey } from "@/utils/focusTrap";
import {
  latestAvgStipend,
  roiRatioForInstitute,
  sortPredictionsByColumn,
} from "@/utils/predictionTable";
import {
  conversionChanceDisplay,
  displayText,
  formatCurrency,
  formatLpa,
  formatNumber,
  formatPercent,
  currentScoreLabel,
  piCallScore,
  toFiniteNumber,
} from "@/utils/format";

const ACTUAL_COLUMN_OPTIONS = [
  { key: "sectionals", label: "Sectional cutoffs" },
  { key: "piCall", label: "Current score vs PI cutoff" },
  { key: "chance", label: "Call chance" },
  { key: "gdpi", label: "GD/PI score needed" },
  { key: "conversionChance", label: "Conversion chance" },
  { key: "csCutoff", label: "Final cutoff score" },
  { key: "difficulty", label: "Difficulty level" },
  { key: "roi", label: "Return on investment" },
  { key: "fees", label: "Fees" },
  { key: "placement", label: "Avg placement" },
];

const DEFAULT_ACTUAL_VISIBLE_COLUMNS = ACTUAL_COLUMN_OPTIONS.map(
  (option) => option.key,
);

const TARGET_COLUMN_OPTIONS = [
  { key: "targetCat", label: "Target CAT" },
  { key: "callCutoff", label: "Call cutoff" },
  { key: "targetSectionals", label: "Minimum sectionals" },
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
        aria-label={`Filter by ${label}`}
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
  const { query, eligibility, chance, isTarget, targetBand } = filters;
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
  emptyMessage = "No colleges match these filters.",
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
  const { scrollRef, overflowing } = useHorizontalOverflow();
  const theadRef = useRef(null);
  const [theadHeight, setTheadHeight] = useState(0);
  const [pinCollegeColumn, setPinCollegeColumn] = useState(false);
  const [breakdownView, setBreakdownView] = useState({
    id: null,
    screen: "call",
  });

  useEffect(() => {
    if (!open) return;
    const thead = theadRef.current;
    if (!thead) return;
    const measure = () =>
      setTheadHeight(Math.ceil(thead.getBoundingClientRect().height));
    const frame = window.requestAnimationFrame(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(thead);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [open, rows.length, activeColumnKeys.length]);

  const expandedRowOpen =
    !isTarget &&
    Boolean(user) &&
    Boolean(expandedId) &&
    rows.some(
      (item) => String(item.institute?.institute_id) === String(expandedId),
    );
  const breakdownScreen =
    expandedId !== null && String(breakdownView.id) === String(expandedId)
      ? breakdownView.screen
      : "call";
  const changeBreakdownScreen = (screen) => {
    setBreakdownView({ id: expandedId, screen });
  };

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
            aria-label={`${open ? "Hide" : "Show"} ${title}`}
            className="btn-secondary whitespace-nowrap"
          >
            {open ? "Hide" : "Show"}
            <ChevronDownIcon
              className={`h-3.5 w-3.5 transition-transform ${
                open ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      </div>
      {open && (
        <div id={`${id}-panel`} className="reveal-up">
          {rows.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-500">
              {emptyMessage}
            </p>
          ) : (
            <>
              <TableScrollHint show={overflowing}>
                Swipe or scroll left or right to see all colleges and scores
              </TableScrollHint>
              <div className="relative">
                <div
                  ref={scrollRef}
                  className="max-h-[76vh] overflow-auto thin-scrollbar"
                  role="region"
                  aria-label={`${title} table`}
                  tabIndex={0}
                >
                <table className="w-full min-w-[1200px] text-left text-sm">
                  <thead
                    ref={theadRef}
                    className="sticky top-0 z-30 border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-[0.12em] text-slate-500"
                  >
                    <tr>
                      <SortableHeader
                        label="College"
                        sortKey="institute"
                        sortConfig={sortConfig}
                        onSort={onSort}
                        className={`px-4 py-3.5 ${
                          pinCollegeColumn
                            ? "sticky left-0 z-30 bg-slate-50"
                            : ""
                        }`}
                        headerAction={
                          <button
                            type="button"
                            onClick={() =>
                              setPinCollegeColumn((pinned) => !pinned)
                            }
                            aria-pressed={pinCollegeColumn}
                            title={
                              pinCollegeColumn
                                ? "Unpin the college column so it scrolls with the table"
                                : "Pin the college column to the left edge"
                            }
                            className="inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-bold normal-case tracking-normal text-slate-600 transition hover:border-indigo-200 hover:text-indigo-700 sm:min-h-8"
                          >
                            {pinCollegeColumn ? "Unpin column" : "Pin column"}
                          </button>
                        }
                      />
                      {activeColumnKeys.map((key) => (
                        <SortableHeader
                          key={key}
                          label={columnConfigs[key].label}
                          sortKey={columnConfigs[key].sortKey}
                          sortConfig={sortConfig}
                          onSort={onSort}
                          className="px-4 py-3.5"
                        />
                      ))}
                      <th className="px-4 py-3.5 font-bold">More</th>
                    </tr>
                  </thead>
                  {rows.map((item) => {
                    const rowId = String(item.institute?.institute_id);
                    const isOpen = expandedId === rowId && Boolean(user);
                    const rowLabel = displayText(item.institute?.institute_name);
                    return (
                      <tbody key={rowId} className="divide-y divide-slate-100">
                        <tr
                          onClick={() => onBreakdownToggle(item)}
                          style={
                            isOpen
                              ? { top: `${theadHeight || 45}px` }
                              : undefined
                          }
                          title={
                            authLoading
                              ? "Checking your session…"
                              : !user
                                ? "Sign in to see the full breakdown"
                                : isOpen
                                  ? "Hide details"
                                  : "See full details"
                          }
                          className={`group align-top transition ${
                            authLoading
                              ? "cursor-wait opacity-70"
                              : "cursor-pointer"
                          } ${
                            isOpen
                              ? "sticky z-20 bg-white shadow-[0_1px_0_0_rgba(12,107,99,0.12),0_14px_28px_-26px_rgba(12,107,99,0.55)]"
                              : "hover:bg-slate-50/70"
                          }`}
                        >
                          <td
                            className={`px-4 py-4 ${
                              pinCollegeColumn
                                ? `sticky left-0 z-10 bg-white ${
                                    isOpen
                                      ? ""
                                      : "group-hover:bg-slate-50/70 group-focus-within:bg-slate-50/70"
                                  }`
                                : ""
                            }`}
                          >
                            <p className="font-bold text-slate-900">
                              {rowLabel}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-500">
                              {displayText(item.institute?.tier)} ·{" "}
                              {displayText(item.institute?.location)}
                            </p>
                          </td>
                          {activeColumnKeys.map((key) => (
                            <td key={key} className="px-4 py-4">
                              {columnConfigs[key].render(item)}
                            </td>
                          ))}
                          <td className="px-4 py-4">
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                onBreakdownToggle(item);
                              }}
                              disabled={authLoading}
                              aria-expanded={isOpen}
                              aria-controls={`breakdown-${rowId}`}
                              className="-mx-2 inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-[11px] font-bold text-indigo-700 transition hover:bg-indigo-50 disabled:cursor-wait disabled:opacity-70 sm:min-h-8"
                            >
                              <span className="sr-only">{rowLabel}: </span>
                              {authLoading
                                ? "Checking…"
                                : isOpen
                                  ? "Hide"
                                  : "See details"}
                              <ChevronDownIcon
                                className={`h-3.5 w-3.5 transition-transform ${
                                  isOpen ? "rotate-180" : ""
                                }`}
                              />
                            </button>
                          </td>
                        </tr>
                        {isOpen && (
                          <tr id={`breakdown-${rowId}`} className="bg-indigo-50/40">
                            <td
                              colSpan={activeColumnKeys.length + 2}
                              className="px-4 py-5"
                            >
                              <div className="reveal-up rounded-2xl border-2 border-indigo-300 bg-white p-4 shadow-[0_24px_60px_-24px_rgba(12, 107, 99,0.65)] ring-4 ring-indigo-100/80">
                                {isTarget ? (
                                  <TargetScoreBreakdown result={item} />
                                ) : (
                                  <ScoreBreakdown
                                    result={item}
                                    activeScreen={breakdownScreen}
                                  />
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    );
                  })}
                </table>
                </div>
                {expandedRowOpen && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-4 z-40 flex justify-center px-3">
                    <div className="pointer-events-auto flex shrink-0 items-center gap-2 rounded-full border border-slate-200 bg-white/95 p-1.5 shadow-[0_18px_45px_-18px_rgba(15,23,42,0.55)] backdrop-blur">
                      <span className="hidden pl-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 lg:inline">
                        Breakdown
                      </span>
                      <div
                        role="tablist"
                        aria-label="Breakdown view"
                        className="inline-flex shrink-0 rounded-full bg-slate-100 p-1"
                      >
                        <button
                          type="button"
                          role="tab"
                          id="breakdown-call-tab"
                          aria-selected={breakdownScreen === "call"}
                          aria-controls="breakdown-call-panel"
                          onClick={() => changeBreakdownScreen("call")}
                          className={`min-h-11 whitespace-nowrap rounded-full px-3.5 py-2 text-[11px] font-bold transition sm:min-h-9 ${
                            breakdownScreen === "call"
                              ? "bg-indigo-600 text-white shadow-sm"
                              : "text-slate-600 hover:bg-white hover:text-slate-900"
                          }`}
                        >
                          Call chance
                        </button>
                        <button
                          type="button"
                          role="tab"
                          id="breakdown-conversion-tab"
                          aria-selected={breakdownScreen === "conversion"}
                          aria-controls="breakdown-conversion-panel"
                          onClick={() => changeBreakdownScreen("conversion")}
                          className={`min-h-11 whitespace-nowrap rounded-full px-3.5 py-2 text-[11px] font-bold transition sm:min-h-9 ${
                            breakdownScreen === "conversion"
                              ? "bg-indigo-600 text-white shadow-sm"
                              : "text-slate-600 hover:bg-white hover:text-slate-900"
                          }`}
                        >
                          Conversion chance
                        </button>
                      </div>
                      <div className="mr-1 hidden md:block">
                        <StatusPill
                          tone={
                            breakdownScreen === "call" ? "indigo" : "emerald"
                          }
                        >
                          {breakdownScreen === "call"
                            ? "Getting the call"
                            : "After the call"}
                        </StatusPill>
                      </div>
                    </div>
                  </div>
                )}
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
  const {
    profile,
    setProfile,
    user,
    loading: authLoading,
    profileError,
  } = useStudentProfile();
  const { data, loading, error } = useInstituteData();
  const { mode, setMode } = usePredictionMode();
  const { recordPredictorRun } = useSiteStats();
  const predictorTracked = useRef(false);
  const isTarget = mode === "target";
  const [search, setSearch] = useState("");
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
  const [profileEditorOpen, setProfileEditorOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const deepLinkHandled = useRef(false);
  const hashScrollDone = useRef(false);
  const loginPromptDialogRef = useRef(null);
  const whatIf = useWhatIfProfile(profile);
  const activeProfile = whatIf.dirty ? whatIf.simulatedProfile : profile;
  const debouncedProfile = useDebouncedValue(activeProfile, 300);
  const deferredProfile = useDeferredValue(debouncedProfile);
  const deferredSearch = useDeferredValue(search);
  const summaryItems = useMemo(
    () => getProfileSummaryItems(profile, isTarget),
    [profile, isTarget],
  );
  const updateProfile = (patch) => setProfile(patch);
  const updateNumber = (field, value) =>
    setProfile({ [field]: toFiniteNumber(value) });
  const focusProfileField = (field) => {
    if (!field) return;
    setProfileEditorOpen(true);
    window.setTimeout(() => {
      const target = document.querySelector(
        `#profile-details [data-profile-field="${field}"]`,
      );
      if (!target) return;
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      target.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "center",
      });
      target.focus({ preventScroll: true });
    }, 120);
  };
  const focusProfileForm = () => {
    setProfileEditorOpen(true);
    window.setTimeout(() => {
      const target = document.getElementById("profile-details");
      if (!target) return;
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      target.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      });
      target
        .querySelector("select, input, textarea, button")
        ?.focus({ preventScroll: true });
    }, 120);
  };
  const activeColumnOptions = isTarget
    ? TARGET_COLUMN_OPTIONS
    : ACTUAL_COLUMN_OPTIONS;
  const activeVisibleColumns = visibleColumns[mode];
  const defaultVisibleColumns = isTarget
    ? DEFAULT_TARGET_VISIBLE_COLUMNS
    : DEFAULT_ACTUAL_VISIBLE_COLUMNS;

  useEffect(() => {
    if (predictorTracked.current || loading || authLoading) return;
    predictorTracked.current = true;
    void recordPredictorRun();
  }, [loading, authLoading, recordPredictorRun]);

  const { results, ineligibleResults } = useMemo(() => {
    const ranked = rankInstitutesForStudent(deferredProfile, data, { mode });
    const eligible = [];
    const ineligible = [];

    ranked.forEach((item) => {
      const chanceIneligible =
        item?.chanceTier === "Ineligible" ||
        item?.eligibleForCall === false ||
        toFiniteNumber(item?.chancePercentage) === 0;
      const isIneligible =
        mode === "target"
          ? item?.target?.feasible === false || item?.targetFlag === "Impossible"
          : chanceIneligible;
      if (isIneligible) ineligible.push(item);
      else eligible.push(item);
    });

    return { results: eligible, ineligibleResults: ineligible };
  }, [deferredProfile, data, mode]);

  const ineligibleTableItems = useMemo(
    () =>
      ineligibleResults.map((item) => {
        const borderline = item?.chanceTier === "Borderline";
        return {
          ...item,
          eligibleForCall: false,
          chanceTier: borderline ? "Borderline" : "Ineligible",
          chancePercentage: borderline
            ? toFiniteNumber(item?.chancePercentage) ?? 0
            : 0,
        };
      }),
    [ineligibleResults],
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
    if (hashScrollDone.current) return undefined;
    if (window.location.hash !== "#college-results") return undefined;
    if (loading || authLoading) return undefined;

    let cancelled = false;
    let retryTimer = null;
    let attempts = 0;

    const scrollToResults = () => {
      const target = document.getElementById("college-results");
      const table = target?.querySelector("table");
      if (!target || !table || !table.querySelector("tbody tr")) return false;
      const root = document.documentElement;
      const previousRootBehavior = root.style.scrollBehavior;
      const previousBodyBehavior = document.body.style.scrollBehavior;
      // CSS smooth scrolling can still be animating when the page height
      // changes after data loads, so jump instantly to the table row area.
      root.style.scrollBehavior = "auto";
      document.body.style.scrollBehavior = "auto";
      (table ?? target).scrollIntoView({ block: "start" });
      root.style.scrollBehavior = previousRootBehavior;
      document.body.style.scrollBehavior = previousBodyBehavior;
      hashScrollDone.current = true;
      return true;
    };

    const tryScroll = () => {
      if (cancelled || hashScrollDone.current) return;
      if (scrollToResults()) return;
      attempts += 1;
      if (attempts < 40) retryTimer = window.setTimeout(tryScroll, 75);
    };

    const frame = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(tryScroll);
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
      if (retryTimer !== null) window.clearTimeout(retryTimer);
    };
  }, [loading, authLoading]);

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
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      target.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "center",
      });
    }, 100);
    return () => window.clearTimeout(timer);
  }, [expandedId]);

  useEffect(() => {
    if (!loginPrompt) return undefined;
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setLoginPrompt(null);
        return;
      }
      if (event.key === "Tab") {
        trapTabKey(event, loginPromptDialogRef.current);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    const frame = window.requestAnimationFrame(() => {
      const dialog = loginPromptDialogRef.current;
      if (!dialog) return;
      const focusable = dialog.querySelector("a[href], button:not([disabled])");
      (focusable ?? dialog).focus?.({ preventScroll: true });
    });
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
      if (previousFocus?.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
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

  const filterQuery = deferredSearch.trim().toLowerCase();
  const filterState = {
    query: filterQuery,
    eligibility,
    chance,
    isTarget,
    targetBand,
  };

  const filtered = useMemo(
    () => results.filter((item) => matchesPredictionFilters(item, filterState)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [results, filterQuery, eligibility, chance, isTarget, targetBand],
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
      label: "Call chance",
      sortKey: "chance",
      render: (item) => {
        const isBorderline = item.chanceTier === "Borderline";
        const detail = isBorderline
          ? item.eligibleForCall
            ? "Just above the predicted cutoff"
            : "Needs a lil bit of good luck maybe"
          : item.eligibleForCall
            ? "Meets criteria"
            : "Needs a lil bit of good luck maybe";
        return (
          <>
            <ChanceBadge
              tier={item.chanceTier}
              percentage={item.chancePercentage}
            />
            <p
              className={`mt-1.5 text-[11px] font-semibold ${
                isBorderline
                  ? "text-amber-700"
                  : item.eligibleForCall
                    ? "text-emerald-700"
                    : "text-rose-600"
              }`}
            >
              {detail}
            </p>
          </>
        );
      },
    },
    conversionChance: {
      label: "Conversion chance",
      sortKey: "conversionChance",
      render: (item) => {
        const conversion = toFiniteNumber(item.conversionChancePercentage);
        const conversionTone =
          !item.eligibleForCall || conversion === 0
            ? "text-rose-600"
            : conversion !== null && conversion >= 45
              ? "text-emerald-700"
              : "text-amber-700";
        const conversionDisplay = conversionChanceDisplay(item);
        return (
          <>
            <ChanceBadge
              tier={item.conversionChanceTier}
              percentage={item.conversionChancePercentage}
            />
            <p className={`mt-1.5 text-[11px] font-semibold ${conversionTone}`}>
              {conversionDisplay.primary}
            </p>
            {conversionDisplay.secondary && (
              <p className="mt-0.5 text-[10px] leading-4 text-slate-500">
                {conversionDisplay.secondary}
              </p>
            )}
          </>
        );
      },
    },
    sectionals: {
      label: "Sectional cutoffs",
      sortKey: "sectionals",
      render: (item) => (
        <>
          <StatusPill tone={item.clearedSectionals ? "emerald" : "rose"}>
            {item.clearedSectionals ? "Met" : "Not met"}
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
      label: "Current score vs PI cutoff",
      sortKey: "piCall",
      render: (item) => {
        const predictedCutoff =
          toFiniteNumber(item.projectedPiCutoff) ??
          toFiniteNumber(item.targetPiCutoff);
        const predictedYear =
          toFiniteNumber(item.piCutoffProjectedYear) ??
          toFiniteNumber(item.piCutoffYear);
        return (
          <>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {currentScoreLabel(item)}
            </p>
            <p className="font-bold text-slate-800">
              {formatNumber(piCallScore(item), 1)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Predicted cutoff {formatNumber(predictedCutoff, 1)}
            </p>
            <p className="mt-0.5 text-[10px] uppercase tracking-wider text-slate-400">
              {displayText(item.targetPiCutoffType, "N/A")}
              {predictedYear ? ` · ${predictedYear}` : ""}
            </p>
          </>
        );
      },
    },
    gdpi: {
      label: "GD/PI score needed",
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
            Current score {formatNumber(item.calculatedCsScore, 2)} / target{" "}
            {formatNumber(item.targetCsCutoff, 2)}
          </p>
        </>
      ),
    },
    difficulty: {
      label: "Difficulty level",
      sortKey: "difficulty",
      render: (item) => (
        <>
          <DifficultyBadge
            tier={item.difficultyTier}
            status={item.gdpiStatus}
            percentage={item.requiredGdPiPercentage}
          />
          <p className="mt-1.5 max-w-36 text-[10px] leading-4 text-slate-500">
            {item.unreachable
              ? "Slightly short of previous year cutoff at full GD/PI"
              : item.gdpiStatus}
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
      label: "Final cutoff score",
      sortKey: "csCutoff",
      render: (item) => (
        <>
          <p className="font-semibold text-slate-800">
            {formatNumber(item.targetCsCutoff, 2)}
          </p>
          <p className="mt-0.5 text-[10px] text-slate-400">Final cutoff</p>
        </>
      ),
    },
    roi: {
      label: "Return on investment",
      sortKey: "roi",
      render: (item) => {
        const ratio = roiRatioForInstitute(item.institute);
        return (
          <>
            <p className="font-semibold text-slate-800">
              {ratio === null ? "N/A" : `${formatNumber(ratio, 2)}×`}
            </p>
            <p className="mt-0.5 text-[10px] text-slate-400">
              Stipend divided by fees
            </p>
          </>
        );
      },
    },
  };

  const targetColumnConfigs = {
    targetCat: {
      label: "Target CAT score",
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
      label: "Minimum sectionals",
      sortKey: "targetSectional",
      render: (item) => <TargetSectionalsCell prediction={item} />,
    },
    fees: actualColumnConfigs.fees,
    placement: actualColumnConfigs.placement,
  };

  const columnConfigs = isTarget ? targetColumnConfigs : actualColumnConfigs;
  const ineligibleColumnConfigs = isTarget
    ? targetColumnConfigs
    : {
        ...actualColumnConfigs,
        conversionChance: {
          ...actualColumnConfigs.conversionChance,
          label: "Conversion chance if you get a PI call",
        },
      };

  const reset = () => {
    setSearch("");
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
      This works backwards from each college&apos;s predicted call cutoff using your
      profile details. It assumes similar performance across all sections; minimum
      sectional and academic requirements still apply separately. The actual-score
      view compares your score with the predicted next-year cutoff. If the predictor
      says you are short by some points or a college looks out of reach, do not take
      it as a no directly. It is a predictor, not a final decision. Take it as how
      much tougher it may be and how much more hard work it could take.
    </>
  ) : (
    <>
      Some cutoff values on a 0–1 scale are converted to a 0–100 scale for
      comparison. Call cutoffs use the predicted next-year value from recent cutoff
      trends. Fees are in INR and placement uses the latest average stipend on
      record. Waitlist context is available inside each detailed breakdown. If a
      college looks out of reach or your profile is short by some points, do not take
      it as a no directly. It is a predictor, not a final decision. Take it as how
      much tougher it may be and how much more hard work it could take.
    </>
  );

  const activeFilterCount = [
    search.trim() !== "",
    ...(isTarget
      ? [targetBand !== "All"]
      : [eligibility !== "All", chance !== "All"]),
  ].filter(Boolean).length;

  return (
    <main className="min-h-screen pb-16">
      <PageHeader
        wide
        title={isTarget ? "Find the CAT score you need" : "Compare every B-school in one place"}
        description={
          isTarget
            ? "See the CAT percentile or score each college would need from your profile, with no CAT score required. Filter by target band or search for a college."
            : "Search every college, filter by eligibility or chance of a call, and open any row to see how its estimate is worked out."
        }
        descriptionFooter={
          <DataSourceCredit
            className="mt-3 max-w-2xl text-slate-500"
            linkClassName="text-indigo-700 hover:text-indigo-900"
          />
        }
        actions={
          <>
            <Link href="/" className="btn-secondary">
              Update my details
            </Link>
            <Link href="/home" className="btn-primary">
              My dashboard
            </Link>
          </>
        }
      />

      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
        <MethodologyNotice className="mb-5" />
        {!isTarget && !hasProfileData(activeProfile) && (
          <InlineAlert tone="warning" title="Add your CAT scores to see a realistic result" className="mb-5">
            Call chances need at least your CAT percentile or marks. Update your
            details with the button above or open Change my details below.
          </InlineAlert>
        )}
        {isTarget && !hasTargetProfileSignals && (
          <InlineAlert tone="info" title="Add more details for a better target" className="mb-5">
            You do not need a CAT score in this mode. Add your Class 10, Class 12,
            graduation, work experience, and other details from the calculator to
            make each target more accurate.
          </InlineAlert>
        )}
        {error && (
          <InlineAlert tone="error" title="College data unavailable" className="mb-5">
            {error}
          </InlineAlert>
        )}

        <Card className="overflow-hidden">
          <div className="flex items-start justify-between gap-3 px-4 py-3.5 sm:px-5">
            <div id="predictor-filters-summary" className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-black tracking-[-0.01em] text-slate-950">
                  Search &amp; filters
                </span>
                <StatusPill tone={isTarget ? "emerald" : "indigo"}>
                  {isTarget ? "Planning to give CAT" : "I have a CAT score"}
                </StatusPill>
                {activeFilterCount > 0 ? (
                  <StatusPill tone="amber">
                    {activeFilterCount} active{" "}
                    {activeFilterCount === 1 ? "filter" : "filters"}
                  </StatusPill>
                ) : (
                  <StatusPill>No filters applied</StatusPill>
                )}
                {whatIf.dirty && (
                  <StatusPill tone="amber">Simulation active</StatusPill>
                )}
              </div>
              <p className="mt-1 text-[11px] leading-4 text-slate-500">
                {isTarget
                  ? "Switch mode, search a college, or filter by target band."
                  : "Switch mode, search a college, or filter by eligibility and chance."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              aria-controls="predictor-filters-panel"
              aria-describedby="predictor-filters-summary"
              className="btn-secondary min-h-11 shrink-0 whitespace-nowrap"
            >
              {filtersOpen ? "Hide filters" : "Show filters"}
              <ChevronDownIcon
                className={`h-3.5 w-3.5 transition-transform ${
                  filtersOpen ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>
          {filtersOpen && (
            <div
              id="predictor-filters-panel"
              className="reveal-up border-t border-slate-100 px-4 pb-4 pt-4 sm:px-5"
            >
              <div className="border-b border-slate-100 pb-4">
                <PredictionModeSelect
                  value={mode}
                  onChange={changeMode}
                  className="max-w-md"
                />
              </div>
              <div
                className={`mt-4 grid gap-3 sm:grid-cols-2 ${
                  isTarget ? "" : "lg:grid-cols-3"
                }`}
              >
                <div className="block">
                  <label htmlFor="prediction-search" className="field-label">
                    Search
                  </label>
                  <CollegeSearchInput
                    inputId="prediction-search"
                    value={search}
                    onChange={setSearch}
                    institutes={data.institutes}
                    placeholder="College, city, or tier…"
                  />
                </div>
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
                      label="Call chance"
                      value={chance}
                      options={[
                        "All",
                        "High",
                        "Moderate",
                        "Borderline",
                        "Low",
                        { value: "Ineligible", label: "Below predicted cutoff" },
                      ]}
                      onChange={setChance}
                    />
                  </>
                )}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs text-slate-500">
                    <span className="font-bold text-slate-800">{filtered.length}</span> of{" "}
                    {results.length} colleges shown
                  </p>
                  {ineligibleResults.length > 0 && (
                    <StatusPill tone="rose">
                      {ineligibleResults.length} not eligible
                    </StatusPill>
                  )}
                </div>
                <button type="button" onClick={reset} className="btn-ghost">
                  Clear filters
                </button>
              </div>
            </div>
          )}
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
          onEditDetails={focusProfileForm}
          mode={mode}
          className="mt-4"
        />

        <div id="profile-details" className="mt-4 scroll-mt-24 space-y-4">
          <ProfileSummaryCard
            items={summaryItems}
            isEditing={profileEditorOpen}
            onToggleMobile={() => setProfileEditorOpen((open) => !open)}
            onFocusForm={() => setProfileEditorOpen(true)}
            onItemClick={focusProfileField}
            singleToggle
          />

          {profileEditorOpen && (
            <div className="reveal-up">
              <ProfileEditorCard
                profile={profile}
                mode={mode}
                onChangeMode={changeMode}
                updateProfile={updateProfile}
                updateNumber={updateNumber}
                onSubmit={() => setProfileEditorOpen(false)}
                submitLabel="Done editing"
                showModeSelect={false}
                profileError={profileError}
              />
            </div>
          )}
        </div>

        {isTarget && !error && (
          <TargetCutoffNotice className="mt-5" />
        )}

        {!loading && (filtered.length > 0 || filteredIneligible.length > 0) && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              {isTarget
                ? "Click a column heading to sort."
                : "Default order: return on investment and chance of a call. Click a column heading to sort."}
            </p>
            <div className="relative w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setColumnsOpen((open) => !open)}
                aria-expanded={columnsOpen}
                aria-haspopup="dialog"
                className="btn-secondary"
              >
                Choose columns ({activeVisibleColumns.length})
              </button>
              {columnsOpen && (
                <div
                  role="dialog"
                  aria-label="Choose which columns to show"
                  className="absolute right-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-3 shadow-xl"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                      Show columns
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
                    <input
                      type="checkbox"
                      aria-label="College name always shown"
                      checked
                      disabled
                      className="accent-indigo-600"
                    />
                    College name (always shown)
                  </label>
                  <div className="mt-1 space-y-1">
                    {activeColumnOptions.map((option) => (
                      <label
                        key={option.key}
                        className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
                      >
                        <input
                          type="checkbox"
                          aria-label={`Show ${option.label} column`}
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
                      Show all
                    </button>
                    <span className="text-[10px] text-slate-400">
                      Keep at least one column on
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <div id="college-results" className="mt-3">
          {loading ? (
            <SkeletonTable rows={8} columns={activeColumnKeys.length + 2} />
          ) : filtered.length === 0 && filteredIneligible.length === 0 ? (
            <EmptyState
              icon={<SearchIcon className="h-6 w-6" />}
              title="No colleges match these filters"
              description="Try clearing a filter or choosing a wider range."
              action={
                <button type="button" onClick={reset} className="btn-primary">
                  Clear filters
                </button>
              }
            />
          ) : (
            <div className="space-y-4">
              {results.length > 0 ? (
                <section aria-labelledby="eligible-colleges-heading">
                  <PredictionResultsCard
                    id="eligible-colleges"
                    eyebrow="Matches"
                    title="Colleges that meet the criteria"
                    description={
                      isTarget
                        ? "Colleges where this target is possible for your profile. Minimum sectional requirements are still shown in each row."
                        : "Colleges where you meet the call criteria. Call chance and conversion chance are shown separately."
                    }
                    badgeText={`${filtered.length} of ${results.length} shown`}
                    open={eligibleTableOpen}
                    onToggle={() => setEligibleTableOpen((value) => !value)}
                    rows={displayedResults}
                    emptyMessage="No colleges match these filters. Colleges you are not eligible for, if any, are shown below."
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
                  No colleges match these filters. Colleges you are not eligible for are
                  shown below.
                </Card>
              )}

              {filteredIneligible.length > 0 && (
                <section aria-labelledby="ineligible-colleges-heading">
                  <PredictionResultsCard
                    id="ineligible-colleges"
                    title="Colleges below the predicted cutoff"
                    badgeText={`${displayedIneligibleResults.length} of ${ineligibleResults.length}`}
                    badgeTone="rose"
                    open={ineligibleTableOpen}
                    onToggle={() => setIneligibleTableOpen((value) => !value)}
                    rows={displayedIneligibleResults}
                    activeColumnKeys={activeColumnKeys}
                    columnConfigs={ineligibleColumnConfigs}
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

        <ContributionCallout signedIn={Boolean(user)} className="mt-6" />
      </div>

      {loginPrompt && (
        <div
          ref={loginPromptDialogRef}
          className="safe-overlay fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/60"
          role="dialog"
          aria-modal="true"
          aria-labelledby="breakdown-login-title"
          tabIndex={-1}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setLoginPrompt(null);
          }}
        >
          <Card className="w-full max-w-md p-6 shadow-2xl">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">
              Full score breakdown
            </p>
            <h2
              id="breakdown-login-title"
              className="mt-2 text-xl font-black tracking-[-0.03em] text-slate-950"
            >
              Sign in to see the full breakdown
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Sign in to see how the score is built for
{" "}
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
                Sign in
              </Link>
              <button
                type="button"
                onClick={() => setLoginPrompt(null)}
                className="btn-secondary"
              >
                Not now
              </button>
            </div>
          </Card>
        </div>
      )}
    </main>
  );
}
