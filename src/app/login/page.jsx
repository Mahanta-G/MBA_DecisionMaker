"use client";

import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import { supabase } from "@/utils/supabaseClient";
import {
  readGuestProfile,
  syncUserProfileForUser,
  writeGuestProfile,
} from "@/hooks/useStudentProfile";
import { InlineAlert, StatusPill } from "@/components/ui";
import {
  TEST_ACCOUNT,
  TEST_AUTH_EVENT,
  clearTestUser,
  isTestCredentials,
  readTestAccount,
  writeTestUser,
} from "@/utils/testAuth";

const USERNAME_TAKEN_MESSAGE =
  "This username is already taken. Please choose a different username.";

const subscribeToTestAccount = (callback) => {
  window.addEventListener("storage", callback);
  window.addEventListener(TEST_AUTH_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(TEST_AUTH_EVENT, callback);
  };
};

function getTestAccountSnapshot() {
  const account = readTestAccount();
  return `${account.username}\u0000${account.password}`;
}

function getServerTestAccountSnapshot() {
  return `${TEST_ACCOUNT.username}\u0000${TEST_ACCOUNT.password}`;
}

function parseAvailability(data) {
  if (typeof data === "boolean") return data;
  if (Array.isArray(data)) {
    if (!data.length) return null;
    return parseAvailability(data[0]);
  }
  if (data && typeof data === "object") {
    const value =
      data.available ??
      data.is_available ??
      data.is_username_available ??
      data.available_username;
    return typeof value === "boolean" ? value : null;
  }
  return null;
}

async function checkUsernameAvailable(candidate) {
  const username = String(candidate ?? "").trim();
  if (!username) {
    return { available: false, error: null };
  }
  if (!supabase) {
    return {
      available: null,
      error: new Error("Supabase is not configured."),
    };
  }
  try {
    const { data, error } = await supabase.rpc("is_username_available", {
      candidate_username: username,
    });
    if (error) return { available: null, error };
    const parsed = parseAvailability(data);
    if (parsed === null) {
      return {
        available: null,
        error: new Error("Unexpected username availability response."),
      };
    }
    return { available: parsed, error: null };
  } catch (error) {
    return { available: null, error };
  }
}

function validateUsernameFormat(candidate) {
  const username = String(candidate ?? "").trim();
  if (!username) return "Choose a username.";
  if (username.length < 3) return "Username must be at least 3 characters.";
  if (username.length > 30) return "Username must be 30 characters or fewer.";
  if (!/^[a-zA-Z0-9_]+$/.test(username)) {
    return "Username can only contain letters, numbers, and underscores.";
  }
  return "";
}

function isUniqueUsernameError(error) {
  if (!error) return false;
  const message = String(error.message ?? "");
  return (
    error.code === "23505" ||
    (/duplicate key|unique constraint/i.test(message) &&
      /username|user_profiles/i.test(message))
  );
}

