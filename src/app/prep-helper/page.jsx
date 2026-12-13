"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/utils/supabaseClient";
import {
  Card,
  EmptyState,
  InlineAlert,
  PageHeader,
  ProgressBar,
  Skeleton,
  StatusPill,
} from "@/components/ui";
import { displayText, formatInteger } from "@/utils/format";

const CHECKLIST = [
  "VARC sectional drills",
  "DILR sectional drills",
  "QA sectional drills",
  "Resume stories",
  "Current affairs",
  "Mock GD practice",
  "Mock PI practice",
];

export default function PrepHelper() {
  const [questions, setQuestions] = useState([]);
  const [institute, setInstitute] = useState("All");
  const [domain, setDomain] = useState("All");
  const [checklist, setChecklist] = useState({});
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState(
    supabase ? "" : "Supabase environment variables are not configured.",
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem("cat_helper_prep_checklist");
        if (!saved) return;
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          setChecklist(parsed);
        }
      } catch {
        try {
          window.localStorage.removeItem("cat_helper_prep_checklist");
        } catch {
          // Ignore storage failures in restricted browsing modes.
        }
      }
    }, 0);

    if (!supabase) {
      return () => window.clearTimeout(timer);
    }

    let mounted = true;
    supabase
      .from("interview_questions")
      .select("*")
      .then(({ data, error: queryError }) => {
        if (!mounted) return;
        if (queryError) setError(queryError.message);
        else setQuestions(Array.isArray(data) ? data : []);
        setLoading(false);
      });

    return () => {
      mounted = false;
      window.clearTimeout(timer);
    };
  }, []);

  const toggle = (key) => {
    setChecklist((previous) => {
      const next = { ...previous, [key]: !previous[key] };
      try {
        window.localStorage.setItem(
          "cat_helper_prep_checklist",
          JSON.stringify(next),
        );
      } catch {
        // Keep the interactive state even if storage is unavailable.
      }
      return next;
    });
  };

  const institutes = useMemo(
    () => [...new Set(questions.map((row) => row.institute_name).filter(Boolean))],
    [questions],
  );
  const domains = useMemo(
    () => [...new Set(questions.map((row) => row.domain).filter(Boolean))],
    [questions],
  );
  const filtered = useMemo(
    () =>
      questions.filter(
        (row) =>
          (institute === "All" || row.institute_name === institute) &&
          (domain === "All" || row.domain === domain),
      ),
    [questions, institute, domain],
  );
  const completed = CHECKLIST.filter((item) => Boolean(checklist[item])).length;
  const completion = (completed / CHECKLIST.length) * 100;

  return (
    <main className="min-h-screen pb-16">
      <PageHeader
        eyebrow="Preparation helper"
        title="Build the interview story, not just the score"
        description="A working checklist for CAT sectionals, GD practice, PI narrative, and current affairs — paired with institute-specific interview prompts from the community archive."
        actions={
          <>
            <Link href="/info-board" className="btn-secondary">
              Contribute a question
            </Link>
            <Link href="/home" className="btn-primary">
              Dashboard
            </Link>
          </>
        }
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {error && (
          <InlineAlert tone="error" title="Question archive unavailable" className="mb-5">
            {error}
          </InlineAlert>
        )}

        <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-24 lg:h-fit">
            <Card className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">
                    Weekly rhythm
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-slate-950">
                    Preparation checklist
                  </h2>
                </div>
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-900 text-[10px] font-black text-white">
                  {String(completed).padStart(2, "0")}
                </span>
              </div>
              <ProgressBar
                className="mt-4"
                value={completion}
                label={`${completed} of ${CHECKLIST.length} complete`}
                valueLabel={`${Math.round(completion)}%`}
                tone="emerald"
                showValue
              />
              <div className="mt-4 space-y-1.5">
                {CHECKLIST.map((item) => (
                  <label
                    key={item}
                    className="flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(checklist[item])}
                      onChange={() => toggle(item)}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 accent-indigo-600"
                    />
                    <span className={checklist[item] ? "text-slate-400 line-through" : ""}>
                      {item}
                    </span>
                  </label>
                ))}
              </div>
              <p className="mt-4 border-t border-slate-100 pt-3 text-[10px] leading-4 text-slate-400">
                Checklist state is stored locally on this device.
              </p>
            </Card>
          </aside>

          <section>
            <Card className="p-4">
              <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <label className="block">
                  <span className="field-label">Institute</span>
                  <select
                    value={institute}
                    onChange={(event) => setInstitute(event.target.value)}
                    className="field mt-1.5"
                  >
                    <option>All</option>
                    {institutes.map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="field-label">Domain</span>
                  <select
                    value={domain}
                    onChange={(event) => setDomain(event.target.value)}
                    className="field mt-1.5"
                  >
                    <option>All</option>
                    {domains.map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </label>
                <StatusPill tone="indigo" className="justify-center py-2.5">
                  {filtered.length} prompts
                </StatusPill>
              </div>
            </Card>

            <div className="mt-4 space-y-3">
              {loading ? (
                Array.from({ length: 4 }).map((_, index) => (
                  <Card key={index} className="p-5">
                    <Skeleton className="h-3 w-1/3" />
                    <Skeleton className="mt-3 h-4 w-5/6" />
                    <Skeleton className="mt-2 h-4 w-2/3" />
                  </Card>
                ))
              ) : filtered.length === 0 ? (
                <EmptyState
                  icon="?"
                  title="No interview prompts match these filters"
                  description="The archive is community-built and may be empty for this combination. Contribute a verified prompt on the information board to help the next aspirant."
                  action={
                    <Link href="/info-board" className="btn-primary">
                      Share an interview prompt
                    </Link>
                  }
                />
              ) : (
                filtered.map((row, index) => (
                  <Card key={row.id ?? index} className="reveal-up p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill tone="indigo">
                        {displayText(row.institute_name)}
                      </StatusPill>
                      <StatusPill>{displayText(row.year)}</StatusPill>
                      <StatusPill tone="sky">{displayText(row.domain, "General")}</StatusPill>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-700">
                      {displayText(
                        row.interview_questions,
                        "Question not available. Contribute an entry in the information board.",
                      )}
                    </p>
                  </Card>
                ))
              )}
            </div>

            <Card className="mt-4 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {formatInteger(filtered.length)} prompts in this view
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Add your own verified interview experience to the community archive.
                </p>
              </div>
              <Link href="/info-board" className="btn-secondary shrink-0">
                Open information board
              </Link>
            </Card>
          </section>
        </div>
      </div>
    </main>
  );
}
