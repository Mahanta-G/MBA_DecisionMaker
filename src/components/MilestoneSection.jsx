"use client";

import { Card, StatusPill } from "@/components/ui";
import MilestoneProgressBar from "@/components/MilestoneProgressBar";
import { useSiteStats } from "@/components/SiteStatsProvider";
import {
  MILESTONE_EXPLANATION,
  formatCount,
  getMilestoneView,
} from "@/utils/milestones";

export default function MilestoneSection({ onRequestFeature }) {
  const {
    totalUsers,
    totalVisits,
    totalUniqueVisits,
    predictorRuns,
    loading,
  } = useSiteStats();
  const view = getMilestoneView(totalUsers);
  const displayCount = (value) => (loading ? "…" : formatCount(value));

  return (
    <Card id="milestones" className="scroll-mt-24 overflow-hidden">
      <div className="grid gap-0 lg:grid-cols-[1.05fr_.95fr]">
        <div className="p-6 sm:p-7">
          <h2 className="text-2xl font-black tracking-[-0.03em] text-slate-950">
            Built together, one step at a time.
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            {MILESTONE_EXPLANATION}
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                Visits
              </p>
              <p className="mt-1 text-2xl font-black tabular-nums text-slate-950">
                {displayCount(totalVisits)}
              </p>
            </div>
            <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-3">
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-sky-600">
                Unique visitors
              </p>
              <p className="mt-1 text-2xl font-black tabular-nums text-slate-950">
                {displayCount(totalUniqueVisits)}
              </p>
            </div>
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3">
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-indigo-500">
                Members
              </p>
              <p className="mt-1 text-2xl font-black tabular-nums text-slate-950">
                {displayCount(totalUsers)}
              </p>
            </div>
            <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-3">
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-amber-600">
                Checks run
              </p>
              <p className="mt-1 text-2xl font-black tabular-nums text-slate-950">
                {displayCount(predictorRuns)}
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>
              Next goal:{" "}
              <strong className="font-bold text-slate-700">
                {formatCount(view.nextTarget)} members
              </strong>
            </span>
            <span>
              {view.allUnlocked
                ? "Every goal is unlocked"
                : `${formatCount(view.remaining)} more members to go`}
            </span>
          </div>

          <div className="mt-4">
            <MilestoneProgressBar totalUsers={totalUsers} />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onRequestFeature}
              className="btn-primary"
            >
              Share an idea
            </button>
            <p className="text-[11px] leading-5 text-slate-500">
              Send your idea through the Share info tab to include it in upcoming community polls.
            </p>
          </div>
        </div>

        <div className="border-t border-slate-100 bg-slate-50/60 p-5 sm:p-6 lg:border-l lg:border-t-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
              What we unlock together
            </p>
            <StatusPill tone={view.allUnlocked ? "emerald" : "indigo"}>
              {formatCount(view.users)} members
            </StatusPill>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {view.tiers.map((tier, index) => (
              <div
                key={tier.target}
                className={`rounded-xl border p-3 ${
                  tier.unlocked
                    ? "border-emerald-200 bg-white shadow-[0_12px_30px_-22px_rgba(47, 107, 65,0.55)]"
                    : "border-slate-200 bg-white/80"
                } ${index === view.tiers.length - 1 ? "sm:col-span-2" : ""}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-indigo-600">
                      {formatCount(tier.target)} members
                    </p>
                    <h3 className="mt-1 text-xs font-black text-slate-900">
                      {tier.title}
                    </h3>
                  </div>
                  <StatusPill tone={tier.unlocked ? "emerald" : "slate"}>
                    {tier.status}
                  </StatusPill>
                </div>
                <p className="mt-2 text-[11px] leading-5 text-slate-500">
                  {tier.reward}
                </p>
                {tier.poll && (
                  <div className="mt-2">
                    <StatusPill tone={tier.unlocked ? "indigo" : "amber"}>
                      {tier.pollLabel}
                    </StatusPill>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
