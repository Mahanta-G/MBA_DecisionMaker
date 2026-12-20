"use client";

import Link from "next/link";
import { useStudentProfile } from "@/hooks/useStudentProfile";
import { Card, StatusPill } from "@/components/ui";

export default function AboutAccountCard() {
  const { user, profile, loading } = useStudentProfile();
  const signedInName =
    profile?.username?.trim() ||
    user?.user_metadata?.username ||
    user?.email ||
    "";

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-black tracking-[-0.02em] text-slate-950">
          {user ? "Your account" : "Why sign in?"}
        </h2>
        {user && <StatusPill tone="emerald">Signed in</StatusPill>}
      </div>

      {user ? (
        <>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            You&apos;re signed in
            {signedInName ? (
              <>
                {" "}
                as{" "}
                <strong className="font-bold text-slate-800">
                  {signedInName}
                </strong>
              </>
            ) : null}
            . Your scores and profile are saved to your account, and you can share
            college details and notices as a genuine member.
          </p>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            You can update your details from profile settings in the top bar any time.
          </p>
        </>
      ) : (
        <>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            I would have loved to keep every form open without an account. But open
            forms attract bots and spam, and that slows the site down for the real
            aspirants it was made for.
          </p>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            An account keeps things clean and fast. It saves your scores and profile so
            you do not have to enter them again, and it lets you contribute notices and
            college details as a genuine member instead of anonymous spam.
          </p>
        </>
      )}

      <div className="mt-5 flex flex-wrap gap-3">
        {loading ? (
          <span
            className="btn-primary pointer-events-none opacity-60"
            aria-busy="true"
          >
            Checking your account…
          </span>
        ) : user ? (
          <Link href="/home" className="btn-primary">
            Open your dashboard
          </Link>
        ) : (
          <Link href="/login" className="btn-primary">
            Sign in or create an account
          </Link>
        )}
        <Link href="/" className="btn-secondary">
          Try the calculator
        </Link>
      </div>
    </Card>
  );
}
