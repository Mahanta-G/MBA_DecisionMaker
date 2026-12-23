"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { StatusPill } from "@/components/ui";
import { ArrowRightIcon, CloseIcon } from "@/components/icons";
import MilestoneProgressBar from "@/components/MilestoneProgressBar";
import { useSiteStats } from "@/components/SiteStatsProvider";
import {
  MILESTONE_EXPLANATION,
  formatCount,
  getMilestoneView,
} from "@/utils/milestones";

export default function MilestoneWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const { totalUsers } = useSiteStats();
  const view = getMilestoneView(totalUsers);
  const liftForMobileCta = pathname === "/";
  const popoverHeightClass = liftForMobileCta
    ? "max-h-[calc(100dvh-11.5rem-env(safe-area-inset-bottom,0px))] lg:max-h-[calc(100dvh-7rem)]"
    : "max-h-[calc(100dvh-7rem)]";

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      className={`fixed right-[calc(1rem+env(safe-area-inset-right,0px))] z-50 flex flex-col items-end ${
        liftForMobileCta
          ? "bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] lg:bottom-[calc(1rem+env(safe-area-inset-bottom,0px))]"
          : "bottom-[calc(1rem+env(safe-area-inset-bottom,0px))]"
      }`}
    >
      {open && (
        <div
          role="dialog"
          aria-label="Community progress"
          className={`milestone-popover mb-3 ${popoverHeightClass} w-[min(23rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-indigo-200 bg-white p-4 shadow-[0_24px_70px_-24px_rgba(12, 107, 99,0.65)] ring-4 ring-indigo-100/60 thin-scrollbar`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">
                Growing together
              </p>
              <h2 className="mt-1 text-sm font-black tracking-[-0.02em] text-slate-950">
                {view.allUnlocked
                  ? "Every community goal is unlocked"
                  : `${formatCount(view.users)} of ${formatCount(
                      view.nextTarget,
                    )} members — next unlock`}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close community progress"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-slate-200 text-sm font-bold text-slate-500 hover:bg-slate-50 hover:text-slate-800"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4">
            <MilestoneProgressBar totalUsers={totalUsers} />
          </div>

          <p className="mt-3 text-[10px] leading-4 text-slate-500">
            {MILESTONE_EXPLANATION}
          </p>

          <div className="mt-3 space-y-2">
            {view.tiers.map((tier) => (
              <div
                key={tier.target}
                className={`rounded-xl border px-3 py-2 ${
                  tier.unlocked
                    ? "border-emerald-200 bg-emerald-50/40"
                    : "border-slate-200 bg-slate-50/60"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[11px] font-bold text-slate-800">
                    {formatCount(tier.target)} members · {tier.shortTitle}
                  </p>
                  <StatusPill
                    tone={
                      tier.unlocked
                        ? "emerald"
                        : tier.poll
                          ? "amber"
                          : "slate"
                    }
                  >
                    {tier.poll ? tier.pollLabel : tier.status}
                  </StatusPill>
                </div>
                <p className="mt-1 text-[10px] leading-4 text-slate-500">
                  {tier.shortReward}
                </p>
              </div>
            ))}
          </div>

          <Link
            href="/info-board#milestones"
            onClick={() => setOpen(false)}
            className="mt-4 flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2.5 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
          >
            See all community goals
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`Community progress: ${formatCount(view.users)} of ${formatCount(
          view.nextTarget,
        )} members`}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-indigo-200 bg-white px-3.5 py-2.5 text-[11px] font-bold text-indigo-700 shadow-[0_14px_35px_-18px_rgba(12, 107, 99,0.65)] transition hover:border-indigo-300 hover:bg-indigo-50 active:scale-[0.97]"
      >
        <span className="relative flex h-2 w-2" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 prep-pulse" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
        </span>
        <span>
          <span className="hidden sm:inline">Community • </span>
          {formatCount(view.users)}/{formatCount(view.nextTarget)} members
        </span>
      </button>
    </div>
  );
}
