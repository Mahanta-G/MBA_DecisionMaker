"use client";

import { SortIcon } from "@/components/icons";

export default function SortableHeader({
  label,
  sortKey,
  sortConfig,
  onSort,
  className = "",
  headerAction = null,
}) {
  const active = sortConfig?.key === sortKey;
  const direction = active ? sortConfig.direction : null;
  const ariaSort = active
    ? direction === "asc"
      ? "ascending"
      : "descending"
    : "none";
  const sortButton = (
    <button
      type="button"
      onClick={() => onSort(sortKey)}
      className="group -mx-1 -my-2.5 inline-flex min-h-11 items-center gap-1.5 px-1 py-2.5 text-left font-bold uppercase tracking-[0.12em] transition hover:text-indigo-700 sm:min-h-0"
      title={`Sort by ${label} (${
        active && direction === "asc" ? "descending" : "ascending"
      } next)`}
    >
      <span>{label}</span>
      <span
        aria-hidden="true"
        className={
          active
            ? "text-indigo-600"
            : "text-slate-300 group-hover:text-slate-500"
        }
      >
        <SortIcon direction={direction} />
      </span>
    </button>
  );

  return (
    <th aria-sort={ariaSort} className={className}>
      {headerAction ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {sortButton}
          {headerAction}
        </div>
      ) : (
        sortButton
      )}
    </th>
  );
}
