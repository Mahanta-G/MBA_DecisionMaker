"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/utils/supabaseClient";
import { useStudentProfile } from "@/hooks/useStudentProfile";
import {
  Card,
  InlineAlert,
  PageHeader,
  Skeleton,
  StatusPill,
} from "@/components/ui";
import { displayText } from "@/utils/format";
import { RANKING_ANNOUNCEMENT, buildCommunityMessages } from "@/utils/rankings";
import {
  INPUT_LIMITS,
  validateMaxLength,
  validateOptionalHttpUrl,
} from "@/utils/validation";
import MilestoneSection from "@/components/MilestoneSection";
import HelpGuideDialog from "@/components/HelpGuideDialog";
import { MessageLeaderboard } from "@/components/RankingTables";
import {
  ChartIcon,
  CheckIcon,
  ChevronDownIcon,
} from "@/components/icons";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "submit", label: "Share info" },
];

const CATEGORY_OPTIONS = ["", "GEN", "OBC", "EWS", "SC", "ST", "PWD"];
const OTHER_COLLEGE_VALUE = "__other__";
const YEARS = ["2022", "2023", "2024", "2025"];

const EMPTY_FORM = {
  display_name: "",
  institute_id: OTHER_COLLEGE_VALUE,
  custom_institute_name: "",
  category: "",
  data_year: "",
  fees: "",
  intake: "",
  intake_diversity: "",
  placement_percentage_2022: "",
  avg_stipend_2022: "",
  median_stipend_2022: "",
  placement_percentage_2023: "",
  avg_stipend_2023: "",
  median_stipend_2023: "",
  placement_percentage_2024: "",
  avg_stipend_2024: "",
  median_stipend_2024: "",
  placement_percentage_2025: "",
  avg_stipend_2025: "",
  median_stipend_2025: "",
  cat_cutoff_percentile: "",
  composite_cutoff: "",
  weightage_notes: "",
  slab_notes: "",
  diversity_notes: "",
  interview_questions: "",
  notes: "",
  source: "",
};

const EMPTY_MESSAGE_FORM = {
  display_name: "",
  message: "",
};

const DATA_FIELDS = [
  "fees",
  "intake",
  "intake_diversity",
  ...YEARS.flatMap((year) => [
    `placement_percentage_${year}`,
    `avg_stipend_${year}`,
    `median_stipend_${year}`,
  ]),
  "cat_cutoff_percentile",
  "composite_cutoff",
  "weightage_notes",
  "slab_notes",
  "diversity_notes",
  "interview_questions",
  "notes",
  "source",
];

const CONTRIBUTION_GUIDE_STEPS = [
  {
    title: "Correct or add details for a listed college",
    body: "Choose the college from the Institute dropdown, then fill in only the boxes you want to correct or add: fees, seats, placements, stipends, cutoffs, or notes. If you just want to explain a correction, write it in Message / notes.",
  },
  {
    title: "Add a college that is not listed yet",
    body: "Select Other College in the Institute dropdown, type its name in the New college name field, and share any details you have. Partial information is okay.",
  },
  {
    title: "Send for review",
    body: "Add a source link whenever possible, then press Send for review. Every entry is checked by hand before it appears publicly.",
  },
];

const CONTRIBUTION_GUIDE_TIPS = [
  "Leave anything you are unsure about blank. Even one detail or a note helps.",
  "Short on time? Put the correction or extra details in Message / notes instead of filling the number boxes.",
  "You need to be signed in so we can verify and credit your contribution.",
];

const isPresent = (value) =>
  value !== null && value !== undefined && value !== "";

