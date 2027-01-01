"use client";

import { useState } from "react";
import { DifficultyBadge, EmptyState } from "@/components/ui";
import TableScrollHint, {
  useHorizontalOverflow,
} from "@/components/TableScrollHint";
import { GridIcon } from "@/components/icons";
import {
  COMPARISON_METRICS,
  COMPARISON_TABLE_METRICS,
  COMPARISON_YEARS,
  metricValue,
  roiForInstitute,
} from "@/utils/comparison";
import { displayText, formatNumber } from "@/utils/format";

/**
 * Inverted comparison table: colleges are rows and attributes are columns.
 * Multi-year attributes are bundled into one cell with four yearly values.
 */
export default function ComparisonDataTable({
  colleges = [],
  predictionById,
  metricKeys = [],
  ariaLabel = "Comparison table",
  hint = "Swipe or scroll left or right to compare colleges and attributes",
  maxHeightClass = "max-h-[70vh]",
  minWidthClass = "min-w-[760px]",
  emptyTitle = "Choose a college and at least one attribute",
  emptyDescription = "Pick a college above and open the attributes filter to choose what to compare.",
  className = "",
}) {
  const { scrollRef, overflowing } = useHorizontalOverflow();
  const [pinCollegeColumn, setPinCollegeColumn] = useState(false);

  const columns = metricKeys
    .map((key) => {
      if (key === "roi") {
        return {
          key,
          label: "ROI",
          title: "Return on investment (stipend ÷ fees)",
          render: (institute) => {
            const roi = roiForInstitute(institute);
            return roi.ratio === null
              ? "N/A"
              : `${formatNumber(roi.ratio, 2)}×`;
          },
        };
      }

      if (key === "difficulty") {
        return {
          key,
          label: "Difficulty",
          title: "Difficulty tier",
          render: (institute) => {
            const prediction = predictionById?.get?.(
              String(institute.institute_id),
            );
            return prediction ? (
              <DifficultyBadge
                tier={prediction.difficultyTier}
                status={prediction.gdpiStatus}
                percentage={prediction.requiredGdPiPercentage}
              />
            ) : (
              "N/A"
            );
          },
        };
      }

      const config = COMPARISON_TABLE_METRICS[key] ?? COMPARISON_METRICS[key];
      if (!config) return null;

      return {
        key,
        label: config.shortLabel ?? config.label,
        title: config.label,
        render: (institute) => {
          if (config.kind === "multi") {
            return (
              <span className="block space-y-0.5 text-[11px] leading-4 tabular-nums">
                {COMPARISON_YEARS.map((year) => (
                  <span
                    key={year}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="font-semibold text-slate-400">
                      {year}
                    </span>
                    <span className="font-semibold text-slate-700">
                      {config.format(institute[`${config.key}_${year}`])}
                    </span>
                  </span>
                ))}
              </span>
            );
          }
          const prediction = predictionById?.get?.(
            String(institute.institute_id),
          );
          const value = metricValue(institute, prediction, key);
          return value === null ? "N/A" : config.format(value);
        },
      };
    })
    .filter(Boolean);

  if (colleges.length === 0 || columns.length === 0) {
    return (
      <EmptyState
        icon={<GridIcon className="h-6 w-6" />}
        title={emptyTitle}
        description={emptyDescription}
      />
    );
  }

  return (
    <div
      className={`overflow-hidden rounded-xl border border-slate-200 bg-white ${className}`}
    >
      <TableScrollHint show={overflowing}>{hint}</TableScrollHint>
      <div
        ref={scrollRef}
        className={`${maxHeightClass} overflow-auto thin-scrollbar`}
        role="region"
        aria-label={ariaLabel}
        tabIndex={0}
      >
        <table
          className={`w-full ${minWidthClass} border-collapse text-left text-xs`}
        >
          <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
            <tr>
              <th
                className={`sticky top-0 min-w-56 border-b border-r border-slate-200 bg-slate-50 px-3 py-3 text-left align-bottom ${
                  pinCollegeColumn ? "left-0 z-30" : "z-20"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>College</span>
                  <button
                    type="button"
                    onClick={() => setPinCollegeColumn((pinned) => !pinned)}
                    aria-pressed={pinCollegeColumn}
                    title={
                      pinCollegeColumn
                        ? "Unpin the college column so it scrolls with the table"
                        : "Pin the college column to the left edge"
                    }
                    className="inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-bold normal-case tracking-normal text-slate-600 transition hover:border-indigo-200 hover:text-indigo-700 sm:min-h-8"
                  >
                    {pinCollegeColumn ? "Unpin column" : "Pin column"}
                  </button>
                </div>
              </th>
              {columns.map((column) => (
                <th
                  key={column.key}
                  title={column.title}
                  className="sticky top-0 z-20 min-w-[144px] border-b border-slate-200 bg-slate-50 px-3 py-3 align-bottom text-left text-[10px] font-bold uppercase tracking-[0.1em] text-slate-500"
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {colleges.map((institute) => (
              <tr key={institute.institute_id} className="group">
                <th
                  scope="row"
                  className={`border-r border-slate-100 bg-white px-3 py-3 text-left align-top group-hover:bg-slate-50 ${
                    pinCollegeColumn ? "sticky left-0 z-10" : ""
                  }`}
                >
                  <p className="text-xs font-black leading-4 tracking-[-0.01em] text-slate-900">
                    {displayText(institute.institute_name)}
                  </p>
                </th>
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className="px-3 py-3 align-top text-slate-700 group-hover:bg-slate-50/60"
                  >
                    {column.render(institute)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
