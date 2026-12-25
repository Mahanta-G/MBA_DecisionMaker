"use client";

import { useEffect, useId, useRef, useState } from "react";
import { PREDICTION_MODES } from "@/hooks/usePredictionMode";
import { CheckIcon, ChevronDownIcon } from "@/components/icons";

/**
 * Shared mode selector for the landing predictor and the prediction explorer.
 * "actual" evaluates an existing CAT score; "target" solves for the CAT score
 * an aspirant still needs.
 */
export default function PredictionModeSelect({
  value,
  onChange,
  className = "",
  compact = false,
}) {
  const isTarget = value === "target";
  const [open, setOpen] = useState(false);
  const selectedIndex = Math.max(
    0,
    PREDICTION_MODES.findIndex((option) => option.value === value),
  );
  const [activeIndex, setActiveIndex] = useState(selectedIndex);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const listboxId = useId().replace(/:/g, "");
  const labelId = `${listboxId}-label`;
  const selected = PREDICTION_MODES[selectedIndex] ?? PREDICTION_MODES[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const openMenu = () => {
    setActiveIndex(selectedIndex);
    setOpen(true);
  };

  const choose = (option) => {
    onChange(option.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const onKeyDown = (event) => {
    const { key } = event;
    const lastIndex = PREDICTION_MODES.length - 1;

    if (!open) {
      if (key === "ArrowDown" || key === "ArrowUp" || key === "Enter" || key === " ") {
        event.preventDefault();
        openMenu();
      }
      return;
    }

    if (key === "Escape") {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }
    if (key === "Tab") {
      setOpen(false);
      return;
    }
    if (key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (index >= lastIndex ? 0 : index + 1));
      return;
    }
    if (key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => (index <= 0 ? lastIndex : index - 1));
      return;
    }
    if (key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
      return;
    }
    if (key === "End") {
      event.preventDefault();
      setActiveIndex(lastIndex);
      return;
    }
    if (key === "Enter" || key === " ") {
      event.preventDefault();
      const option = PREDICTION_MODES[activeIndex];
      if (option) choose(option);
    }
  };

  return (
    <div className={className}>
      <span id={labelId} className="field-label">
        What would you like to check?
      </span>
      <div ref={rootRef} className="relative mt-1.5">
        <button
          ref={triggerRef}
          type="button"
          role="combobox"
          aria-labelledby={labelId}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-activedescendant={
            open ? `${listboxId}-option-${activeIndex}` : undefined
          }
          onClick={() => (open ? setOpen(false) : openMenu())}
          onKeyDown={onKeyDown}
          className="field field-select-trigger"
        >
          <span className="min-w-0 truncate">{selected.label}</span>
          <ChevronDownIcon
            className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>

        {open && (
          <ul
            id={listboxId}
            role="listbox"
            aria-labelledby={labelId}
            className="pop-in absolute left-0 right-0 top-full z-30 mt-1.5 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-[0_24px_60px_-28px_rgba(36,31,24,0.5)]"
          >
            {PREDICTION_MODES.map((option, index) => {
              const isSelected = option.value === value;
              const isActive = index === activeIndex;
              return (
                <li
                  key={option.value}
                  id={`${listboxId}-option-${index}`}
                  role="option"
                  aria-selected={isSelected}
                  onPointerEnter={() => setActiveIndex(index)}
                  onClick={() => choose(option)}
                  className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm leading-5 transition ${
                    isSelected
                      ? "bg-indigo-50 font-bold text-indigo-800"
                      : isActive
                        ? "bg-slate-50 font-semibold text-slate-900"
                        : "font-medium text-slate-700"
                  }`}
                >
                  <span>{option.label}</span>
                  {isSelected && (
                    <CheckIcon className="h-4 w-4 shrink-0 text-indigo-700" />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {!compact && (
        <p className="mt-2 text-[11px] leading-5 text-slate-500">
          {isTarget
            ? "You don't need a CAT score for this. Tell us about your marks, work experience, category, and other details, and we'll estimate the CAT score each college would need from you."
            : "Enter the CAT percentile or marks you already have. We'll estimate your chance of a call and the GD/PI score that may be needed next."}
        </p>
      )}
    </div>
  );
}