const toNumberOrNull = (value) => {
  if (!isPresent(value)) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const toTextOrNull = (value) => {
  if (!isPresent(value)) return null;
  const text = String(value).trim();
  return text || null;
};

function usernameFromUser(user) {
  const metadata = user?.user_metadata ?? {};
  const candidates = [
    metadata.username,
    metadata.preferred_username,
    metadata.user_name,
    metadata.name,
    metadata.full_name,
    user?.email ? String(user.email).split("@")[0] : null,
  ];
  for (const candidate of candidates) {
    const text = toTextOrNull(candidate);
    if (text) return text;
  }
  return "";
}

function TextField({
  label,
  value,
  onChange,
  type = "text",
  placeholder = "",
  className = "",
  readOnly = false,
  maxLength,
}) {
  return (
    <label className={`block ${className}`}>
      <span className="field-label">{label}</span>
      <input
        type={type}
        aria-label={label}
        step={type === "number" ? "any" : undefined}
        maxLength={maxLength}
        value={value}
        onChange={
          readOnly ? undefined : (event) => onChange(event.target.value)
        }
        readOnly={readOnly}
        aria-readonly={readOnly}
        placeholder={placeholder}
        className={`field mt-1.5 ${
          readOnly ? "cursor-not-allowed bg-slate-50 text-slate-500" : ""
        }`}
      />
    </label>
  );
}

function NumberField({ label, value, onChange, placeholder = "" }) {
  return (
    <TextField
      label={label}
      value={value}
      onChange={onChange}
      type="number"
      placeholder={placeholder}
    />
  );
}

function TextAreaField({ label, value, onChange, rows = 3, maxLength }) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <textarea
        rows={rows}
        aria-label={label}
        maxLength={maxLength}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="field mt-1.5 leading-6"
      />
    </label>
  );
}

