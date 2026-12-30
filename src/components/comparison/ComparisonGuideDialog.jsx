"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { CloseIcon } from "@/components/icons";

const GUIDE_STEPS = [
  {
    title: "Overview",
    body: "See every college in one table. Swipe or scroll sideways to compare fees, seats, placements, stipends, cutoffs, call chances, ROI, and difficulty. Multi-year values stay together in one cell, with one sample comparison at the bottom.",
  },
  {
    title: "Placement & stipend",
    body: "Explore four-year placement and stipend trends with bar or line charts. Pick as many colleges as you like; if you add more than four, we suggest adding another comparison panel for easier visibility.",
  },
  {
    title: "Custom compare",
    body: "Pick any number of colleges and open the Attributes button to choose columns. All attributes are shown by default; three or more colleges switch to the table automatically, while one or two can use charts.",
  },
];

export default function ComparisonGuideDialog({
  open,
  onClose,
  returnFocusRef = null,
}) {
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const previousFocus = document.activeElement;
    const returnFocusNode = returnFocusRef?.current ?? previousFocus;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    const frame = window.requestAnimationFrame(() =>
      closeButtonRef.current?.focus(),
    );
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (
        returnFocusNode instanceof HTMLElement &&
        returnFocusNode.isConnected
      ) {
        returnFocusNode.focus({ preventScroll: true });
      }
    };
  }, [open, onClose, returnFocusRef]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="safe-overlay fixed inset-0 z-[85] overflow-y-auto bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="comparison-guide-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex min-h-full items-center justify-center">
        <div className="w-full max-w-lg rounded-[22px] border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">
              Quick guide
            </p>
            <h2
              id="comparison-guide-title"
              className="mt-1 text-xl font-black tracking-[-0.03em] text-slate-950"
            >
              How to compare colleges
            </h2>
            <p className="mt-1.5 text-xs leading-5 text-slate-500">
              Three ways to compare, depending on what you need.
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close comparison guide"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-slate-200 text-slate-500 transition hover:border-indigo-200 hover:text-indigo-700"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <ol className="mt-5 space-y-3">
          {GUIDE_STEPS.map((step, index) => (
            <li
              key={step.title}
              className="rounded-xl border border-slate-100 bg-slate-50/60 p-3"
            >
              <div className="flex items-start gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-indigo-600 text-[11px] font-black text-white">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-black text-slate-900">
                    {step.title}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    {step.body}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-indigo-700">
            Good to know
          </p>
          <ul className="mt-2 space-y-1.5 text-xs leading-5 text-slate-700">
            <li>
              College columns start <strong>unpinned</strong> so tables stay wide
              on phones. Tap <strong>Pin column</strong> in the College header to
              keep names visible while you scroll, or <strong>Unpin column</strong>{" "}
              to release it.
            </li>
            <li>
              Need a correction or missing detail? Use{" "}
              <strong>Add college details</strong> below any table to share what
              you know.
            </li>
          </ul>
        </div>

          <button
            type="button"
            onClick={onClose}
            className="btn-primary mt-5 w-full"
          >
            Got it
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