export default function Login() {
  const [mode, setMode] = useState("signin");
  const [username, setUsername] = useState("");
  const [usernameStatus, setUsernameStatus] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [checkingUsername, setCheckingUsername] = useState(false);
  const testAccountSnapshot = useSyncExternalStore(
    subscribeToTestAccount,
    getTestAccountSnapshot,
    getServerTestAccountSnapshot,
  );
  const [testUsername, testPassword] = testAccountSnapshot.split("\u0000");
  const testAccount = { username: testUsername, password: testPassword };
  const usernameCheckId = useRef(0);

  const checkUsername = async (candidate) => {
    const trimmed = String(candidate ?? "").trim();
    const formatError = validateUsernameFormat(trimmed);
    if (formatError) {
      setUsernameStatus({ state: "error", message: formatError });
      return { available: false, error: null };
    }

    const checkId = ++usernameCheckId.current;
    setCheckingUsername(true);
    setUsernameStatus({ state: "checking", message: "Checking availability…" });

    const result = await checkUsernameAvailable(trimmed);
    if (checkId !== usernameCheckId.current) {
      return result;
    }

    setCheckingUsername(false);
    if (result.error) {
      setUsernameStatus({
        state: "error",
        message:
          "Could not check username availability right now. We will verify it when you submit.",
      });
      return result;
    }
    if (!result.available) {
      setUsernameStatus({ state: "taken", message: USERNAME_TAKEN_MESSAGE });
      return { available: false, error: null };
    }

    setUsernameStatus({ state: "available", message: "Username is available." });
    return { available: true, error: null };
  };

  const handleUsernameBlur = () => {
    if (mode !== "signup") return;
    const trimmed = username.trim();
    if (!trimmed) {
      setUsernameStatus(null);
      return;
    }
    void checkUsername(trimmed);
  };

  const submit = async (event) => {
    event.preventDefault();
    setStatus(null);

    const identifier = email.trim();
    const requestedPath = new URLSearchParams(window.location.search).get("next");
    const nextPath =
      requestedPath?.startsWith("/") && !requestedPath.startsWith("//")
        ? requestedPath
        : "/";

    if (mode === "signin" && isTestCredentials(identifier, password)) {
      writeTestUser();
      window.dispatchEvent(new Event(TEST_AUTH_EVENT));
      window.location.assign(nextPath);
      return;
    }

    if (!supabase) {
      setStatus({
        tone: "error",
        message: "Supabase is not configured. Add the environment variables to enable auth.",
      });
      return;
    }

    if (!identifier.includes("@")) {
      setStatus({
        tone: "error",
        message: `Enter the email address linked to your account, or use the test login (${testAccount.username} / ${testAccount.password}).`,
      });
      return;
    }

    const signUpUsername = username.trim();
    if (mode === "signup") {
      const formatError = validateUsernameFormat(signUpUsername);
      if (formatError) {
        setUsernameStatus({ state: "error", message: formatError });
        return;
      }

      const availability = await checkUsername(signUpUsername);
      if (availability.available === false) {
        return;
      }

      const guestProfile = readGuestProfile();
      writeGuestProfile({ ...guestProfile, username: signUpUsername });
    }

    clearTestUser();

    setSubmitting(true);
    try {
      const result =
        mode === "signup"
          ? await supabase.auth.signUp({
              email: identifier,
              password,
              options: { data: { username: signUpUsername } },
            })
          : await supabase.auth.signInWithPassword({
              email: identifier,
              password,
            });

      if (result.error) {
        setStatus({ tone: "error", message: result.error.message });
        return;
      }
      if (mode === "signup" && !result.data.session) {
        setStatus({
          tone: "success",
          message:
            "Check your email to confirm your account, then sign in. Your username will be saved to your profile on first sign-in.",
        });
        return;
      }

      const authUser = result.data.user ?? result.data.session?.user;
      if (result.data.session && authUser) {
        const requestedUsername =
          mode === "signup"
            ? signUpUsername
            : authUser.user_metadata?.username ?? username.trim();
        const { error: profileError } = await syncUserProfileForUser(
          authUser.id,
          { username: requestedUsername },
        );
        if (profileError) {
          if (isUniqueUsernameError(profileError)) {
            await supabase.auth.signOut();
            setUsernameStatus({ state: "taken", message: USERNAME_TAKEN_MESSAGE });
            setStatus({ tone: "warning", message: USERNAME_TAKEN_MESSAGE });
            return;
          }
          setStatus({
            tone: "warning",
            message: `Signed in, but profile sync failed: ${profileError.message}`,
          });
          return;
        }
      }

      window.location.assign(nextPath);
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
                  setUsernameStatus(null);
                  usernameCheckId.current += 1;
                  setCheckingUsername(false);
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
                  setUsernameStatus(null);
                  usernameCheckId.current += 1;
                  setCheckingUsername(false);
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
              {mode === "signup" && (
                <div>
                  <label className="block">
                    <span className="field-label">Username</span>
                    <input
                      required
                      type="text"
                      minLength={3}
                      maxLength={30}
                      autoComplete="username"
                      value={username}
                      onChange={(event) => {
                        setUsername(event.target.value);
                        setUsernameStatus(null);
                        usernameCheckId.current += 1;
                        setCheckingUsername(false);
                      }}
                      onBlur={handleUsernameBlur}
                      placeholder="Choose a unique username"
                      aria-invalid={
                        usernameStatus?.state === "taken" ||
                        usernameStatus?.state === "error"
                      }
                      aria-describedby={
                        usernameStatus ? "username-status" : undefined
                      }
                      className={`field mt-1.5 ${
                        usernameStatus?.state === "taken" ||
                        usernameStatus?.state === "error"
                          ? "border-rose-300"
                          : ""
                      }`}
                    />
                  </label>
                  {usernameStatus && (
                    <p
                      id="username-status"
                      role={
                        usernameStatus.state === "taken" ||
                        usernameStatus.state === "error"
                          ? "alert"
                          : "status"
                      }
                      className={`mt-1.5 text-[11px] font-semibold ${
                        usernameStatus.state === "available"
                          ? "text-emerald-600"
                          : usernameStatus.state === "checking"
                            ? "text-slate-500"
                            : "text-rose-600"
                      }`}
                    >
                      {usernameStatus.message}
                    </p>
                  )}
                </div>
              )}
              <label className="block">
                <span className="field-label">
                  {mode === "signin" ? "Email or username" : "Email"}
                </span>
                <input
                  required
                  type={mode === "signin" ? "text" : "email"}
                  autoComplete={mode === "signin" ? "username" : "email"}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder={
                    mode === "signin" ? "you@example.com or kaito" : "you@example.com"
                  }
                  className="field mt-1.5"
                />
              </label>
              <label className="block">
                <span className="field-label">Password</span>
                <input
                  required
                  type="password"
                  minLength={mode === "signup" ? 6 : undefined}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={mode === "signup" ? "At least 6 characters" : "Your password"}
                  className="field mt-1.5"
                />
              </label>

              {status && <InlineAlert tone={status.tone}>{status.message}</InlineAlert>}

              <button
                type="submit"
                disabled={submitting || (mode === "signup" && checkingUsername)}
                className="btn-primary w-full py-3"
              >
                {submitting
                  ? "Please wait…"
                  : mode === "signup"
                    ? checkingUsername
                      ? "Checking username…"
                      : "Create account"
                    : "Sign in"}
              </button>
            </form>

            {mode === "signin" && (
              <div className="mt-4 rounded-xl border border-dashed border-indigo-200 bg-indigo-50/60 px-4 py-3 text-[11px] leading-5 text-slate-600">
                <span className="font-bold text-indigo-700">Testing login:</span>{" "}
                username <code className="rounded bg-white px-1 py-0.5">{testAccount.username}</code>{" "}
                · password <code className="rounded bg-white px-1 py-0.5">{testAccount.password}</code>
              </div>
            )}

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
