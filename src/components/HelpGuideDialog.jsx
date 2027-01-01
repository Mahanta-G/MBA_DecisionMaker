"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { CloseIcon } from "@/components/icons";
import { trapTabKey } from "@/utils/focusTrap";

export default function HelpGuideDialog({
  open,
  onClose,
  returnFocusRef = null,
  dialogTitleId = "help-guide-title",
  eyebrow = "Quick guide",
  title,
  intro = "",
  steps = [],
  tips = [],
  tipsTitle = "Good to know",
  closeButtonLabel = "Got it",
  closeLabel = "Close guide",
}) {
  const closeButtonRef = useRef(null);
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const previousFocus = document.activeElement;
    const returnFocusNode = returnFocusRef?.current ?? previousFocus;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === "Tab") {
        trapTabKey(event, dialogRef.current);
      }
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
      ref={dialogRef}
      className="safe-overlay fixed inset-0 z-[85] overflow-y-auto bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={dialogTitleId}
      tabIndex={-1}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex min-h-full items-center justify-center">
        <div className="w-full max-w-lg rounded-[22px] border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">
                {eyebrow}
              </p>
              <h2
                id={dialogTitleId}
                className="mt-1 text-xl font-black tracking-[-0.03em] text-slate-950"
              >
                {title}
              </h2>
              {intro && (
                <p className="mt-1.5 text-xs leading-5 text-slate-500">
                  {intro}
                </p>
              )}
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-slate-200 text-slate-500 transition hover:border-indigo-200 hover:text-indigo-700"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>

          {steps.length > 0 && (
            <ol className="mt-5 space-y-3">
              {steps.map((step, index) => (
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
          )}

          {tips.length > 0 && (
            <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-indigo-700">
                {tipsTitle}
              </p>
              <ul className="mt-2 space-y-1.5 text-xs leading-5 text-slate-700">
                {tips.map((tip, index) => (
                  <li key={index}>{tip}</li>
                ))}
              </ul>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="btn-primary mt-5 w-full"
          >
            {closeButtonLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