export default function InfoBoard() {
  const { user, profile, loading: profileLoading } = useStudentProfile();
  const [activeTab, setActiveTab] = useState("overview");
  const [institutes, setInstitutes] = useState([]);
  const [institutesLoading, setInstitutesLoading] = useState(Boolean(supabase));
  const [institutesError, setInstitutesError] = useState(
    supabase ? "" : "Online data services are not available right now.",
  );

  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [submissionStatus, setSubmissionStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [messageForm, setMessageForm] = useState({ ...EMPTY_MESSAGE_FORM });
  const [messageStatus, setMessageStatus] = useState(null);
  const [messageSubmitting, setMessageSubmitting] = useState(false);
  const [scrollToContribution, setScrollToContribution] = useState(false);
  const [openSubmitPanel, setOpenSubmitPanel] = useState(null);
  const [contributionGuideOpen, setContributionGuideOpen] = useState(false);
  const contributionGuideButtonRef = useRef(null);
  const closeContributionGuide = useCallback(
    () => setContributionGuideOpen(false),
    [],
  );

  const [communityMessages, setCommunityMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(Boolean(supabase));
  const [messagesError, setMessagesError] = useState(
    supabase ? "" : "Online data services are not available right now.",
  );

  const username = useMemo(
    () => profile?.username?.trim() || usernameFromUser(user),
    [profile?.username, user],
  );
  const isSignedIn = Boolean(user);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const wantsContribution =
      params.get("tab") === "submit" ||
      params.get("contribute") === "1" ||
      window.location.hash === "#submit-data";
    if (!wantsContribution) return undefined;
    const timer = window.setTimeout(() => {
      setActiveTab("submit");
      setOpenSubmitPanel("college");
      setScrollToContribution(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const toggleSubmitPanel = (panel) => {
    setOpenSubmitPanel((current) => (current === panel ? null : panel));
  };

  useEffect(() => {
    if (!scrollToContribution || activeTab !== "submit" || profileLoading) return;
    const timer = window.setTimeout(() => {
      const target = document.getElementById("submit-data");
      if (target) {
        const reduceMotion = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        target.scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
          block: "start",
        });
      }
      setScrollToContribution(false);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [activeTab, profileLoading, scrollToContribution]);

  useEffect(() => {
    if (!supabase) return;
    let mounted = true;
    supabase
      .from("community_messages")
      .select("id, username, display_name, message, created_at")
      .eq("show_on_website", true)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) {
          console.error("Community updates could not be loaded:", error.message);
          setMessagesError(
            "Community updates are temporarily unavailable. Please try again shortly.",
          );
        } else {
          setCommunityMessages(Array.isArray(data) ? data : []);
          setMessagesError("");
        }
        setMessagesLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const notifications = useMemo(
    () => buildCommunityMessages(communityMessages),
    [communityMessages],
  );

  useEffect(() => {
    if (!supabase) return;
    let mounted = true;
    supabase
      .from("institutes")
      .select("institute_id,institute_name")
      .order("institute_name")
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) {
          console.error("Institute options could not be loaded:", error.message);
          setInstitutesError(
            "Institute options are temporarily unavailable. Please try again shortly.",
          );
        } else {
          setInstitutes(Array.isArray(data) ? data : []);
          setInstitutesError("");
        }
        setInstitutesLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const setField = (field, value) =>
    setForm((previous) => ({ ...previous, [field]: value }));

  const setMessageField = (field, value) =>
    setMessageForm((previous) => ({ ...previous, [field]: value }));

  const openFeatureRequest = () => {
    setActiveTab("submit");
    setOpenSubmitPanel("note");
    window.setTimeout(() => {
      const target =
        document.getElementById("submit-note-panel") ??
        document.getElementById("submit-data");
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      target?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      });
    }, 120);
  };

  const signInHref = `/login?next=${encodeURIComponent(
    activeTab === "submit"
      ? "/info-board?tab=submit#submit-data"
      : "/info-board",
  )}`;

  const submitContribution = async (event) => {
    event.preventDefault();
    setSubmissionStatus(null);

    if (!supabase) {
      setSubmissionStatus({
        tone: "error",
        message:
          "Sharing is unavailable right now. Please try again shortly.",
      });
      return;
    }
    if (!user) {
      setSubmissionStatus({
        tone: "warning",
        message: "Please sign in before submitting community data.",
      });
      return;
    }
    if (user.isTestUser) {
      setSubmissionStatus({
        tone: "warning",
        message:
          "Community posts need a real account. The local demo account can browse but cannot submit.",
      });
      return;
    }

    const isOtherCollege = form.institute_id === OTHER_COLLEGE_VALUE;
    const customInstituteName = toTextOrNull(form.custom_institute_name);
    if (isOtherCollege && !customInstituteName) {
      setSubmissionStatus({
        tone: "warning",
        message: "Enter the new college name when 'Other College' is selected.",
      });
      return;
    }

    const textChecks = [
      ["Display name", form.display_name, INPUT_LIMITS.displayName],
      ["Custom college name", form.custom_institute_name, INPUT_LIMITS.instituteName],
      ["Weightage notes", form.weightage_notes, INPUT_LIMITS.submissionText],
      ["Slab notes", form.slab_notes, INPUT_LIMITS.submissionText],
      ["Diversity notes", form.diversity_notes, INPUT_LIMITS.submissionText],
      ["Interview questions", form.interview_questions, INPUT_LIMITS.submissionText],
      ["Message / Notes", form.notes, INPUT_LIMITS.submissionText],
      ["Source / URL", form.source, INPUT_LIMITS.submissionSource],
    ];
    for (const [label, value, max] of textChecks) {
      const error = validateMaxLength(label, value, max);
      if (error) {
        setSubmissionStatus({ tone: "warning", message: error });
        return;
      }
    }
    const sourceError = validateOptionalHttpUrl("Source link", form.source);
    if (sourceError) {
      setSubmissionStatus({ tone: "warning", message: sourceError });
      return;
    }

    const selectedInstitute = isOtherCollege
      ? null
      : institutes.find(
          (item) => String(item.institute_id) === String(form.institute_id),
        );

    const payload = {
      display_name: toTextOrNull(form.display_name),
      institute_id: selectedInstitute?.institute_id ?? null,
      institute_name: isOtherCollege
        ? customInstituteName
        : selectedInstitute?.institute_name ?? null,
      category: toTextOrNull(form.category),
      data_year: toNumberOrNull(form.data_year),
      fees: toNumberOrNull(form.fees),
      intake: toNumberOrNull(form.intake),
      intake_diversity: toNumberOrNull(form.intake_diversity),
      placement_percentage_2022: toNumberOrNull(
        form.placement_percentage_2022,
      ),
      avg_stipend_2022: toNumberOrNull(form.avg_stipend_2022),
      median_stipend_2022: toNumberOrNull(form.median_stipend_2022),
      placement_percentage_2023: toNumberOrNull(
        form.placement_percentage_2023,
      ),
      avg_stipend_2023: toNumberOrNull(form.avg_stipend_2023),
      median_stipend_2023: toNumberOrNull(form.median_stipend_2023),
      placement_percentage_2024: toNumberOrNull(
        form.placement_percentage_2024,
      ),
      avg_stipend_2024: toNumberOrNull(form.avg_stipend_2024),
      median_stipend_2024: toNumberOrNull(form.median_stipend_2024),
      placement_percentage_2025: toNumberOrNull(
        form.placement_percentage_2025,
      ),
      avg_stipend_2025: toNumberOrNull(form.avg_stipend_2025),
      median_stipend_2025: toNumberOrNull(form.median_stipend_2025),
      cat_cutoff_percentile: toNumberOrNull(form.cat_cutoff_percentile),
      composite_cutoff: toNumberOrNull(form.composite_cutoff),
      weightage_notes: toTextOrNull(form.weightage_notes),
      slab_notes: toTextOrNull(form.slab_notes),
      diversity_notes: toTextOrNull(form.diversity_notes),
      interview_questions: toTextOrNull(form.interview_questions),
      notes: toTextOrNull(form.notes),
      source: toTextOrNull(form.source),
    };

    const hasData = DATA_FIELDS.some((field) => isPresent(payload[field]));
    if (!hasData) {
      setSubmissionStatus({
        tone: "warning",
        message:
          "Add at least one metric, note, or source before submitting. You can put partial data in the Message / Notes box.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/community/submissions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });
      let result = null;
      try {
        result = await response.json();
      } catch {
        result = null;
      }
      if (!response.ok) {
        const error = new Error(
          result?.message || "The submission could not be saved. Please try again.",
        );
        error.userMessage = result?.message ?? "";
        throw error;
      }

      setSubmissionStatus({
        tone: "success",
        message:
          "Submission received for review. Approved entries appear on the Ranking Board.",
      });
      setForm({ ...EMPTY_FORM });
    } catch (submitError) {
      console.error("Submission could not be saved:", submitError?.message);
      setSubmissionStatus({
        tone: "error",
        message:
          submitError?.userMessage ||
          "The submission could not be saved. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const submitMessage = async (event) => {
    event.preventDefault();
    setMessageStatus(null);

    if (!supabase) {
      setMessageStatus({
        tone: "error",
        message:
          "Sharing is unavailable right now. Please try again shortly.",
      });
      return;
    }
    if (!user) {
      setMessageStatus({
        tone: "warning",
        message: "Please sign in before sending a community message.",
      });
      return;
    }
    if (user.isTestUser) {
      setMessageStatus({
        tone: "warning",
        message:
          "Community posts need a real account. The local demo account can browse but cannot submit.",
      });
      return;
    }

    const message = toTextOrNull(messageForm.message);
    if (!message) {
      setMessageStatus({
        tone: "warning",
        message: "Write a message before sending it to the board.",
      });
      return;
    }
    const messageLengthError = validateMaxLength(
      "Message",
      message,
      INPUT_LIMITS.communityMessage,
    );
    if (messageLengthError) {
      setMessageStatus({ tone: "warning", message: messageLengthError });
      return;
    }
    const displayNameError = validateMaxLength(
      "Display name",
      messageForm.display_name ?? "",
      INPUT_LIMITS.displayName,
    );
    if (displayNameError) {
      setMessageStatus({ tone: "warning", message: displayNameError });
      return;
    }

    setMessageSubmitting(true);
    try {
      const response = await fetch("/api/community/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          display_name: toTextOrNull(messageForm.display_name),
          message,
        }),
      });
      let result = null;
      try {
        result = await response.json();
      } catch {
        result = null;
      }
      if (!response.ok) {
        const error = new Error(
          result?.message || "Your note could not be saved. Please try again.",
        );
        error.userMessage = result?.message ?? "";
        throw error;
      }

      setMessageStatus({
        tone: "success",
        message:
          "Message submitted for review. Approved messages appear on the Ranking Board.",
      });
      setMessageForm({ ...EMPTY_MESSAGE_FORM });
    } catch (submitError) {
      console.error("Message could not be saved:", submitError?.message);
      setMessageStatus({
        tone: "error",
        message:
          submitError?.userMessage || "Your note could not be saved. Please try again.",
      });
    } finally {
      setMessageSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen pb-16">
      <PageHeader
        title="Help keep the college data honest"
        description="See how the estimates are made, share college details you have checked, and send a note to other aspirants. You need an account to post so the community stays useful and spam-free."
        actions={
          <Link href="/" className="btn-primary">
            Open calculator
          </Link>
        }
      >
        <div
          className="mt-5 -mx-2 flex gap-2 overflow-x-auto p-2 thin-scrollbar"
          role="tablist"
          aria-label="Community page tabs"
        >
          {TABS.map((tab) => (
            <button
              key={tab.id}
              id={`community-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`community-panel-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-11 shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                activeTab === tab.id
                  ? "bg-slate-900 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </PageHeader>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div
          key={activeTab}
          id={`community-panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`community-tab-${activeTab}`}
          tabIndex={0}
          className="reveal-up outline-none"
        >
        {institutesError && activeTab === "submit" && (
          <InlineAlert tone="error" title="Institute list unavailable" className="mb-5">
            {institutesError}
          </InlineAlert>
        )}

        {activeTab === "overview" && (
          <div className="space-y-6">
            <Card className="border-amber-200 bg-amber-50/70 p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="max-w-4xl text-sm leading-6 text-amber-950">
                    {RANKING_ANNOUNCEMENT}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("submit");
                    setOpenSubmitPanel("note");
                  }}
                  className="btn-secondary shrink-0"
                >
                  Share a note
                </button>
              </div>
            </Card>

            <MilestoneSection onRequestFeature={openFeatureRequest} />

            <Card className="overflow-hidden">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-950">
                    Notes from the community
                  </h2>
                  <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">
                    Updates, corrections, and messages shared by members. New posts are
                    checked before they appear here.
                  </p>
                </div>
                <StatusPill tone="indigo">
                  {notifications.length} note
                  {notifications.length === 1 ? "" : "s"}
                </StatusPill>
              </div>
              {messagesLoading ? (
                <div className="p-5">
                  <Skeleton className="h-28 w-full" />
                </div>
              ) : messagesError ? (
                <div className="p-5">
                  <InlineAlert tone="warning" title="Notes unavailable">
                    {messagesError}
                  </InlineAlert>
                </div>
              ) : (
                <MessageLeaderboard
                  rows={notifications}
                  signedIn={isSignedIn}
                  checkingAuth={profileLoading}
                />
              )}
            </Card>

            <section className="grid gap-4 lg:grid-cols-[1.2fr_.8fr]">
              <Card className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <h2 className="text-xl font-bold tracking-[-0.02em] text-slate-950">
                    How your chances are worked out
                  </h2>
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-[color:var(--ring)]">
                    <ChartIcon className="h-5 w-5" />
                  </span>
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {[
                    [
                      "01",
                      "Check basic eligibility",
                      "We first check whether you meet the minimum sectional and academic requirements for each college.",
                    ],
                    [
                      "02",
                      "Use published weightings",
                      "Each college gives different weight to past marks, work experience, CAT score, and other factors. We use the weights available for that college.",
                    ],
                    [
                      "03",
                      "Add extra points",
                      "Where a college gives points for diversity or other profile details, those are added as published.",
                    ],
                    [
                      "04",
                      "Work backwards from GD/PI",
                      "If the final cutoff is known, we estimate the GD/PI score that could be needed to reach it.",
                    ],
                  ].map(([number, title, copy]) => (
                    <div
                      key={number}
                      className="rounded-xl border border-slate-100 bg-slate-50/60 p-3"
                    >
                      <div className="flex items-center gap-2">
                        <span className="grid h-6 w-6 place-items-center rounded-md bg-slate-900 text-[9px] font-black text-white">
                          {number}
                        </span>
                        <p className="text-xs font-bold text-slate-800">{title}</p>
                      </div>
                      <p className="mt-2 text-[11px] leading-5 text-slate-500">
                        {copy}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="surface-dark overflow-hidden p-6">
                <h2 className="text-2xl font-black tracking-[-0.03em]">
                  Why this can stay free
                </h2>
                <p className="mt-3 text-sm leading-6 text-slate-300">
                  There are no ads or paid rankings here, and your details are never
                  sold. This project grows through time and corrections shared by
                  aspirants like you. If it helped you, share what you know or support
                  the running costs.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <StatusPill tone="emerald">Built by aspirants</StatusPill>
                  <StatusPill tone="sky">No ads or data selling</StatusPill>
                </div>
                <div className="mt-6 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("submit");
                      setOpenSubmitPanel("college");
                    }}
                    className="btn-primary"
                  >
                    Share college details
                  </button>
                  <Link
                    href="/about#donate"
                    className="inline-flex items-center justify-center rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/15"
                  >
                    Support the project
                  </Link>
                </div>
                <p className="mt-4 text-[10px] leading-4 text-slate-400">
                  CAT Helper is an independent project and is not connected with IIMs,
                  CAT, or any admission authority.
                </p>
              </Card>
            </section>

            <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Supporters &amp; contributors board
                </p>
                <p className="mt-0.5 text-xs leading-5 text-slate-500">
                  See everyone who has supported the project or shared approved college
                  details, along with notes from the community.
                </p>
              </div>
              <Link href="/ranking-board" className="btn-primary shrink-0">
                Open community board
              </Link>
            </Card>
          </div>
        )}

        {activeTab === "submit" && (
          <div className="space-y-6">
            {profileLoading ? (
              <Card className="p-6">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="mt-3 h-4 w-80" />
              </Card>
            ) : !isSignedIn ? (
              <Card id="submit-data" className="p-6 sm:p-8">
                <div className="grid gap-6 lg:grid-cols-[1.05fr_.95fr] lg:items-center">
                  <div className="max-w-2xl">
                    <h2 className="text-2xl font-black tracking-[-0.03em] text-slate-950">
                      Sign in to share with the community
                    </h2>
                    <p className="mt-3 text-sm leading-6 text-slate-600">
                      An account keeps bots and spam out, saves your details for next
                      time, and lets you share college information and notices as a real
                      member. Sign in, then come back here.
                    </p>
                    <div className="mt-5 flex flex-wrap gap-3">
                      <Link href={signInHref} className="btn-primary">
                        Sign in or create account
                      </Link>
                      <Link href="/ranking-board" className="btn-secondary">
                        See community board
                      </Link>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">
                      With a free account
                    </p>
                    <ul className="mt-3 space-y-2.5 text-sm leading-6 text-slate-700">
                      {[
                        "Your scores and profile saved for next time",
                        "Detailed score breakdowns for every college",
                        "Share verified college details and community notes",
                      ].map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700">
                            <CheckIcon className="h-3 w-3" />
                          </span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Card>
            ) : (
              <>
                <Card className="border-indigo-200 bg-indigo-50/40 p-4">
                  <p className="text-xs leading-6 text-slate-700">
                    Signed in as{" "}
                    <span className="font-bold text-slate-900">
                      {username || user.email}
                    </span>
                    . Your username is filled in automatically. Add an optional display
                    name if you want a different name shown publicly.
                  </p>
                </Card>

                <Card id="submit-note" className="overflow-hidden">
                  <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-xl font-bold tracking-[-0.02em] text-slate-950">
                          Share a note with the community
                        </h2>
                        <StatusPill tone="amber">Checked before posting</StatusPill>
                      </div>
                      <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                        Useful updates, corrections, or tips other aspirants should know.
                        Your note stays private until it is checked and approved.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSubmitPanel("note")}
                      aria-expanded={openSubmitPanel === "note"}
                      aria-controls="submit-note-panel"
                      className="btn-secondary min-h-11 shrink-0 whitespace-nowrap"
                    >
                      {openSubmitPanel === "note" ? "Hide note form" : "Write a note"}
                      <ChevronDownIcon
                        className={`h-3.5 w-3.5 transition-transform ${
                          openSubmitPanel === "note" ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </div>

                  {openSubmitPanel === "note" && (
                    <div
                      id="submit-note-panel"
                      className="reveal-up border-t border-slate-100 px-5 pb-5 pt-4 sm:px-6 sm:pb-6"
                    >
                      <form onSubmit={submitMessage} className="space-y-4">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <TextField
                            label="Username (filled in)"
                            value={username}
                            readOnly
                          />
                          <TextField
                            label="Display name (optional)"
                            value={messageForm.display_name}
                            onChange={(value) =>
                              setMessageField("display_name", value)
                            }
                            placeholder="Name shown publicly"
                            maxLength={INPUT_LIMITS.displayName}
                          />
                        </div>
                        <TextAreaField
                          label="Your note"
                          value={messageForm.message}
                          onChange={(value) => setMessageField("message", value)}
                          rows={4}
                          maxLength={INPUT_LIMITS.communityMessage}
                        />
                        {messageStatus && (
                          <InlineAlert tone={messageStatus.tone}>
                            {messageStatus.message}
                          </InlineAlert>
                        )}
                        <button
                          type="submit"
                          disabled={messageSubmitting}
                          className="btn-primary"
                        >
                          {messageSubmitting ? "Sending…" : "Send note"}
                        </button>
                      </form>
                    </div>
                  )}
                </Card>

                <Card id="submit-data" className="overflow-hidden scroll-mt-24">
                  <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-xl font-bold tracking-[-0.02em] text-slate-950">
                          Share college details you know
                        </h2>
                        <StatusPill tone="amber">Checked by hand</StatusPill>
                        <StatusPill tone="slate">Approved before posting</StatusPill>
                      </div>
                      <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                        Submit a correction, fill in a missing detail, or add a college
                        that is not listed yet. Fill in only what you know and leave the
                        rest blank. You need to be signed in so we can check and credit
                        your contribution.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        ref={contributionGuideButtonRef}
                        type="button"
                        onClick={() => setContributionGuideOpen(true)}
                        aria-label="How to add or correct college details"
                        title="How to add or correct college details"
                        aria-haspopup="dialog"
                        className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-indigo-200 bg-white text-base font-black text-indigo-700 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50"
                      >
                        ?
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSubmitPanel("college")}
                        aria-expanded={openSubmitPanel === "college"}
                        aria-controls="submit-data-panel"
                        className="btn-secondary min-h-11 shrink-0 whitespace-nowrap"
                      >
                        {openSubmitPanel === "college"
                          ? "Hide form"
                          : "Add or correct details"}
                        <ChevronDownIcon
                          className={`h-3.5 w-3.5 transition-transform ${
                            openSubmitPanel === "college" ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {openSubmitPanel === "college" && (
                    <div
                      id="submit-data-panel"
                      className="reveal-up border-t border-slate-100 px-5 pb-5 pt-4 sm:px-6 sm:pb-6"
                    >
                      <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs leading-6 text-amber-900">
                        Short on time? Just add what you know in the{" "}
                        <span className="font-bold">Message / Notes</span> box below. A
                        source link helps us check it faster, so include one whenever
                        possible.
                      </div>

                      <form onSubmit={submitContribution} className="mt-5 space-y-6">
                    <section>
                      <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                        About you
                      </h3>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <TextField
                          label="Username (filled in)"
                          value={username}
                          readOnly
                        />
                        <TextField
                          label="Display name (optional)"
                          value={form.display_name}
                          onChange={(value) => setField("display_name", value)}
                          placeholder="Name shown publicly"
                          maxLength={INPUT_LIMITS.displayName}
                        />
                        <div className="block">
                          <label
                            htmlFor="contribution-institute"
                            className="field-label"
                          >
                            Institute
                          </label>
                          {institutesLoading ? (
                            <Skeleton className="mt-1.5 h-[42px] w-full" />
                          ) : (
                            <select
                              id="contribution-institute"
                              aria-label="Select institute for contribution"
                              value={form.institute_id}
                              onChange={(event) =>
                                setField("institute_id", event.target.value)
                              }
                              className="field mt-1.5"
                            >
                              <option value={OTHER_COLLEGE_VALUE}>
                                Other College
                              </option>
                              {institutes.map((item) => (
                                <option
                                  key={item.institute_id}
                                  value={item.institute_id}
                                >
                                  {displayText(item.institute_name)}
                                </option>
                              ))}
                            </select>
                          )}
                          <p className="mt-1.5 text-[10px] leading-4 text-slate-500">
                            {form.institute_id === OTHER_COLLEGE_VALUE
                              ? "Adding a new college: enter its name in the New college name field and share any details you have."
                              : form.institute_id
                                ? "Correcting or adding details for this college: update the boxes you know, or explain the correction in Message / notes."
                                : "Pick a listed college to correct or add details, or choose Other College to add a new one."}
                          </p>
                        </div>
                        <label className="block">
                          <span className="field-label">Category</span>
                          <select
                            aria-label="Select category for contribution"
                            value={form.category}
                            onChange={(event) =>
                              setField("category", event.target.value)
                            }
                            className="field mt-1.5"
                          >
                            {CATEGORY_OPTIONS.map((category) => (
                              <option key={category || "none"} value={category}>
                                {category || "Not specified"}
                              </option>
                            ))}
                          </select>
                        </label>
                        {form.institute_id === OTHER_COLLEGE_VALUE && (
                          <TextField
                            label="New college name"
                            value={form.custom_institute_name}
                            onChange={(value) =>
                              setField("custom_institute_name", value)
                            }
                            placeholder="Type the new college name"
                            className="sm:col-span-2"
                            maxLength={INPUT_LIMITS.instituteName}
                          />
                        )}
                        <NumberField
                          label="Year of data"
                          value={form.data_year}
                          onChange={(value) => setField("data_year", value)}
                          placeholder="2025"
                        />
                      </div>
                    </section>

                    <section className="border-t border-slate-100 pt-5">
                      <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                        Fees &amp; seats
                      </h3>
                      <div className="mt-3 grid gap-3 sm:grid-cols-3">
                        <NumberField
                          label="Fees (INR)"
                          value={form.fees}
                          onChange={(value) => setField("fees", value)}
                          placeholder="Optional"
                        />
                        <NumberField
                          label="Total seats"
                          value={form.intake}
                          onChange={(value) => setField("intake", value)}
                          placeholder="Optional"
                        />
                        <NumberField
                          label="Diversity intake (%)"
                          value={form.intake_diversity}
                          onChange={(value) =>
                            setField("intake_diversity", value)
                          }
                          placeholder="Optional"
                        />
                      </div>
                    </section>

                    <section className="border-t border-slate-100 pt-5">
                      <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                        Placements &amp; stipends (2022–2025)
                      </h3>
                      <div className="mt-3 grid gap-3 md:grid-cols-2">
                        {YEARS.map((year) => (
                          <div
                            key={year}
                            className="rounded-xl border border-slate-100 bg-slate-50/50 p-3"
                          >
                            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-indigo-600">
                              {year}
                            </p>
                            <div className="mt-2 grid grid-cols-3 gap-2">
                              <NumberField
                                label="Placement rate (%)"
                                value={form[`placement_percentage_${year}`]}
                                onChange={(value) =>
                                  setField(`placement_percentage_${year}`, value)
                                }
                              />
                              <NumberField
                                label="Avg stipend"
                                value={form[`avg_stipend_${year}`]}
                                onChange={(value) =>
                                  setField(`avg_stipend_${year}`, value)
                                }
                              />
                              <NumberField
                                label="Median stipend"
                                value={form[`median_stipend_${year}`]}
                                onChange={(value) =>
                                  setField(`median_stipend_${year}`, value)
                                }
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>

                    <section className="border-t border-slate-100 pt-5">
                      <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                        Cutoffs &amp; preparation details
                      </h3>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <NumberField
                          label="Percentile / composite score cutoff for PI"
                          value={form.cat_cutoff_percentile}
                          onChange={(value) =>
                            setField("cat_cutoff_percentile", value)
                          }
                          placeholder="Optional"
                        />
                        <NumberField
                          label="Final composite score cutoff"
                          value={form.composite_cutoff}
                          onChange={(value) =>
                            setField("composite_cutoff", value)
                          }
                          placeholder="Optional"
                        />
                        <TextAreaField
                          label="Selection weightage notes"
                          value={form.weightage_notes}
                          onChange={(value) => setField("weightage_notes", value)}
                          maxLength={INPUT_LIMITS.submissionText}
                        />
                        <TextAreaField
                          label="Academic slab notes"
                          value={form.slab_notes}
                          onChange={(value) => setField("slab_notes", value)}
                          maxLength={INPUT_LIMITS.submissionText}
                        />
                        <TextAreaField
                          label="Diversity notes"
                          value={form.diversity_notes}
                          onChange={(value) => setField("diversity_notes", value)}
                          maxLength={INPUT_LIMITS.submissionText}
                        />
                        <TextAreaField
                          label="Interview questions"
                          value={form.interview_questions}
                          onChange={(value) =>
                            setField("interview_questions", value)
                          }
                          rows={4}
                          maxLength={INPUT_LIMITS.submissionText}
                        />
                        <TextAreaField
                          label="Message / notes (corrections & extra details)"
                          value={form.notes}
                          onChange={(value) => setField("notes", value)}
                          rows={4}
                          maxLength={INPUT_LIMITS.submissionText}
                        />
                        <TextAreaField
                          label="Source link"
                          value={form.source}
                          onChange={(value) => setField("source", value)}
                          rows={3}
                          maxLength={INPUT_LIMITS.submissionSource}
                        />
                      </div>
                    </section>

                    {submissionStatus && (
                      <InlineAlert tone={submissionStatus.tone}>
                        {submissionStatus.message}
                      </InlineAlert>
                    )}

                    <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="btn-primary"
                      >
                        {submitting ? "Sending…" : "Send for review"}
                      </button>
                      <p className="text-[11px] leading-5 text-slate-400">
                        Your details stay private until checked and approved. Add a
                        source link whenever possible.
                      </p>
                    </div>
                      </form>
                    </div>
                  )}
                </Card>
              </>
            )}
          </div>
        )}
        </div>
      </div>

      <HelpGuideDialog
        open={contributionGuideOpen}
        onClose={closeContributionGuide}
        returnFocusRef={contributionGuideButtonRef}
        dialogTitleId="contribution-guide-title"
        title="Adding or correcting college details"
        intro="Use the same form for corrections, missing details, and new colleges."
        steps={CONTRIBUTION_GUIDE_STEPS}
        tips={CONTRIBUTION_GUIDE_TIPS}
        tipsTitle="Tips for faster review"
        closeLabel="Close contribution guide"
      />
    </main>
  );
}
