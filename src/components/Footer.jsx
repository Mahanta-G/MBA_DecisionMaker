"use client";

import Link from "next/link";
import { useSiteStats } from "@/components/SiteStatsProvider";
import { formatCount } from "@/utils/milestones";

export default function Footer() {
  const { totalUsers, totalVisits } = useSiteStats();

  return (
    <footer className="mt-auto border-t border-slate-200/80 bg-white/85 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 pb-24 pt-6 text-center text-[11px] text-slate-500 sm:px-6 lg:flex-row lg:px-8 lg:text-left">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          <p className="font-semibold text-slate-600">
            Created by Gaurab Mahanta(Kaito)
          </p>
          <nav aria-label="Footer" className="flex items-center gap-4">
            <Link
              href="/about"
              className="font-bold text-indigo-700 transition hover:text-indigo-900"
            >
              About
            </Link>
          </nav>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5"
            title="Total website opens"
          >
            <span className="text-[10px] font-bold tracking-[0.04em] text-slate-400">
              Total Traffic:
            </span>
            <span className="font-black tabular-nums text-slate-700">
              {formatCount(totalVisits)}
            </span>
          </span>
          <Link
            href="/info-board#milestones"
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 transition hover:border-emerald-300 hover:bg-emerald-100"
            title="Registered accounts tracked by the community milestone tracker"
          >
            <span className="text-[10px] font-bold tracking-[0.04em] text-emerald-600">
              Userbase:
            </span>
            <span className="font-black tabular-nums text-emerald-800">
              {formatCount(totalUsers)}
            </span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
