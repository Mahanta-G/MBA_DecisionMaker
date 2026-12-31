"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { SearchIcon } from "@/components/icons";
import { displayText } from "@/utils/format";

function normalizeText(value) {
  return String(value ?? "").trim().toLowerCase();
}

export default function CollegeSearchInput({
  inputId,
  value,
  onChange,
  institutes = [],
  placeholder = "College, city, or tier…",
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const generatedId = useId().replace(/:/g, "");
  const resolvedInputId = inputId ?? `college-search-${generatedId}`;
  const listboxId = `${resolvedInputId}-listbox`;

  const query = normalizeText(value);
  const suggestions = useMemo(() => {
    const items = (Array.isArray(institutes) ? institutes : [])
      .filter(Boolean)
      .map((institute) => ({
        id: String(
          institute.institute_id ?? institute.institute_name ?? "",
        ),
        name: displayText(institute.institute_name, "College"),
        tier: displayText(institute.tier, ""),
        location: displayText(institute.location, ""),
        searchText: normalizeText(
          [
            displayText(institute.institute_name, ""),
            displayText(institute.location, ""),
            displayText(institute.tier, ""),
          ].join(" "),
        ),
      }));

    const matching = query
      ? items.filter((item) => item.searchText.includes(query))
      : items;

    matching.sort((left, right) => {
      const leftStarts = query && normalizeText(left.name).startsWith(query);
      const rightStarts = query && normalizeText(right.name).startsWith(query);
      if (Boolean(leftStarts) !== Boolean(rightStarts)) {
        return leftStarts ? -1 : 1;
      }
      return left.name.localeCompare(right.name);
    });

    return matching.slice(0, 8);
  }, [institutes, query]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const choose = (item) => {
    onChange(item.name);
    setOpen(false);
    inputRef.current?.focus();
  };

  const onKeyDown = (event) => {
    const lastIndex = suggestions.length - 1;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(0);
      } else {
        setActiveIndex((index) => (index >= lastIndex ? 0 : index + 1));
      }
      return;
    }
    if (event.key === "ArrowUp") {
      if (!open) return;
      event.preventDefault();
      setActiveIndex((index) => (index <= 0 ? lastIndex : index - 1));
      return;
    }
    if (event.key === "Enter" && open && suggestions[activeIndex]) {
      event.preventDefault();
      choose(suggestions[activeIndex]);
      return;
    }
    if (event.key === "Escape") {
      setOpen(false);
    }
    if (event.key === "Tab") {
      setOpen(false);
    }
  };

  const expanded = open && suggestions.length > 0;
  const activeId = expanded
    ? `${listboxId}-option-${activeIndex}`
    : undefined;

  return (
    <div ref={rootRef} className="relative mt-1.5">
      <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        ref={inputRef}
        id={resolvedInputId}
        type="search"
        aria-label="Search colleges by name, city, or tier"
        role="combobox"
        aria-expanded={expanded}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={activeId}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
          setActiveIndex(0);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        autoComplete="off"
        className="field field-search"
      />

      {expanded && (
        <ul
          id={listboxId}
          role="listbox"
          className="pop-in absolute left-0 right-0 top-full z-30 mt-1.5 max-h-72 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-[0_24px_60px_-28px_rgba(36,31,24,0.5)] thin-scrollbar"
        >
          {suggestions.map((item, index) => (
            <li
              key={item.id}
              id={`${listboxId}-option-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              onPointerEnter={() => setActiveIndex(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(item)}
              className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                index === activeIndex
                  ? "bg-indigo-50 text-indigo-800"
                  : "text-slate-700"
              }`}
            >
              <span className="min-w-0">
                <span className="block truncate text-xs font-bold">
                  {item.name}
                </span>
                {(item.tier || item.location) && (
                  <span className="mt-0.5 block truncate text-[10px] text-slate-500">
                    {[item.tier, item.location].filter(Boolean).join(" · ")}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
