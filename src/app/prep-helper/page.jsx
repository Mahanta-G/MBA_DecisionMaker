import Link from "next/link";
import { Card, PageHeader, StatusPill } from "@/components/ui";

export const metadata = {
  title: "Free Preparation Guide",
  description:
    "A simple, free CAT, GD/PI, and interview preparation guide using the best resources already available online — being built for aspirants.",
};

const COMING_PIECES = [
  "CAT section-wise plan and study routine",
  "GD practice prompts and simple frameworks",
  "Interview preparation, resume tips, and current affairs",
  "College-wise interview experiences from the community",
];

export default function PrepHelper() {
  return (
    <main className="min-h-screen pb-16">
      <PageHeader
        eyebrow="Preparation guide"
        title="A free preparation guide is on the way"
        description="One simple place to prepare for CAT, GD/PI, and interviews using the best free resources already online — no paid groups and no scattered PDFs."
        actions={
          <>
            <Link href="/info-board" className="btn-secondary">
              Share an interview question
            </Link>
            <Link href="/home" className="btn-primary">
              My dashboard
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
                  Being built
                </StatusPill>
                <StatusPill tone="indigo">Free forever</StatusPill>
              </div>

              <h2 className="mt-5 text-3xl font-black leading-tight tracking-[-0.04em] text-slate-950 sm:text-4xl">
                Everything you need to prepare, in one clear path.
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-7 text-slate-600 sm:text-base">
                I am putting together a simple prep guide that brings the best free
                resources into one place — from CAT section strategy to GD/PI and
                interviews. No paid groups, no random PDFs, just a clear path you can
                follow at your own pace.
              </p>

              <div className="mt-7 flex flex-wrap gap-2">
                <StatusPill tone="emerald">Step-by-step guide</StatusPill>
                <StatusPill tone="sky">CAT + GD/PI + interviews</StatusPill>
                <StatusPill tone="slate">Coming soon</StatusPill>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/college-prediction" className="btn-primary">
                  Explore colleges
                </Link>
                <Link href="/info-board" className="btn-secondary">
                  Share a question or tip
                </Link>
              </div>
            </div>

            <div className="space-y-4">
              <div className="prep-float rounded-2xl border border-indigo-100 bg-white/90 p-4 shadow-[0_18px_45px_-25px_rgba(12, 107, 99, 0.55)]">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">
                    What is being prepared
                  </p>
                  <span className="text-[10px] font-bold text-slate-400">In progress</span>
                </div>
                <div className="mt-4 space-y-3">
                  {COMING_PIECES.map((item, index) => (
                    <div key={item}>
                      <div className="flex items-center justify-between gap-3 text-[11px]">
                        <span className="font-semibold text-slate-700">{item}</span>
                        <span className="text-[10px] font-bold text-slate-400">
                          {index === 0 ? "In progress" : "Planned"}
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

              <div className="prep-float-delayed rounded-2xl border border-slate-200 bg-slate-950 p-4 text-white shadow-[0_18px_45px_-25px_rgba(36, 31, 24,0.8)]">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-300">
                  While you wait
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-200">
                  Use the free call calculator and college comparison tools to shortlist
                  colleges, and share interview questions or college details with the
                  community so everyone benefits.
                </p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </main>
  );
}
