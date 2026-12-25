import Link from "next/link";
import { Card, PageHeader, StatusPill } from "@/components/ui";
import MethodologyNotice from "@/components/MethodologyNotice";
import {
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  ChartIcon,
} from "@/components/icons";
import {
  INSIGHTS_YEAR,
  KEY_WEIGHT_CHANGES_2026,
} from "@/utils/insights";

export const metadata = {
  title: "CAT 2026 Key Changes & Insights",
  description: `Key weight and stage changes for the CAT ${INSIGHTS_YEAR} admission cycle across IIM Indore, IIM Bangalore, IIM Calcutta, MDI Gurgaon, and IIM Kozhikode.`,
};

const DIRECTION_STYLES = {
  up: {
    Icon: ArrowUpIcon,
    label: "Increased",
    tone: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  down: {
    Icon: ArrowDownIcon,
    label: "Reduced",
    tone: "border-rose-200 bg-rose-50 text-rose-700",
  },
  flat: {
    Icon: ArrowRightIcon,
    label: "Unchanged",
    tone: "border-slate-200 bg-slate-50 text-slate-600",
  },
};

function ChangeRow({ change }) {
  const direction = DIRECTION_STYLES[change.direction] ?? DIRECTION_STYLES.flat;
  const DirectionIcon = direction.Icon;
  return (
    <li className="px-5 py-3.5">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border ${direction.tone}`}
          >
            <DirectionIcon className="h-3 w-3" />
            <span className="sr-only">{direction.label}</span>
          </span>
          <span className="text-xs font-bold text-slate-900">
            {change.component}
          </span>
        </div>
        <p className="flex items-center gap-1.5 text-xs font-bold tabular-nums text-slate-950">
          <span className="font-semibold text-slate-500">{change.from}</span>
          <ArrowRightIcon className="h-3.5 w-3.5 text-slate-400" />
          <span>{change.to}</span>
        </p>
      </div>
      <p className="mt-1.5 pl-8 text-[11px] leading-5 text-slate-500">
        {change.note}
      </p>
    </li>
  );
}

export default function InsightsPage() {
  return (
    <main className="min-h-screen pb-16">
      <PageHeader
        title="What changed for CAT 2026"
        description="Key weight and stage changes at five top B-schools for the 2026 cycle — collected in one place before the new cutoffs are published."
        actions={
          <Link href="/college-prediction" className="btn-primary">
            Open College Predictor
          </Link>
        }
      />

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        <MethodologyNotice showLink={false} />

        <section aria-labelledby="key-changes-heading">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="key-changes-heading"
                className="text-2xl font-black tracking-[-0.03em] text-slate-950"
              >
                Key changes this year
              </h2>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                Five B-schools have changed what they weigh in the 2026 cycle.
                Each row shows the old and new value and a short note on what
                changed.
              </p>
            </div>
            <StatusPill tone="indigo" className="self-start">
              {KEY_WEIGHT_CHANGES_2026.length} B-schools · {INSIGHTS_YEAR} cycle
            </StatusPill>
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            {KEY_WEIGHT_CHANGES_2026.map((college, index) => (
              <Card
                key={college.id}
                className="reveal-up overflow-hidden"
                style={{ animationDelay: `${Math.min(index * 50, 200)}ms` }}
              >
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-indigo-100 bg-white text-indigo-700">
                      <ChartIcon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-base font-black tracking-[-0.02em] text-slate-950">
                        {college.institute}
                      </h3>
                      <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                        {college.changes.length} key change
                        {college.changes.length === 1 ? "" : "s"}
                      </p>
                    </div>
                  </div>
                  <StatusPill tone="indigo">{college.year}</StatusPill>
                </div>
                <ul className="divide-y divide-slate-100">
                  {college.changes.map((change, changeIndex) => (
                    <ChangeRow
                      key={`${college.id}-${change.component}-${changeIndex}`}
                      change={change}
                    />
                  ))}
                </ul>
              </Card>
            ))}

            <Card
              className="surface-dark reveal-up flex flex-col justify-between overflow-hidden p-5 sm:p-6"
              style={{ animationDelay: "250ms" }}
            >
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-300">
                  What this means for you
                </p>
                <h3 className="mt-2 text-xl font-black tracking-[-0.025em] text-white sm:text-2xl">
                  Weights are shifting. Keep your shortlist flexible.
                </h3>
                <p className="mt-3 text-sm leading-6 text-slate-300">
                  Moves toward CAT, PI, WAT, or new tests can change how a profile
                  is scored even before cutoffs move. Treat today&rsquo;s estimates
                  as a previous-year baseline and revisit your list once the 2026
                  cutoffs are published.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-2">
                <Link
                  href="/college-comparison"
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/10"
                >
                  Compare colleges
                </Link>
                <Link
                  href="/info-board"
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/10"
                >
                  Share an update
                </Link>
              </div>
            </Card>
          </div>
        </section>
      </div>
    </main>
  );
}
