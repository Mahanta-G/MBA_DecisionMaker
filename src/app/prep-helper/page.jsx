import Link from "next/link";
import { Card, PageHeader, StatusPill } from "@/components/ui";

export const metadata = {
  title: "Preparation Helper",
  description:
    "A structured, free CAT and interview preparation walkthrough is being built as a single prep kit for aspirants.",
};

const COMING_PIECES = [
  "CAT sectional strategy & study plans",
  "GD practice prompts and frameworks",
  "PI narrative, resume and current-affairs drills",
  "Institute-wise interview experiences",
];

export default function PrepHelper() {
  return (
    <main className="min-h-screen pb-16">
      <PageHeader
        eyebrow="Preparation helper"
        title="Something useful is being built."
        description="We are figuring out a structured, free walkthrough for scoring well in CAT and preparing for interviews."
        actions={
          <>
            <Link href="/info-board" className="btn-secondary">
              Share an interview prompt
            </Link>
            <Link href="/home" className="btn-primary">
              Dashboard
            </Link>
          </>
        }
      />

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <Card className="relative overflow-hidden p-6 sm:p-10">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-indigo-200/40 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-emerald-200/40 blur-3xl" />

          <div className="relative grid gap-10 lg:grid-cols-[1.1fr_.9fr] lg:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill tone="amber">
                  <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-amber-500 prep-pulse" />
                  Under Construction
                </StatusPill>
                <StatusPill tone="indigo">Free prep kit</StatusPill>
              </div>

              <h2 className="mt-5 text-3xl font-black leading-tight tracking-[-0.04em] text-slate-950 sm:text-4xl">
                A single, structured prep kit is on the way.
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-7 text-slate-600 sm:text-base">
                We&apos;re figuring out a structured, free walkthrough for scoring well in CAT
                and preparing for interviews — and uploading everything here as one prep kit
                for aspirants. No scattered PDFs, no paid groups, just a clear path from
                sectionals to the interview room.
              </p>

              <div className="mt-7 flex flex-wrap gap-2">
                <StatusPill tone="emerald">Structured walkthrough</StatusPill>
                <StatusPill tone="sky">CAT + GD/PI</StatusPill>
                <StatusPill tone="slate">Coming soon</StatusPill>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/college-prediction" className="btn-primary">
                  Explore predictions
                </Link>
                <Link href="/info-board" className="btn-secondary">
                  Contribute a question
                </Link>
              </div>
            </div>

            <div className="space-y-4">
              <div className="prep-float rounded-2xl border border-indigo-100 bg-white/90 p-4 shadow-[0_18px_45px_-25px_rgba(79,70,229,0.55)]">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">
                    Prep kit progress
                  </p>
                  <span className="text-[10px] font-bold text-slate-400">in the works</span>
                </div>
                <div className="mt-4 space-y-3">
                  {COMING_PIECES.map((item, index) => (
                    <div key={item}>
                      <div className="flex items-center justify-between gap-3 text-[11px]">
                        <span className="font-semibold text-slate-700">{item}</span>
                        <span className="text-[10px] font-bold text-slate-400">
                          {index === 0 ? "building" : "queued"}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full w-2/3 rounded-full prep-progress ${
                            index === 0
                              ? "bg-indigo-500"
                              : index === 1
                                ? "bg-sky-500"
                                : "bg-emerald-500"
                          }`}
                          style={{ animationDelay: `${index * 0.35}s` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="prep-float-delayed rounded-2xl border border-slate-200 bg-slate-950 p-4 text-white shadow-[0_18px_45px_-25px_rgba(15,23,42,0.8)]">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-300">
                  Meanwhile
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-200">
                  Use the predictor and comparison tools to shortlist schools, and add your
                  verified interview prompts to the community archive.
                </p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </main>
  );
}
