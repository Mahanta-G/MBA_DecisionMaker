"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { useStudentProfile } from "@/hooks/useStudentProfile";
import { Card, InlineAlert, StatusPill } from "@/components/ui";
import PhoneUpiPay from "@/components/PhoneUpiPay";
import { toFiniteNumber } from "@/utils/format";
import { DEFAULT_UPI_ID, UPI_ACCOUNTS } from "@/utils/upiAccounts";
import { INPUT_LIMITS, validateMaxLength, validateRange } from "@/utils/validation";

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
  const [selectedUpiId, setSelectedUpiId] = useState(DEFAULT_UPI_ID);

  const selectedUpiAccount = useMemo(
    () =>
      UPI_ACCOUNTS.find((account) => account.id === selectedUpiId) ??
      UPI_ACCOUNTS[0],
    [selectedUpiId],
  );

  const autoName = useMemo(
    () => profile?.username?.trim() || nameFromUser(user),
    [profile?.username, user],
  );
  const isSignedIn = Boolean(user);
  const effectiveName = isSignedIn ? autoName : guestName;

  const submit = async (event) => {
    event.preventDefault();
    setStatus(null);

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
    const nameError = validateMaxLength(
      "Name",
      donorName,
      INPUT_LIMITS.donationName,
    );
    if (nameError) {
      setStatus({ tone: "warning", message: nameError });
      return;
    }

    const trimmedMessage = isPresent(message) ? message.trim() : "";
    const messageError = validateMaxLength(
      "Message",
      trimmedMessage,
      INPUT_LIMITS.donationMessage,
    );
    if (messageError) {
      setStatus({ tone: "warning", message: messageError });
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
    const amountError = validateRange("Donation amount", parsedAmount, {
      max: INPUT_LIMITS.donationMaxAmount,
    });
    if (amountError) {
      setStatus({ tone: "warning", message: amountError });
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/donations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          donorName,
          amount: parsedAmount,
          message: trimmedMessage || null,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 429) {
          setStatus({
            tone: "warning",
            message:
              result.message ??
              "Too many donation submissions. Please wait a few minutes and try again.",
          });
          return;
        }
        setStatus({
          tone: "error",
          message:
            result.message ??
            "The donation could not be recorded. Please try again.",
        });
        return;
      }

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
      console.error("Donation could not be recorded:", submitError?.message);
      setStatus({
        tone: "error",
        message: "The donation could not be recorded. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card id="donate" className="overflow-hidden">
      <div className="grid grid-cols-1 gap-0 lg:grid-cols-[.9fr_1.1fr]">
        <div className="border-b border-slate-100 bg-slate-950 p-6 text-white sm:p-8 lg:border-b-0 lg:border-r">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-300">
            Support the project
          </p>
          <h2 className="mt-2 text-2xl font-black tracking-[-0.03em]">
            Support{" "}
            <span className="relative inline-block">
              the project
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-1 inset-y-0"
              >
                <span className="absolute left-0 top-1/2 h-[2.5px] w-full -translate-y-1/2 -rotate-12 rounded-full bg-red-500" />
                <span className="absolute left-0 top-1/2 h-[2.5px] w-full -translate-y-1/2 rotate-12 rounded-full bg-red-500" />
              </span>
            </span>{" "}
            Me
          </h2>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            I need to clear out my chai tapri ka khaata 😭 And some help for future
            chai breaks.. Thore paise de do, bhagwaan aapka bhala karega 🥀🥀
          </p>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            All donations go toward hosting, keeping the lights on, and funding my
            chai breaks :p If there&apos;s anything left over, it&apos;s definitely
            getting pumped into upgrading this website XD. Scan the QR to
            contribute, and add a message if you like. Donations and messages are
            checked before they appear on the support board.
          </p>

          <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-center">
            <div className="mx-auto w-fit max-w-full overflow-hidden rounded-2xl bg-[#ffffff] p-2.5 shadow-[0_18px_45px_-25px_rgba(0,0,0,0.8)]">
              <Image
                key={selectedUpiAccount.id}
                src={selectedUpiAccount.qrSrc}
                alt={selectedUpiAccount.qrAlt}
                width={selectedUpiAccount.qrWidth}
                height={selectedUpiAccount.qrHeight}
                sizes="(max-width: 640px) 190px, 210px"
                className="h-auto w-[190px] max-w-full rounded-xl"
              />
            </div>
            <p className="mt-3 text-[11px] leading-5 text-slate-300">
              Scan with any UPI app to pay any amount.
            </p>
            <PhoneUpiPay
              selectedUpiId={selectedUpiId}
              onSelectUpiId={setSelectedUpiId}
            />
          </div>

          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <StatusPill tone="emerald">Independent project</StatusPill>
            <StatusPill tone="amber">Chai-powered</StatusPill>
            <StatusPill tone="sky">Reviewed before display</StatusPill>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-600">
                Record your support
              </p>
              <h2 className="mt-1 text-xl font-bold tracking-[-0.02em] text-slate-950">
                Amount, name &amp; an optional message
              </h2>
            </div>
            {loading ? (
              <StatusPill>Checking account…</StatusPill>
            ) : isSignedIn ? (
              <StatusPill tone="emerald">Signed in</StatusPill>
            ) : (
              <StatusPill tone="amber">Guest: name required</StatusPill>
            )}
          </div>

          <form onSubmit={submit} className="mt-5 space-y-4">
            <label className="block">
              <span className="field-label">
                Name {isSignedIn ? "(from your account)" : "(required)"}
              </span>
              <input
                type="text"
                aria-label="Name for the support record"
                required={!isSignedIn || !autoName}
                readOnly={isSignedIn}
                aria-readonly={isSignedIn}
                maxLength={INPUT_LIMITS.donationName}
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
                  Filled in from your account and cannot be changed here.
                </span>
              )}
            </label>

            <label className="block">
              <span className="field-label">Amount in INR (required)</span>
              <input
                type="number"
                aria-label="Donation amount in INR"
                min="1"
                max={INPUT_LIMITS.donationMaxAmount}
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
                aria-label="Optional message for the support record"
                maxLength={INPUT_LIMITS.donationMessage}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="A note you would like to share with others (optional)"
                className="field mt-1.5 leading-6"
              />
            </label>

            {status && <InlineAlert tone={status.tone}>{status.message}</InlineAlert>}

            <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
              <button
                type="submit"
                aria-label={submitting ? "Saving support record" : "Save my support"}
                disabled={submitting}
                className="btn-primary"
              >
                {submitting ? "Saving…" : "Save my support"}
              </button>
              <p className="text-[10px] leading-4 text-slate-400">
                Amount is required. New entries are checked before they appear publicly.
              </p>
            </div>
          </form>

          <p className="mt-5 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 text-[11px] leading-5 text-slate-500">
            Please pay only through the QR or phone payment options shown here. Recording
            your support after paying helps us match it to the payment record.
          </p>
        </div>
      </div>
    </Card>
  );
}
