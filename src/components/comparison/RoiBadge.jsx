"use client";

import { roiForInstitute } from "@/utils/comparison";
import { displayText, formatNumber } from "@/utils/format";

export default function RoiBadge({ institutes = [], className = "" }) {
  const rows = (Array.isArray(institutes) ? institutes : []).map((institute) => ({
    name: displayText(institute?.institute_name),
    ...roiForInstitute(institute),
  }));

  return (
    <div
      className={`rounded-xl border border-indigo-200 bg-indigo-50/90 px-3 py-2 shadow-sm ${className}`}
      title="How return on investment is worked out: latest available stipend divided by total fees."
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-indigo-700">
          ROI
        </p>
        <span
          className="cursor-help text-[10px] font-bold text-indigo-500"
          title="Latest stipend (average, or median if average is missing) divided by total fees."
        >
          ⓘ
        </span>
      </div>
      <p className="mt-0.5 text-[9px] leading-3 text-indigo-500">
        Latest stipend divided by total fees
      </p>
      <div className="mt-1.5 space-y-1">
        {rows.length === 0 ? (
          <p className="text-[10px] font-semibold text-slate-500">N/A</p>
        ) : (
          rows.map((row, index) => (
            <div
              key={`${row.name}-${index}`}
              className="flex items-center justify-between gap-3 text-[10px]"
              title={row.formula}
            >
              <span className="max-w-32 truncate font-semibold text-slate-600">
                {row.name}
              </span>
              <span className="shrink-0 font-black tabular-nums text-indigo-800">
                {row.ratio === null ? "N/A" : `${formatNumber(row.ratio, 2)}×`}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
