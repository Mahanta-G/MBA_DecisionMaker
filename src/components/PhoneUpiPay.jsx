"use client";

import { useState } from "react";

const PAYEE_NAME = "Gaurab Mahanta";
const UPI_ACCOUNTS = [
  { id: "gaurabm789@oksbi", label: "SBI" },
  { id: "7002060109@jupiteraxis", label: "Jupiter Axis" },
];
const UPI_APPS = [
  { id: "gpay", label: "Google Pay", scheme: "tez://upi/pay" },
  { id: "phonepe", label: "PhonePe", scheme: "phonepe://pay" },
  { id: "paytm", label: "Paytm", scheme: "paytmmp://pay" },
  { id: "upi", label: "Other UPI app", scheme: "upi://pay" },
];

function buildUpiUri(scheme, upiId) {
  const query = `pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
    PAYEE_NAME,
  )}&cu=INR`;
  return `${scheme}?${query}`;
}

export default function PhoneUpiPay() {
  const [selectedUpiId, setSelectedUpiId] = useState(UPI_ACCOUNTS[0].id);

  return (
    <div className="mt-4 hidden rounded-2xl border border-white/10 bg-white/[0.06] p-3 text-left pointer-coarse:block">
      <p className="text-[11px] font-bold text-white">
        On your phone? Open a UPI app
      </p>
      <p className="mt-1 text-[10px] leading-4 text-slate-300">
        Choose an account and an app. The app opens with the payee filled in, and
        you choose how much to pay.
      </p>

      <div className="mt-3 space-y-2">
        {UPI_ACCOUNTS.map((account) => {
          const selected = account.id === selectedUpiId;
          return (
            <button
              key={account.id}
              type="button"
              aria-pressed={selected}
              onClick={() => setSelectedUpiId(account.id)}
              className={`flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left transition active:scale-[0.99] ${
                selected
                  ? "border-emerald-300/70 bg-emerald-400/15 text-white"
                  : "border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.08]"
              }`}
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
          );
        })}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        {UPI_APPS.map((app) => (
          <a
            key={app.id}
            href={buildUpiUri(app.scheme, selectedUpiId)}
            className="flex items-center justify-center rounded-xl border border-white/15 bg-white/10 px-2.5 py-2.5 text-center text-[11px] font-bold text-white transition hover:bg-white/15 active:scale-[0.98]"
          >
            {app.label}
          </a>
        ))}
      </div>

      <p className="mt-2 text-[9px] leading-4 text-slate-400">
        Enter the amount inside your UPI app. If an app does not open, try another
        option or scan the QR above.
      </p>
    </div>
  );
}
