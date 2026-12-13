"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/utils/supabaseClient";
import {
  Card,
  InlineAlert,
  PageHeader,
  Skeleton,
  StatusPill,
} from "@/components/ui";
import {
  displayText,
  formatCurrency,
  formatInteger,
} from "@/utils/format";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "submit", label: "Submit Data" },
  { id: "rankings", label: "Rankings" },
];

const CATEGORY_OPTIONS = ["", "GEN", "OBC", "EWS", "SC", "ST", "PWD"];

const CONTRIBUTION_FIELDS = [
  "fees",
  "intake",
  "intake_diversity",
  "placement_percentage_2022",
  "avg_stipend_2022",
  "median_stipend_2022",
  "placement_percentage_2023",
  "avg_stipend_2023",
  "median_stipend_2023",
  "placement_percentage_2024",
  "avg_stipend_2024",
  "median_stipend_2024",
  "placement_percentage_2025",
  "avg_stipend_2025",
  "median_stipend_2025",
  "cat_cutoff_percentile",
  "composite_cutoff",
  "weightage_notes",
  "slab_notes",
  "diversity_notes",
  "interview_questions",
  "notes",
  "source",
];

const EMPTY_FORM = {
  submitter_email: "",
  institute_id: "",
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

const SUBMISSION_SELECT = [
  "submitter_email",
  "user_id",
  "institute_id",
  "institute_name",
  "category",
  "data_year",
  "fees",
  "intake",
  "intake_diversity",
  ...["2022", "2023", "2024", "2025"].flatMap((year) => [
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
  "status",
  "review_flag",
  "created_at",
  "updated_at",
].join(",");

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

function formatDateTime(value) {
  if (!isPresent(value)) return "N/A";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "N/A";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function toTimestamp(value) {
  if (!isPresent(value)) return 0;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function firstText(...values) {
  for (const value of values) {
    const text = toTextOrNull(value);
    if (text) return text;
  }
  return "";
}

function buildDonationRankings(rows) {
  const map = new Map();
  (Array.isArray(rows) ? rows : []).forEach((row) => {
    const name = toTextOrNull(row?.donor_name) ?? "Anonymous";
    const key = name.toLowerCase();
    const amount = toNumberOrNull(row?.amount);
    const submittedAt = row?.submitted_at ?? null;
    const message = toTextOrNull(row?.message);

    let entry = map.get(key);
    if (!entry) {
      entry = {
        name,
        amount: 0,
        hasAmount: false,
        donationCount: 0,
        message: message ?? "",
        submittedAt,
      };
      map.set(key, entry);
    }

    entry.donationCount += 1;
    if (amount !== null) {
      entry.amount += amount;
      entry.hasAmount = true;
    }
    if (
      message &&
      (!entry.message ||
        toTimestamp(submittedAt) >= toTimestamp(entry.submittedAt))
    ) {
      entry.message = message;
    }
    if (toTimestamp(submittedAt) > toTimestamp(entry.submittedAt)) {
      entry.submittedAt = submittedAt;
    }
  });

  return [...map.values()].sort(
    (left, right) =>
      (right.hasAmount ? right.amount : -1) -
        (left.hasAmount ? left.amount : -1) ||
      right.donationCount - left.donationCount ||
      toTimestamp(right.submittedAt) - toTimestamp(left.submittedAt),
  );
}

function buildContributionRankings(rows) {
  const map = new Map();
  (Array.isArray(rows) ? rows : []).forEach((row) => {
    const submitter =
      toTextOrNull(row?.submitter_email) ??
      toTextOrNull(row?.user_id) ??
      "Anonymous contributor";
    const key = submitter.toLowerCase();
    const detailCount = CONTRIBUTION_FIELDS.filter((field) =>
      isPresent(row?.[field]),
    ).length;
    const date = row?.updated_at ?? row?.created_at ?? null;
    const note = firstText(
      row?.notes,
      row?.weightage_notes,
      row?.interview_questions,
      row?.source,
      row?.slab_notes,
      row?.diversity_notes,
    );

    let entry = map.get(key);
    if (!entry) {
      entry = {
        submitter,
        entryCount: 0,
        detailCount: 0,
        note: "",
        latestDate: date,
        institutes: new Set(),
        sources: new Set(),
      };
      map.set(key, entry);
    }

    entry.entryCount += 1;
    entry.detailCount += detailCount;
    if (note && (!entry.note || toTimestamp(date) >= toTimestamp(entry.latestDate))) {
      entry.note = note;
    }
    if (toTimestamp(date) > toTimestamp(entry.latestDate)) {
      entry.latestDate = date;
    }
    const institute = toTextOrNull(row?.institute_name);
    if (institute) entry.institutes.add(institute);
    const source = toTextOrNull(row?.source);
    if (source) entry.sources.add(source);
  });

  return [...map.values()]
    .map((entry) => ({
      ...entry,
      institutes: [...entry.institutes],
      sources: [...entry.sources],
    }))
    .sort(
      (left, right) =>
        right.detailCount - left.detailCount ||
        right.entryCount - left.entryCount ||
        toTimestamp(right.latestDate) - toTimestamp(left.latestDate),
    );
}

function DonationLeaderboard({ rows = [], scrollable = false }) {
  if (!rows.length) {
    return (
      <p className="px-5 py-8 text-center text-sm text-slate-500">
        No public donations to display yet.
      </p>
    );
  }

  return (
    <div className={`overflow-x-auto thin-scrollbar ${scrollable ? "max-h-[60vh] overflow-y-auto" : ""}`}>
      <table className="w-full min-w-[760px] text-left text-xs">
        <thead className="sticky top-0 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
          <tr>
            <th className="px-4 py-2.5">Rank</th>
            <th className="px-4 py-2.5">Donor</th>
            <th className="px-4 py-2.5 text-right">Amount</th>
            <th className="px-4 py-2.5">Message</th>
            <th className="px-4 py-2.5 text-right">Submitted</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row, index) => (
            <tr key={`${row.name}-${index}`} className="align-top">
              <td className="px-4 py-3">
                <span className="grid h-7 w-7 place-items-center rounded-lg border border-indigo-100 bg-indigo-50 text-[10px] font-black text-indigo-700">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </td>
              <td className="px-4 py-3">
                <p className="font-bold text-slate-800">{row.name}</p>
                <p className="text-[10px] text-slate-400">
                  {formatInteger(row.donationCount)} donation
                  {row.donationCount === 1 ? "" : "s"}
                </p>
              </td>
              <td className="px-4 py-3 text-right font-bold tabular-nums text-slate-800">
                {row.hasAmount ? formatCurrency(row.amount) : "N/A"}
              </td>
              <td className="max-w-[280px] px-4 py-3 text-slate-600">
                <p className="line-clamp-2" title={row.message || undefined}>
                  {row.message || "—"}
                </p>
              </td>
              <td className="px-4 py-3 text-right text-[10px] text-slate-500">
                {formatDateTime(row.submittedAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ContributionLeaderboard({ rows = [], scrollable = false }) {
  if (!rows.length) {
    return (
      <p className="px-5 py-8 text-center text-sm text-slate-500">
        No public contribution rankings yet.
      </p>
    );
  }

  return (
    <div className={`overflow-x-auto thin-scrollbar ${scrollable ? "max-h-[60vh] overflow-y-auto" : ""}`}>
      <table className="w-full min-w-[880px] text-left text-xs">
        <thead className="sticky top-0 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
          <tr>
            <th className="px-4 py-2.5">Rank</th>
            <th className="px-4 py-2.5">Contributor</th>
            <th className="px-4 py-2.5">Contributions</th>
            <th className="px-4 py-2.5">Notes / context</th>
            <th className="px-4 py-2.5 text-right">Updated</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row, index) => (
            <tr key={`${row.submitter}-${index}`} className="align-top">
              <td className="px-4 py-3">
                <span className="grid h-7 w-7 place-items-center rounded-lg border border-emerald-100 bg-emerald-50 text-[10px] font-black text-emerald-700">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </td>
              <td className="px-4 py-3">
                <p className="max-w-[190px] truncate font-bold text-slate-800" title={row.submitter}>
                  {row.submitter}
                </p>
              </td>
              <td className="px-4 py-3">
                <p className="font-bold text-slate-700">
                  {formatInteger(row.detailCount)} data points
                </p>
                <p className="text-[10px] text-slate-400">
                  {formatInteger(row.entryCount)} submission
                  {row.entryCount === 1 ? "" : "s"}
                </p>
              </td>
              <td className="max-w-[330px] px-4 py-3">
                <p className="line-clamp-2 text-slate-600" title={row.note || undefined}>
                  {row.note || "—"}
                </p>
                <p className="mt-1 line-clamp-1 text-[10px] text-slate-400">
                  {row.institutes.length ? row.institutes.join(", ") : "Institute not specified"}
                </p>
                {row.sources.length > 0 && (
                  <p className="line-clamp-1 text-[10px] text-slate-400">
                    Source: {row.sources.join(", ")}
                  </p>
                )}
              </td>
              <td className="px-4 py-3 text-right text-[10px] text-slate-500">
                {formatDateTime(row.latestDate)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  type = "text",
  placeholder = "",
  className = "",
}) {
  return (
    <label className={`block ${className}`}>
      <span className="field-label">{label}</span>
      <input
        type={type}
        step={type === "number" ? "any" : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="field mt-1.5"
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

function TextAreaField({ label, value, onChange, rows = 3 }) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <textarea
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="field mt-1.5 leading-6"
      />
    </label>
  );
}

function LeaderboardCard({
  title,
  description,
  count,
  loading,
  error,
  empty,
  children,
}) {
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-lg font-bold text-slate-950">{title}</h2>
          <p className="mt-1 max-w-xl text-xs leading-5 text-slate-500">
            {description}
          </p>
        </div>
        <StatusPill tone="indigo">{count} ranked</StatusPill>
      </div>
      {loading ? (
        <div className="p-5">
          <Skeleton className="h-40 w-full" />
        </div>
      ) : error ? (
        <div className="p-5">
          <InlineAlert tone="warning" title="Leaderboard unavailable">
            {error}
          </InlineAlert>
        </div>
      ) : empty ? (
        <p className="px-5 py-8 text-center text-sm text-slate-500">{empty}</p>
      ) : (
        children
      )}
    </Card>
  );
}

export default function InfoBoard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [institutes, setInstitutes] = useState([]);
  const [institutesLoading, setInstitutesLoading] = useState(Boolean(supabase));
  const [institutesError, setInstitutesError] = useState(
    supabase ? "" : "Supabase environment variables are not configured.",
  );

  const [donations, setDonations] = useState([]);
  const [donationsLoading, setDonationsLoading] = useState(Boolean(supabase));
  const [donationsError, setDonationsError] = useState(
    supabase ? "" : "Supabase environment variables are not configured.",
  );

  const [submissions, setSubmissions] = useState([]);
  const [submissionsLoading, setSubmissionsLoading] = useState(Boolean(supabase));
  const [submissionsError, setSubmissionsError] = useState(
    supabase ? "" : "Supabase environment variables are not configured.",
  );

  const [refreshToken, setRefreshToken] = useState(0);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [status, setStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    let mounted = true;
    supabase
      .from("institutes")
      .select("institute_id,institute_name")
      .order("institute_name")
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) setInstitutesError(error.message);
        else {
          setInstitutes(Array.isArray(data) ? data : []);
          setInstitutesError("");
        }
        setInstitutesLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let mounted = true;
    supabase
      .from("donations")
      .select("id,donor_name,amount,message,submitted_at,show_on_website")
      .order("amount", { ascending: false })
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) setDonationsError(error.message);
        else {
          // Testing-friendly public visibility: null/undefined flags are
          // included. Change to `row.show_on_website === true` to enforce a
          // strict opt-in before public display.
          setDonations(
            (Array.isArray(data) ? data : []).filter(
              (row) => row.show_on_website !== false,
            ),
          );
          setDonationsError("");
        }
        setDonationsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [refreshToken]);

  useEffect(() => {
    if (!supabase) return;
    let mounted = true;
    supabase
      .from("community_submissions")
      .select(SUBMISSION_SELECT)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) setSubmissionsError(error.message);
        else {
          setSubmissions(Array.isArray(data) ? data : []);
          setSubmissionsError("");
        }
        setSubmissionsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [refreshToken]);

  const donationRankings = useMemo(
    () => buildDonationRankings(donations),
    [donations],
  );
  const contributionRankings = useMemo(
    () => buildContributionRankings(submissions),
    [submissions],
  );

  const setField = (field, value) =>
    setForm((previous) => ({ ...previous, [field]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setStatus(null);

    if (!supabase) {
      setStatus({
        tone: "error",
        message: "Supabase is not configured, so submissions cannot be saved yet.",
      });
      return;
    }

    setSubmitting(true);
    try {
      let session = null;
      try {
        const { data } = await supabase.auth.getSession();
        session = data?.session ?? null;
      } catch {
        // No login gate for testing. Guest submissions remain possible.
      }

      const selectedInstitute = institutes.find(
        (item) => String(item.institute_id) === String(form.institute_id),
      );
      const payload = {
        submitter_email: toTextOrNull(form.submitter_email),
        // No auth gate during testing: signed-in users are attributed, while
        // guests submit with a null user_id instead of being redirected.
        user_id: session?.user?.id ?? null,
        institute_id: selectedInstitute?.institute_id ?? null,
        institute_name: selectedInstitute?.institute_name ?? null,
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
        status: "pending",
        review_flag: false,
      };

      const hasData = Object.entries(payload).some(
        ([key, value]) =>
          ![
            "submitter_email",
            "user_id",
            "institute_id",
            "institute_name",
            "category",
            "data_year",
            "status",
            "review_flag",
          ].includes(key) && value !== null,
      );
      if (!hasData) {
        setStatus({
          tone: "warning",
          message:
            "Add at least one metric, note, or source before submitting. All data fields are optional, but an empty entry cannot be reviewed.",
        });
        return;
      }

      const { error } = await supabase
        .from("community_submissions")
        .insert(payload);
      if (error) throw error;

      setStatus({
        tone: "success",
        message:
          "Submission received for review. Thank you for improving the dataset.",
      });
      setForm({ ...EMPTY_FORM });
      setRefreshToken((token) => token + 1);
    } catch (submitError) {
      setStatus({
        tone: "error",
        message:
          submitError.message ||
          "The submission could not be saved. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen pb-16">
      <PageHeader
        eyebrow="Methodology, rankings & community data"
        title="Transparent data, built in public"
        description="Understand how predictions are assembled, see donor and contributor leaderboards, and submit partial verified data without a login gate while the workflow is being tested."
        actions={
          <>
            <button
              type="button"
              onClick={() => setActiveTab("rankings")}
              className="btn-secondary"
            >
              View rankings
            </button>
            <Link href="/" className="btn-primary">
              Run a prediction
            </Link>
          </>
        }
      >
        <div
          className="mt-6 flex gap-2 overflow-x-auto pb-1 thin-scrollbar"
          role="tablist"
          aria-label="Information board views"
        >
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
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
        {institutesError && (
          <InlineAlert tone="error" title="Institute list unavailable" className="mb-5">
            {institutesError}
          </InlineAlert>
        )}

        {activeTab === "overview" && (
          <div className="space-y-6">
            <section className="grid gap-4 lg:grid-cols-[1.2fr_.8fr]">
              <Card className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">
                      How predictions work
                    </p>
                    <h2 className="mt-1 text-xl font-bold tracking-[-0.02em] text-slate-950">
                      Every number has a rule
                    </h2>
                  </div>
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-lg text-indigo-600">
                    ƒ
                  </span>
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {[
                    [
                      "01",
                      "Eligibility first",
                      "Sectional and academic cutoffs are checked before any score is shown.",
                    ],
                    [
                      "02",
                      "Only 100%+ is scaled",
                      "Weights at or below 100% are applied as written; only pools above 100% are rescaled.",
                    ],
                    [
                      "03",
                      "Diversity is additive",
                      "Matching gender and education rows add their published bonus points.",
                    ],
                    [
                      "04",
                      "GD/PI is solved backwards",
                      "The target composite cutoff determines the GD/PI performance needed.",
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

              <Card className="overflow-hidden border-indigo-200 bg-gradient-to-br from-indigo-700 via-indigo-600 to-indigo-800 p-6 text-white">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-200">
                  Support CAT Helper
                </p>
                <h2 className="mt-2 text-2xl font-black tracking-[-0.03em]">
                  Keep the archive independent.
                </h2>
                <p className="mt-3 text-sm leading-6 text-indigo-100">
                  Hosting, verification, and cleanup of community data take time.
                  Contributions and verified corrections keep the platform free for
                  the next aspirant.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <StatusPill tone="emerald">Community-verified</StatusPill>
                  <StatusPill tone="sky">No paid rankings</StatusPill>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("submit")}
                  className="mt-6 inline-flex items-center justify-center rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-50"
                >
                  Contribute data
                </button>
                <p className="mt-4 text-[10px] leading-4 text-indigo-200">
                  CAT Helper is an independent analytics project and is not affiliated
                  with IIMs, CAT, or any admission authority.
                </p>
              </Card>
            </section>

            <div>
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-600">
                    Community leaderboards
                  </p>
                  <h2 className="mt-1 text-2xl font-black tracking-[-0.03em] text-slate-950">
                    Top 10 supporters &amp; contributors
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("rankings")}
                  className="btn-ghost"
                >
                  View full rankings →
                </button>
              </div>
              <div className="grid gap-4 xl:grid-cols-2">
                <LeaderboardCard
                  title="Top 10 donations"
                  description="Ranked by total donation amount. Donations with show_on_website = false are excluded."
                  count={donationRankings.length}
                  loading={donationsLoading}
                  error={donationsError}
                  empty="No public donations to display yet."
                >
                  <DonationLeaderboard rows={donationRankings.slice(0, 10)} />
                </LeaderboardCard>

                <LeaderboardCard
                  title="Top 10 contributions"
                  description="Ranked by populated data points, then number of submissions. Counts include metrics, notes, interview prompts, and sources."
                  count={contributionRankings.length}
                  loading={submissionsLoading}
                  error={submissionsError}
                  empty="No public contribution rankings yet."
                >
                  <ContributionLeaderboard
                    rows={contributionRankings.slice(0, 10)}
                  />
                </LeaderboardCard>
              </div>
            </div>
          </div>
        )}

        {activeTab === "submit" && (
          <Card id="submit-data" className="scroll-mt-24 p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-600">
                  Community submission
                </p>
                <h2 className="mt-1 text-xl font-bold tracking-[-0.02em] text-slate-950">
                  Submit verified data
                </h2>
                <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                  Every field is optional. Fill only what you know; empty values are
                  stored as null. No login is required for this test workflow.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <StatusPill tone="amber">Pending review</StatusPill>
                <StatusPill tone="slate">review_flag: false</StatusPill>
              </div>
            </div>

            <form onSubmit={submit} className="mt-5 space-y-6">
              <section>
                <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                  Institute &amp; context
                </h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <TextField
                    label="Your email (optional)"
                    type="email"
                    value={form.submitter_email}
                    onChange={(value) => setField("submitter_email", value)}
                    placeholder="Optional attribution"
                  />
                  <label className="block">
                    <span className="field-label">Institute</span>
                    {institutesLoading ? (
                      <Skeleton className="mt-1.5 h-[42px] w-full" />
                    ) : (
                      <select
                        value={form.institute_id}
                        onChange={(event) =>
                          setField("institute_id", event.target.value)
                        }
                        className="field mt-1.5"
                      >
                        <option value="">No specific institute</option>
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
                  </label>
                  <label className="block">
                    <span className="field-label">Category</span>
                    <select
                      value={form.category}
                      onChange={(event) => setField("category", event.target.value)}
                      className="field mt-1.5"
                    >
                      {CATEGORY_OPTIONS.map((category) => (
                        <option key={category || "none"} value={category}>
                          {category || "Not specified"}
                        </option>
                      ))}
                    </select>
                  </label>
                  <NumberField
                    label="Data year"
                    value={form.data_year}
                    onChange={(value) => setField("data_year", value)}
                    placeholder="2025"
                  />
                </div>
              </section>

              <section className="border-t border-slate-100 pt-5">
                <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                  Fees &amp; intake
                </h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <NumberField
                    label="Fees (INR)"
                    value={form.fees}
                    onChange={(value) => setField("fees", value)}
                    placeholder="Optional"
                  />
                  <NumberField
                    label="Intake"
                    value={form.intake}
                    onChange={(value) => setField("intake", value)}
                    placeholder="Optional"
                  />
                  <NumberField
                    label="Intake diversity (%)"
                    value={form.intake_diversity}
                    onChange={(value) => setField("intake_diversity", value)}
                    placeholder="Optional"
                  />
                </div>
              </section>

              <section className="border-t border-slate-100 pt-5">
                <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                  Placement &amp; stipend figures (2022–2025)
                </h3>
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  {[2022, 2023, 2024, 2025].map((year) => (
                    <div
                      key={year}
                      className="rounded-xl border border-slate-100 bg-slate-50/50 p-3"
                    >
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-indigo-600">
                        {year}
                      </p>
                      <div className="mt-2 grid grid-cols-3 gap-2">
                        <NumberField
                          label="Placement %"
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
                  Admission &amp; prep details
                </h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <NumberField
                    label="CAT cutoff percentile"
                    value={form.cat_cutoff_percentile}
                    onChange={(value) =>
                      setField("cat_cutoff_percentile", value)
                    }
                    placeholder="Optional"
                  />
                  <NumberField
                    label="Composite cutoff"
                    value={form.composite_cutoff}
                    onChange={(value) => setField("composite_cutoff", value)}
                    placeholder="Optional"
                  />
                  <TextAreaField
                    label="Weightage notes"
                    value={form.weightage_notes}
                    onChange={(value) => setField("weightage_notes", value)}
                  />
                  <TextAreaField
                    label="Slab notes"
                    value={form.slab_notes}
                    onChange={(value) => setField("slab_notes", value)}
                  />
                  <TextAreaField
                    label="Diversity notes"
                    value={form.diversity_notes}
                    onChange={(value) => setField("diversity_notes", value)}
                  />
                  <TextAreaField
                    label="Interview questions"
                    value={form.interview_questions}
                    onChange={(value) => setField("interview_questions", value)}
                    rows={4}
                  />
                  <TextAreaField
                    label="Notes"
                    value={form.notes}
                    onChange={(value) => setField("notes", value)}
                    rows={4}
                  />
                  <TextAreaField
                    label="Source / URL"
                    value={form.source}
                    onChange={(value) => setField("source", value)}
                    rows={3}
                  />
                </div>
              </section>

              {status && (
                <InlineAlert tone={status.tone}>{status.message}</InlineAlert>
              )}

              <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
                <button type="submit" disabled={submitting} className="btn-primary">
                  {submitting ? "Submitting…" : "Submit for review"}
                </button>
                <p className="text-[11px] leading-5 text-slate-400">
                  No login gate is enforced during testing. Submissions are not
                  automatically published; review_flag defaults to false.
                </p>
              </div>
            </form>
          </Card>
        )}

        {activeTab === "rankings" && (
          <div className="space-y-6">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">
                Full leaderboards
              </p>
              <h2 className="mt-1 text-2xl font-black tracking-[-0.03em] text-slate-950">
                Donations &amp; crowdsourcing rankings
              </h2>
              <p className="mt-1 max-w-3xl text-sm leading-5 text-slate-500">
                Donations are grouped by donor and ranked by total amount. Donation
                rows with <code className="rounded bg-slate-100 px-1">show_on_website = false</code>{" "}
                are excluded; null flags are included during testing. Contributions are
                ranked by populated data points, then number of submissions.
              </p>
            </div>

            <LeaderboardCard
              title="Donations — full rankings"
              description="All public donor totals, messages, and timestamps."
              count={donationRankings.length}
              loading={donationsLoading}
              error={donationsError}
              empty="No public donations to display yet."
            >
              <DonationLeaderboard rows={donationRankings} scrollable />
            </LeaderboardCard>

            <LeaderboardCard
              title="Contributions — full rankings"
              description="All public contributors ranked by populated data points and submission count, with notes and institute/source context."
              count={contributionRankings.length}
              loading={submissionsLoading}
              error={submissionsError}
              empty="No public contribution rankings yet."
            >
              <ContributionLeaderboard
                rows={contributionRankings}
                scrollable
              />
            </LeaderboardCard>
          </div>
        )}
      </div>
    </main>
  );
}
