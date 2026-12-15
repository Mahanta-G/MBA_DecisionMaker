"use client";

import { displayText } from "@/utils/format";

export default function InstituteSelectors({
  institutes = [],
  selected = [],
  onChange,
  max = 4,
  label = "Institutes",
  compact = false,
}) {
  const selectedIds = selected.map(String);
  const slots = Array.from({ length: max }, (_, index) => selectedIds[index] ?? "");

  const updateSlot = (index, value) => {
    let next = [...selectedIds];
    if (!value) {
      next = next.filter((_, slotIndex) => slotIndex !== index);
    } else {
      next[index] = value;
      next = next.filter(Boolean);
    }
    next = next.filter((id, slotIndex) => next.indexOf(id) === slotIndex);
    onChange(next);
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <p className="field-label">{label}</p>
        <span className="text-[10px] font-semibold text-slate-400">
          {selectedIds.length} selected
        </span>
      </div>
      <div
        className={`mt-2 grid gap-2 ${
          compact ? "grid-cols-1" : "sm:grid-cols-2 lg:grid-cols-4"
        }`}
      >
        {slots.map((value, index) => (
          <label key={index} className="block">
            <span className="mb-1 block text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
              Institute {index + 1}
            </span>
            <select
              value={value}
              onChange={(event) => updateSlot(index, event.target.value)}
              className="field"
            >
              <option value="">Select institute</option>
              {institutes.map((institute) => {
                const id = String(institute.institute_id);
                const selectedElsewhere =
                  selectedIds.includes(id) && id !== value;
                return (
                  <option key={id} value={id} disabled={selectedElsewhere}>
                    {displayText(institute.institute_name)}
                  </option>
                );
              })}
            </select>
          </label>
        ))}
      </div>
    </div>
  );
}
