"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CloseIcon, SearchIcon } from "@/components/icons";
import { displayText } from "@/utils/format";

export default function InstituteSelectors({
  institutes = [],
  selected = [],
  onChange,
  min = 0,
  max = Infinity,
  label = "Colleges",
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef(null);
  const searchInputId = useId();

  useEffect(() => {
    if (!searchOpen) return undefined;
    const handlePointerDown = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [searchOpen]);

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
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredInstitutes = normalizedQuery
    ? availableInstitutes.filter((institute) =>
        displayText(institute.institute_name, "")
          .toLowerCase()
          .includes(normalizedQuery),
      )
    : [];

  const addCollege = (value) => {
    if (!value || selectedSet.has(value) || atMax) return;
    onChange([...selectedIds, value]);
    setSearchQuery("");
    setSearchOpen(false);
  };

  const removeCollege = (id) => {
    if (atMin) return;
    onChange(selectedIds.filter((selectedId) => selectedId !== id));
  };

  const clearAll = () => {
    if (atMin) return;
    onChange([]);
  };

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="field-label">{label}</p>
        <div className="flex items-center gap-2">
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={clearAll}
              disabled={atMin}
              aria-label="Clear all selected colleges"
              title={
                atMin
                  ? `Keep at least ${min} ${min === 1 ? "college" : "colleges"} selected`
                  : "Clear all selected colleges"
              }
              className="rounded-lg px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 transition hover:bg-indigo-50 hover:text-indigo-900 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Clear all
            </button>
          )}
          <span className="text-[10px] font-semibold text-slate-400">
            {selectedIds.length} selected
          </span>
        </div>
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

      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <div ref={searchRef} className="relative min-w-0">
          <label htmlFor={searchInputId} className="sr-only">
            Search colleges to add to {label}
          </label>
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id={searchInputId}
            type="search"
            aria-label={`Search colleges to add to ${label}`}
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => {
              if (searchQuery.trim()) setSearchOpen(true);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && filteredInstitutes.length > 0) {
                event.preventDefault();
                addCollege(String(filteredInstitutes[0].institute_id));
              } else if (event.key === "Escape") {
                setSearchOpen(false);
                setSearchQuery("");
              }
            }}
            disabled={!canAdd}
            autoComplete="off"
            placeholder={
              !canAdd
                ? atMax
                  ? `Up to ${max} colleges selected`
                  : "All colleges selected"
                : "Search colleges…"
            }
            className="field field-search"
          />
          {searchOpen && normalizedQuery && (
            <div className="absolute left-0 right-0 top-full z-40 mt-1 max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl thin-scrollbar">
              {filteredInstitutes.length > 0 ? (
                <ul aria-label="College search results">
                  {filteredInstitutes.map((institute) => {
                    const id = String(institute.institute_id);
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          onClick={() => addCollege(id)}
                          className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[11px] font-bold text-slate-700 transition hover:bg-slate-50 hover:text-indigo-700"
                        >
                          <span className="truncate">
                            {displayText(institute.institute_name)}
                          </span>
                          <span className="shrink-0 text-[10px] font-semibold text-slate-400">
                            Add
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="px-2.5 py-2 text-[11px] text-slate-500">
                  No matching colleges to add.
                </p>
              )}
            </div>
          )}
        </div>

        <label className="block min-w-0">
          <span className="sr-only">Add a college to {label}</span>
          <select
            aria-label={`Add a college to ${label}`}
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
              return (
                <option key={id} value={id}>
                  {displayText(institute.institute_name)}
                </option>
              );
            })}
          </select>
        </label>
      </div>
    </div>
  );
}
