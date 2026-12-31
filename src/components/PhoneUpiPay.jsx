"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { CheckIcon } from "@/components/icons";

const UPI_ACCOUNTS = [
  { id: "gaurabm789@oksbi", label: "SBI" },
  { id: "kaito@jupiteraxis", label: "Jupiter Axis" },
];
const UPI_APPS = [
  {
    id: "gpay",
    label: "Google Pay",
    androidScheme: "tez://upi/pay",
    iosScheme: "gpay://upi/pay",
  },
  { id: "phonepe", label: "PhonePe", scheme: "phonepe://pay" },
  { id: "paytm", label: "Paytm", scheme: "paytmmp://pay" },
  { id: "upi", label: "Other UPI app", scheme: null },
];
const TOAST_DURATION_MS = 5000;
const COPIED_BADGE_DURATION_MS = 1600;

function isIOSDevice() {
  if (typeof navigator === "undefined") return false;
  const userAgent = navigator.userAgent || "";
  return (
    /iPad|iPhone|iPod/.test(userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

const subscribeToNothing = () => () => {};
const getIsIOSClientSnapshot = () => isIOSDevice();
const getIsIOSServerSnapshot = () => false;

function getLaunchScheme(app, isIOS) {
  if (app.androidScheme) {
    return isIOS ? app.iosScheme : app.androidScheme;
  }
  return app.scheme ?? null;
}

async function copyTextToClipboard(text) {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to the legacy copy path when clipboard access is blocked.
    }
  }

  if (typeof document === "undefined") return false;

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.left = "-9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus({ preventScroll: true });
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } finally {
      document.body.removeChild(textarea);
    }
    return copied;
  } catch {
    return false;
  }
}

function CopyIcon({ className = "h-3.5 w-3.5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </svg>
  );
}

export default function PhoneUpiPay() {
  const [selectedUpiId, setSelectedUpiId] = useState(UPI_ACCOUNTS[0].id);
  const [toastMessage, setToastMessage] = useState("");
  const [copiedAccountId, setCopiedAccountId] = useState(null);
  const isIOS = useSyncExternalStore(
    subscribeToNothing,
    getIsIOSClientSnapshot,
    getIsIOSServerSnapshot,
  );
  const toastTimerRef = useRef(null);
  const copiedTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      window.clearTimeout(toastTimerRef.current);
      window.clearTimeout(copiedTimerRef.current);
    };
  }, []);

  const showToast = (message) => {
    setToastMessage(message);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(
      () => setToastMessage(""),
      TOAST_DURATION_MS,
    );
  };

  const markCopied = (accountId) => {
    setCopiedAccountId(accountId);
    window.clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = window.setTimeout(() => {
      setCopiedAccountId((current) => (current === accountId ? null : current));
    }, COPIED_BADGE_DURATION_MS);
  };

  const copyAccountUpiId = async (account) => {
    const copied = await copyTextToClipboard(account.id);
    if (!copied) {
      showToast("Could not copy the UPI ID. Please copy it manually.");
      return;
    }
    markCopied(account.id);
    showToast(`UPI ID (${account.id}) copied to clipboard!`);
  };

  const handleUpiAppClick = (app) => {
    const upiId = selectedUpiId;
    const copyResult = copyTextToClipboard(upiId);
    showToast(
      `UPI ID (${upiId}) copied to clipboard! Paste it in ${app.label} to pay.`,
    );
    copyResult.then((copied) => {
      if (!copied) {
        showToast("Could not copy the UPI ID. Please copy it manually.");
      }
    });
  };

  return (
    <>
      <div className="mt-4 hidden rounded-2xl border border-white/10 bg-white/[0.06] p-3 text-left pointer-coarse:block">
        <p className="text-[11px] font-bold text-white">
          On your phone? Open a UPI app
        </p>
        <p className="mt-1 text-[10px] leading-4 text-slate-300">
          Select an account and tap an app below. We&apos;ll copy the UPI ID and
          open the app for you.
        </p>

        <div className="mt-3 space-y-2">
          {UPI_ACCOUNTS.map((account) => {
            const selected = account.id === selectedUpiId;
            const copied = copiedAccountId === account.id;
            return (
              <div
                key={account.id}
                className={`flex w-full items-center gap-2 rounded-xl border px-2.5 py-2 transition ${
                  selected
                    ? "border-emerald-300/70 bg-emerald-400/15 text-white"
                    : "border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.08]"
                }`}
              >
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setSelectedUpiId(account.id)}
                  className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left transition active:scale-[0.99]"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[11px] font-bold">
                      {account.id}
                    </span>
                    <span className="mt-0.5 block text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                      {account.label}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold ${
                      selected
                        ? "bg-emerald-300/20 text-emerald-100"
                        : "bg-white/5 text-slate-400"
                    }`}
                  >
                    {selected ? "Selected" : "Use"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => copyAccountUpiId(account)}
                  aria-label={
                    copied
                      ? `${account.id} copied to clipboard`
                      : `Copy ${account.id} to clipboard`
                  }
                  title={copied ? "Copied!" : `Copy ${account.id}`}
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg border transition active:scale-95 ${
                    copied
                      ? "border-emerald-300/60 bg-emerald-400/20 text-emerald-100"
                      : "border-white/15 bg-white/10 text-white hover:bg-white/15"
                  }`}
                >
                  {copied ? (
                    <CheckIcon className="h-3.5 w-3.5" />
                  ) : (
                    <CopyIcon className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {UPI_APPS.map((app) => {
            const launchScheme = getLaunchScheme(app, isIOS);
            const appButtonClass =
              "flex items-center justify-center rounded-xl border border-white/15 bg-white/10 px-2.5 py-2.5 text-center text-[11px] font-bold text-white transition hover:bg-white/15 active:scale-[0.98]";
            if (!launchScheme) {
              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => handleUpiAppClick(app)}
                  className={appButtonClass}
                >
                  {app.label}
                </button>
              );
            }
            return (
              <a
                key={app.id}
                href={launchScheme}
                onClick={() => handleUpiAppClick(app)}
                className={appButtonClass}
              >
                {app.label}
              </a>
            );
          })}
        </div>

        <p className="mt-3 rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-2 text-[10px] leading-4 text-slate-300">
          <span className="font-bold text-white">How it works:</span> Tap a UPI app
          above to open it and copy the selected UPI ID. In the app, choose Pay to
          Anyone or Pay UPI ID, paste the copied ID, enter the donation amount, and
          pay. If the app does not open, try another option or scan the QR above.
        </p>
      </div>

      {toastMessage && typeof document !== "undefined"
        ? createPortal(
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-none fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] z-[100] mx-auto max-w-sm rounded-xl border border-emerald-300/40 bg-slate-950/95 px-4 py-3 text-center text-[11px] font-semibold leading-5 text-white shadow-[0_18px_45px_-15px_rgba(0,0,0,0.75)] backdrop-blur"
            >
              {toastMessage}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
