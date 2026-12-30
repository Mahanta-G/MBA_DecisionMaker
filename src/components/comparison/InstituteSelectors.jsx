"use client";

import { CloseIcon } from "@/components/icons";
import { displayText } from "@/utils/format";

export default function InstituteSelectors({
  institutes = [],
  selected = [],
  onChange,
  min = 0,
  max = Infinity,
  label = "Colleges",
}) {
  const selectedIds = selected.map(String);
  const selectedSet = new Set(selectedIds);
  const instituteById = new Map(
    institutes.map((institute) => [String(institute.institute_id), institute]),
  );
  const selectedInstitutes = selectedIds
    .map((id) => instituteById.get(id))
    .filter(Boolean);
  const availableInstitutes = institutes.filter(
    (institute) => !selectedSet.has(String(institute.institute_id)),
  );
  const atMax = Number.isFinite(max) && selectedIds.length >= max;
  const atMin = selectedIds.length <= min;
  const canAdd = !atMax && availableInstitutes.length > 0;

  const addCollege = (value) => {
    if (!value || selectedSet.has(value) || atMax) return;
    onChange([...selectedIds, value]);
  };

  const removeCollege = (id) => {
    if (atMin) return;
    onChange(selectedIds.filter((selectedId) => selectedId !== id));
  };

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="field-label">{label}</p>
        <span className="text-[10px] font-semibold text-slate-400">
          {selectedIds.length} selected
        </span>
      </div>

      {selectedInstitutes.length > 0 && (
        <ul
          className="mt-2 flex max-h-36 flex-wrap gap-1.5 overflow-y-auto thin-scrollbar"
          aria-label="Selected colleges"
        >
          {selectedInstitutes.map((institute) => {
            const id = String(institute.institute_id);
            const name = displayText(institute.institute_name);
            return (
              <li
                key={id}
                className="inline-flex max-w-full items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 py-0.5 pl-2.5 pr-1 text-[11px] font-bold text-indigo-800"
              >
                <span className="max-w-[13rem] truncate">{name}</span>
                <button
                  type="button"
                  onClick={() => removeCollege(id)}
                  disabled={atMin}
                  aria-label={`Remove ${name}`}
                  title={
                    atMin
                      ? `Keep at least ${min} ${min === 1 ? "college" : "colleges"} selected`
                      : `Remove ${name}`
                  }
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-indigo-700 transition hover:bg-indigo-100 hover:text-indigo-900 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <CloseIcon className="h-3 w-3" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <label className="mt-2 block">
        <span className="sr-only">Add a college to {label}</span>
        <select
          value=""
          onChange={(event) => addCollege(event.target.value)}
          disabled={!canAdd}
          className="field"
        >
          <option value="">
            {atMax
              ? `Up to ${max} colleges selected`
              : availableInstitutes.length === 0
                ? "All colleges selected"
                : "Add a college…"}
          </option>
          {availableInstitutes.map((institute) => {
            const id = String(institute.institute_id);
            const details = [institute.tier, institute.location]
              .filter(Boolean)
              .join(" · ");
            return (
              <option key={id} value={id}>
                {displayText(institute.institute_name)}
                {details ? ` — ${details}` : ""}
              </option>
            );
          })}
        </select>
      </label>
    </div>
  );
}
