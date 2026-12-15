"use client";

import { useMemo, useState } from "react";
import { supabase } from "@/utils/supabaseClient";
import { useStudentProfile } from "@/hooks/useStudentProfile";
import { Card, InlineAlert, StatusPill } from "@/components/ui";
import { toFiniteNumber } from "@/utils/format";

function nameFromUser(user) {
  const metadata = user?.user_metadata ?? {};
  const candidates = [
    metadata.full_name,
    metadata.name,
    metadata.display_name,
    metadata.username,
    metadata.preferred_username,
    user?.email ? String(user.email).split("@")[0] : null,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) return candidate.trim();
  }
  return "";
}

const isPresent = (value) =>
  value !== null && value !== undefined && String(value).trim() !== "";

export default function DonationSection() {
  const { user, profile, loading } = useStudentProfile();
  const [guestName, setGuestName] = useState("");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const autoName = useMemo(
    () => profile?.username?.trim() || nameFromUser(user),
    [profile?.username, user],
  );
  const isSignedIn = Boolean(user);
  const effectiveName = isSignedIn ? autoName : guestName;

  const submit = async (event) => {
    event.preventDefault();
    setStatus(null);

    if (!supabase) {
      setStatus({
        tone: "error",
        message: "Supabase is not configured, so donations cannot be recorded yet.",
      });
      return;
    }

    const donorName = effectiveName.trim();
    if (!donorName) {
      setStatus({
        tone: "warning",
        message: isSignedIn
          ? "Add the name to display with this donation."
          : "Name is required when you are not signed in.",
      });
      return;
    }

    const parsedAmount = toFiniteNumber(amount);
    if (parsedAmount === null || parsedAmount <= 0) {
      setStatus({
        tone: "warning",
        message: "Enter a donation amount greater than 0.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.from("donations").insert({
        donor_name: donorName,
        amount: parsedAmount,
        message: isPresent(message) ? message.trim() : null,
        show_on_website: false,
        submitted_at: new Date().toISOString(),
      });
      if (error) throw error;

      setStatus({
        tone: "success",
        message:
          "Donation details received. It will be reviewed and verified before appearing on the Ranking Board.",
      });
      if (!isSignedIn) {
        setGuestName("");
      }
      setAmount("");
      setMessage("");
    } catch (submitError) {
      setStatus({
        tone: "error",
        message:
          submitError.message ||
          "The donation could not be recorded. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card id="donate" className="scroll-mt-24 overflow-hidden">
      <div className="grid gap-0 lg:grid-cols-[.9fr_1.1fr]">
        <div className="border-b border-slate-100 bg-slate-950 p-6 text-white sm:p-8 lg:border-b-0 lg:border-r">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-300">
            Donation
          </p>
          <h2 className="mt-2 text-2xl font-black tracking-[-0.03em]">
            Support the archive
          </h2>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            Scan the payment QR to contribute. Optionally attach a message with your
            donation; entries and messages are reviewed and verified before they appear
            on the Ranking Board.
          </p>

          <div className="mt-6 rounded-2xl border-2 border-dashed border-indigo-300/50 bg-white/[0.04] p-5 text-center">
            <div className="mx-auto grid h-40 w-40 place-items-center rounded-2xl border border-white/15 bg-white/10 text-center">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-200">
                  QR placeholder
                </p>
                <p className="mt-2 text-sm font-black text-white">UPI / Payment QR</p>
                <p className="mt-1 text-[10px] text-slate-400">
                  Add your scan-and-pay QR here
                </p>
              </div>
            </div>
            <p className="mt-4 text-[11px] leading-5 text-slate-400">
              Replace this placeholder box with your UPI or payment QR image. Aspirants
              can scan and pay from another device.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <StatusPill tone="emerald">Independent project</StatusPill>
            <StatusPill tone="sky">Reviewed before display</StatusPill>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-600">
                Record a donation
              </p>
              <h2 className="mt-1 text-xl font-bold tracking-[-0.02em] text-slate-950">
                Amount, name &amp; optional message
              </h2>
            </div>
            {loading ? (
              <StatusPill>Checking account…</StatusPill>
            ) : isSignedIn ? (
              <StatusPill tone="emerald">Signed in</StatusPill>
            ) : (
              <StatusPill tone="amber">Guest — name required</StatusPill>
            )}
          </div>

          <form onSubmit={submit} className="mt-5 space-y-4">
            <label className="block">
              <span className="field-label">
                Name {isSignedIn ? "(autofilled from profile)" : "(required)"}
              </span>
              <input
                type="text"
                required={!isSignedIn || !autoName}
                readOnly={isSignedIn}
                aria-readonly={isSignedIn}
                value={effectiveName}
                onChange={
                  isSignedIn
                    ? undefined
                    : (event) => setGuestName(event.target.value)
                }
                placeholder={
                  isSignedIn ? "Name from your account" : "Enter your name"
                }
                className={`field mt-1.5 ${
                  isSignedIn
                    ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-500"
                    : ""
                }`}
              />
              {isSignedIn && (
                <span className="mt-1 block text-[10px] text-slate-400">
                  Auto-populated and locked to your signed-in profile.
                </span>
              )}
            </label>

            <label className="block">
              <span className="field-label">Amount (INR, required)</span>
              <input
                type="number"
                min="1"
                step="any"
                required
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="Enter amount greater than 0"
                className="field mt-1.5"
              />
            </label>

            <label className="block">
              <span className="field-label">Message (optional)</span>
              <textarea
                rows={3}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="A note you want reviewed before appearing on the Ranking Board"
                className="field mt-1.5 leading-6"
              />
            </label>

            {status && <InlineAlert tone={status.tone}>{status.message}</InlineAlert>}

            <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary"
              >
                {submitting ? "Recording…" : "Record donation"}
              </button>
              <p className="text-[10px] leading-4 text-slate-400">
                Amount is compulsory. New entries stay pending verification before
                public display.
              </p>
            </div>
          </form>

          <p className="mt-5 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 text-[11px] leading-5 text-slate-500">
            Please pay only through the QR shown here. You can record the donation and
            message after paying so it can be verified against the payment record.
          </p>
        </div>
      </div>
    </Card>
  );
}
