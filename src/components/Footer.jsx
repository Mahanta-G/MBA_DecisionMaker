"use client";

import Image from "next/image";
import Link from "next/link";
import { useSiteStats } from "@/components/SiteStatsProvider";
import ConnectWithMe from "@/components/ConnectWithMe";
import { formatCount } from "@/utils/milestones";
import { ArrowUpIcon } from "@/components/icons";

export default function Footer() {
  const { totalUsers, totalVisits, totalUniqueVisits, predictorRuns } =
    useSiteStats();

  return (
    <footer className="app-footer mt-auto border-t border-slate-200/80 bg-white/85">
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 text-center sm:flex-row sm:text-left">
          <div className="flex items-center gap-3">
            <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <Image
                src="/Gaurab.jpg"
                alt="Gaurab Mahanta, builder of CAT Helper"
                fill
                sizes="44px"
                className="object-cover object-[48%_20%]"
              />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800">
                Gaurab Mahanta (Kaito)
              </p>
              <p className="mt-0.5 text-[10px] text-slate-500">
                Builder of CAT Helper
              </p>
            </div>
          </div>
          <ConnectWithMe
            tone="light"
            compact
            className="sm:ml-auto sm:justify-end"
          />
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 pb-24 pt-6 text-center text-[11px] text-slate-500 sm:px-6 lg:flex-row lg:px-8 lg:text-left">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          <p className="font-semibold text-slate-600">
            Built by Gaurab Mahanta (Kaito)
          </p>
          <nav aria-label="Footer" className="flex items-center gap-4">
            <Link
              href="/about"
              className="-mx-1 inline-flex min-h-8 items-center px-1 font-bold text-indigo-700 transition hover:text-indigo-900"
            >
              Our story
            </Link>
            <a
              href="#main-content"
              className="-mx-1 inline-flex min-h-8 items-center gap-1.5 px-1 font-bold text-slate-600 transition hover:text-slate-900"
            >
              <ArrowUpIcon className="h-3.5 w-3.5" />
              Back to top
            </a>
          </nav>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-2"
            title="How many times the website has been opened"
          >
            <span className="text-[10px] font-bold tracking-[0.04em] text-slate-400">
              Visits:
            </span>
            <span className="font-black tabular-nums text-slate-700">
              {formatCount(totalVisits)}
            </span>
          </span>
          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-2"
            title="Different devices that have visited the website"
          >
            <span className="text-[10px] font-bold tracking-[0.04em] text-sky-600">
              Unique visitors:
            </span>
            <span className="font-black tabular-nums text-sky-800">
              {formatCount(totalUniqueVisits)}
            </span>
          </span>
          <Link
            href="/info-board#milestones"
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 transition hover:border-emerald-300 hover:bg-emerald-100"
            title="Registered members on CAT Helper"
          >
            <span className="text-[10px] font-bold tracking-[0.04em] text-emerald-600">
              Members:
            </span>
            <span className="font-black tabular-nums text-emerald-800">
              {formatCount(totalUsers)}
            </span>
          </Link>
          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-2"
            title="How many times the call calculator has been used"
          >
            <span className="text-[10px] font-bold tracking-[0.04em] text-amber-600">
              Checks run:
            </span>
            <span className="font-black tabular-nums text-amber-800">
              {formatCount(predictorRuns)}
            </span>
          </span>
        </div>
      </div>
    </footer>
  );
}
