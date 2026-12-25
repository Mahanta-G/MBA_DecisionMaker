import Link from "next/link";
import { ArrowRightIcon, InfoIcon } from "@/components/icons";

const COPY = {
  predictor: {
    title: "Using the previous-year calculation method",
    body: "We are still using the previous-year method for these estimates. The new 2026 methods use revised weights, but their newer cutoffs are not available yet — so those methods cannot be applied until the new cutoffs are published.",
  },
  cutoff: {
    title: "These cutoffs use the previous-year method",
    body: "The new 2026 methods use revised weights, but their newer cutoffs are not available yet — so these cutoffs and trends still follow the previous-year method.",
  },
};

export default function MethodologyNotice({
  variant = "predictor",
  compact = false,
  showLink = true,
  className = "",
}) {
  const copy = COPY[variant] ?? COPY.predictor;

  if (compact) {
    return (
      <aside
        role="note"
        aria-label={copy.title}
        className={`flex flex-col gap-1.5 rounded-xl border border-indigo-200/80 bg-indigo-50/60 px-3.5 py-2.5 text-[11px] leading-5 text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:gap-4 ${className}`}
      >
        <p className="flex items-start gap-2">
          <InfoIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-700" />
          <span>
            <strong className="font-bold text-slate-800">{copy.title}.</strong>{" "}
            {copy.body}
          </span>
        </p>
        {showLink && (
          <Link
            href="/insights"
            className="-mx-1 inline-flex min-h-9 shrink-0 items-center gap-1 self-start px-1 text-[11px] font-bold text-indigo-700 hover:text-indigo-900 sm:self-auto"
          >
            See 2026 key changes
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>
        )}
      </aside>
    );
  }

  return (
    <aside
      role="note"
      aria-label={copy.title}
      className={`flex flex-col gap-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/60 px-4 py-4 sm:flex-row sm:items-start sm:gap-4 sm:px-5 ${className}`}
    >
      <span className="hidden h-9 w-9 shrink-0 place-items-center rounded-xl border border-indigo-100 bg-white text-indigo-700 sm:grid">
        <InfoIcon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <InfoIcon className="h-4 w-4 shrink-0 text-indigo-700 sm:hidden" />
          {copy.title}
        </p>
        <p className="mt-1 max-w-4xl text-xs leading-5 text-slate-600 sm:text-[13px] sm:leading-6">
          {copy.body}
        </p>
      </div>
      {showLink && (
        <Link
          href="/insights"
          className="-mx-1 inline-flex min-h-9 shrink-0 items-center gap-1.5 self-start px-1 text-xs font-bold text-indigo-700 hover:text-indigo-900"
        >
          See 2026 key changes
          <ArrowRightIcon className="h-3.5 w-3.5" />
        </Link>
      )}
    </aside>
  );
}
