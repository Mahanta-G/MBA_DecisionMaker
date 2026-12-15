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
  const { totalUsers, loading } = useSiteStats();
  const view = getMilestoneView(totalUsers);

  return (
    <Card id="milestones" className="scroll-mt-24 overflow-hidden">
      <div className="grid gap-0 lg:grid-cols-[1.05fr_.95fr]">
        <div className="p-6 sm:p-7">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">
            Community milestone tracker
          </p>
          <h2 className="mt-1 text-2xl font-black tracking-[-0.03em] text-slate-950">
            Built with the community, unlocked together.
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            {MILESTONE_EXPLANATION}
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3">
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-indigo-500">
                Registered users
              </p>
              <p className="mt-1 text-2xl font-black text-slate-950">
                {loading ? "…" : formatCount(view.users)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                Next milestone
              </p>
              <p className="mt-1 text-2xl font-black text-slate-950">
                {formatCount(view.nextTarget)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                {view.allUnlocked ? "Status" : "Still needed"}
              </p>
              <p className="mt-1 text-sm font-bold text-slate-800">
                {view.allUnlocked
                  ? "All milestones unlocked"
                  : `${formatCount(view.remaining)} more users`}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <MilestoneProgressBar totalUsers={totalUsers} />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onRequestFeature}
              className="btn-primary"
            >
              Submit a feature request
            </button>
            <p className="text-[11px] leading-5 text-slate-500">
              Put your idea in the Message / Contribution box to enter upcoming milestone polls.
            </p>
          </div>
        </div>

        <div className="border-t border-slate-100 bg-slate-50/60 p-5 sm:p-6 lg:border-l lg:border-t-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
              Milestone unlocks
            </p>
            <StatusPill tone={view.allUnlocked ? "emerald" : "indigo"}>
              {formatCount(view.users)} users
            </StatusPill>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {view.tiers.map((tier) => (
              <div
                key={tier.target}
                className={`rounded-xl border p-3 ${
                  tier.unlocked
                    ? "border-emerald-200 bg-white shadow-[0_12px_30px_-22px_rgba(16,185,129,0.55)]"
                    : "border-slate-200 bg-white/80"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-indigo-600">
                      {formatCount(tier.target)} users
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
