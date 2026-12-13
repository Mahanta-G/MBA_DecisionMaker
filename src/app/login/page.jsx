"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabase } from "@/utils/supabaseClient";
import { syncUserProfileForUser } from "@/hooks/useStudentProfile";
import { InlineAlert, StatusPill } from "@/components/ui";

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setStatus(null);
    if (!supabase) {
      setStatus({
        tone: "error",
        message: "Supabase is not configured. Add the environment variables to enable auth.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const result =
        mode === "signup"
          ? await supabase.auth.signUp({ email, password })
          : await supabase.auth.signInWithPassword({ email, password });

      if (result.error) {
        setStatus({ tone: "error", message: result.error.message });
        return;
      }
      if (mode === "signup" && !result.data.session) {
        setStatus({
          tone: "success",
          message: "Check your email to confirm your account, then sign in.",
        });
        return;
      }

      const authUser = result.data.user ?? result.data.session?.user;
      if (result.data.session && authUser) {
        const { error: profileError } = await syncUserProfileForUser(authUser.id);
        if (profileError) {
          setStatus({
            tone: "warning",
            message: `Signed in, but profile sync failed: ${profileError.message}`,
          });
          return;
        }
      }

      const requestedPath = new URLSearchParams(window.location.search).get("next");
      const nextPath =
        requestedPath?.startsWith("/") && !requestedPath.startsWith("//")
          ? requestedPath
          : "/";
      router.push(nextPath);
    } catch (error) {
      setStatus({
        tone: "error",
        message: error?.message || "Something went wrong. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-slate-50 px-4 py-10 sm:px-6">
      <div className="mx-auto grid max-w-6xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_30px_80px_-50px_rgba(15,23,42,0.45)] lg:grid-cols-[1.05fr_.95fr]">
        <section className="relative hidden overflow-hidden bg-slate-950 p-10 text-white lg:block">
          <div className="hero-grid pointer-events-none absolute inset-0 opacity-25" />
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="relative flex h-full flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-600 text-sm font-black">
                  C
                </span>
                <div>
                  <p className="text-sm font-black tracking-[-0.03em]">CAT Helper</p>
                  <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">
                    MBA admission intelligence
                  </p>
                </div>
              </div>
              <p className="mt-12 text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-300">
                Your profile, preserved
              </p>
              <h1 className="mt-3 text-3xl font-black leading-10 tracking-[-0.04em]">
                Sign in to unlock the full analytics layer.
              </h1>
              <p className="mt-4 max-w-md text-sm leading-6 text-slate-300">
                Your guest inputs are stored locally first. On first sign-in, CAT Helper migrates
                them into your account and keeps subsequent edits in sync.
              </p>
              <ul className="mt-7 space-y-3 text-sm text-slate-300">
                {[
                  "Expanded weightage and academic slab breakdowns",
                  "Four-year placement and stipend archives",
                  "Profile continuity across devices",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-3">
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-400/15 text-[10px] text-emerald-300">
                      ✓
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-12 border-t border-white/10 pt-5">
              <p className="text-xs font-semibold text-slate-400">Creator motto</p>
              <p className="mt-1 text-sm font-bold text-white">
                “Clarity before confidence. Evidence before ambition.”
              </p>
            </div>
          </div>
        </section>

        <section className="p-6 sm:p-10">
          <div className="mx-auto w-full max-w-md">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">
                  Account access
                </p>
                <h1 className="mt-1 text-2xl font-black tracking-[-0.03em] text-slate-950">
                  {mode === "signup" ? "Create your profile" : "Welcome back"}
                </h1>
              </div>
              <StatusPill tone="emerald">Secure auth</StatusPill>
            </div>

            <div className="mt-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                aria-pressed={mode === "signin"}
                onClick={() => {
                  setMode("signin");
                  setStatus(null);
                }}
                className={`rounded-lg py-2.5 text-xs font-bold transition ${
                  mode === "signin"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                aria-pressed={mode === "signup"}
                onClick={() => {
                  setMode("signup");
                  setStatus(null);
                }}
                className={`rounded-lg py-2.5 text-xs font-bold transition ${
                  mode === "signup"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Sign up
              </button>
            </div>

            <form onSubmit={submit} className="mt-6 space-y-4">
              <label className="block">
                <span className="field-label">Email</span>
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="field mt-1.5"
                />
              </label>
              <label className="block">
                <span className="field-label">Password</span>
                <input
                  required
                  type="password"
                  minLength={6}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 6 characters"
                  className="field mt-1.5"
                />
              </label>

              {status && <InlineAlert tone={status.tone}>{status.message}</InlineAlert>}

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full py-3"
              >
                {submitting
                  ? "Please wait…"
                  : mode === "signup"
                    ? "Create account"
                    : "Sign in"}
              </button>
            </form>

            <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 text-[11px] leading-5 text-slate-500">
              Guest values are saved under{" "}
              <code className="rounded bg-white px-1 py-0.5 text-slate-700">
                cat_helper_guest_profile
              </code>{" "}
              and migrate automatically if no account row exists yet. Category remains a
              client-side preference because it is not stored in{" "}
              <code className="rounded bg-white px-1 py-0.5 text-slate-700">user_profiles</code>.
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <Link href="/" className="text-xs font-bold text-indigo-700 hover:text-indigo-800">
                ← Continue as guest
              </Link>
              <Link href="/home" className="text-xs font-semibold text-slate-500 hover:text-slate-700">
                Home dashboard
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
