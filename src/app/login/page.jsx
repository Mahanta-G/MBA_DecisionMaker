"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  supabase,
  supabaseKey,
  supabaseUrl,
} from "@/utils/supabaseClient";
import { sanitizeNextPath } from "@/utils/navigation";
import {
  OAUTH_NEXT_COOKIE,
  OAUTH_NEXT_COOKIE_MAX_AGE,
} from "@/utils/oauth";
import {
  readGuestProfile,
  syncUserProfileForUser,
  writeGuestProfile,
} from "@/hooks/useStudentProfile";
import { InlineAlert, StatusPill } from "@/components/ui";
import PasswordInput from "@/components/PasswordInput";
import { ArrowLeftIcon, CheckIcon } from "@/components/icons";
import {
  TEST_ACCOUNT,
  TEST_AUTH_EVENT,
  clearTestUser,
  isTestCredentials,
  readTestAccount,
  readTestUser,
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

function getExplicitNextPath() {
  if (typeof window === "undefined") return null;
  return sanitizeNextPath(
    new URLSearchParams(window.location.search).get("next"),
  );
}

function getSafeNextPath(fallback = "/") {
  return getExplicitNextPath() ?? fallback;
}

function setOAuthNextCookie(nextPath) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  if (!nextPath) {
    document.cookie = `${OAUTH_NEXT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
    return;
  }
  document.cookie = `${OAUTH_NEXT_COOKIE}=${encodeURIComponent(
    nextPath,
  )}; Path=/; Max-Age=${OAUTH_NEXT_COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
}

async function getGoogleProviderStatus() {
  if (!supabaseUrl || !supabaseKey) return "disabled";
  try {
    const response = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: supabaseKey },
      cache: "no-store",
    });
    if (!response.ok) return "unknown";
    const settings = await response.json();
    return settings?.external?.google === true ? "enabled" : "disabled";
  } catch {
    return "unknown";
  }
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 shrink-0">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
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
  const [checkingExistingSession, setCheckingExistingSession] = useState(true);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState("");
  const testAccountSnapshot = useSyncExternalStore(
    subscribeToTestAccount,
    getTestAccountSnapshot,
    getServerTestAccountSnapshot,
  );
  const [testUsername, testPassword] = testAccountSnapshot.split("\u0000");
  const testAccount = { username: testUsername, password: testPassword };
  const usernameCheckId = useRef(0);

  useEffect(() => {
    let active = true;
    const finishChecking = () => {
      if (active) setCheckingExistingSession(false);
    };

    if (readTestUser()) {
      window.location.replace(getSafeNextPath("/home"));
      return () => {
        active = false;
      };
    }

    if (!supabase) {
      finishChecking();
      return () => {
        active = false;
      };
    }

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        if (data?.session?.user) {
          window.location.replace(getSafeNextPath("/home"));
          return;
        }
        finishChecking();
      })
      .catch(finishChecking);

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("oauth_error") !== "1") return;
    const timer = window.setTimeout(() => {
      setGoogleError(
        "Google sign-in was cancelled or could not be completed. Please try again or use email.",
      );
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const startGoogleAuth = async () => {
    setGoogleError("");
    if (!supabase) {
      setGoogleError(
        "Google sign-in is not available right now. Please use email or the demo login.",
      );
      return;
    }

    setGoogleLoading(true);
    const providerStatus = await getGoogleProviderStatus();
    if (providerStatus !== "enabled") {
      setGoogleError(
        providerStatus === "disabled"
          ? "Google sign-in is not enabled yet. Please use email for now."
          : "Google sign-in could not be checked right now. Please try again or use email.",
      );
      setGoogleLoading(false);
      return;
    }

    try {
      setOAuthNextCookie(getExplicitNextPath());
      clearTestUser();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: { prompt: "select_account" },
        },
      });
      if (error) throw error;
    } catch (error) {
      console.error("Google sign-in could not start:", error?.message);
      setOAuthNextCookie(null);
      setGoogleError(
        "Google sign-in could not start right now. Please try again or use email.",
      );
      setGoogleLoading(false);
    }
  };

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
    const nextPath = getSafeNextPath();

    if (mode === "signin" && isTestCredentials(identifier, password)) {
      writeTestUser();
      window.dispatchEvent(new Event(TEST_AUTH_EVENT));
      window.location.assign(nextPath);
      return;
    }

    if (!supabase) {
      setStatus({
        tone: "error",
        message:
          "Online sign-in services are not available right now. Please try again shortly.",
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
          console.error("Profile sync failed:", profileError.message);
          setStatus({
            tone: "warning",
            message:
              "Signed in, but your profile could not be synced right now. You can update it later in profile settings.",
          });
          return;
        }
      }

      window.location.assign(nextPath);
    } catch (error) {
      console.error("Sign-in request failed:", error?.message);
      setStatus({
        tone: "error",
        message: "Something went wrong. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingExistingSession) {
    return (
      <main className="flex min-h-[calc(100dvh-4rem)] items-center justify-center bg-slate-50 px-4 py-10 sm:px-6">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-[0_30px_80px_-50px_rgba(36, 31, 24,0.45)]">
          <div
            className="mx-auto h-10 w-10 rounded-xl border border-indigo-100 bg-indigo-50"
            aria-hidden="true"
          />
          <p
            className="mt-4 text-sm font-bold text-slate-800"
            role="status"
            aria-live="polite"
          >
            Checking your account…
          </p>
          <p className="mt-1.5 text-xs leading-5 text-slate-500">
            If you are already signed in, we will take you straight to your dashboard.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100dvh-4rem)] bg-slate-50 px-4 py-10 sm:px-6">
      <div className="mx-auto grid max-w-6xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_30px_80px_-50px_rgba(36, 31, 24,0.45)] lg:grid-cols-[1.05fr_.95fr]">
        <section className="relative hidden overflow-hidden bg-slate-950 p-10 text-white lg:block">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="relative flex h-full flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="brand-logo brand-logo--on-dark" aria-hidden="true">
                  <Image
                    src="/Logo.png"
                    alt=""
                    width={512}
                    height={512}
                    priority
                    sizes="128px"
                  />
                </span>
                <div>
                  <p className="text-sm font-black tracking-[-0.03em]">CAT Helper</p>
                  <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">
                    CAT &amp; B-school planning
                  </p>
                </div>
              </div>
              <h1 className="mt-10 text-3xl font-black leading-10 tracking-[-0.04em]">
                Save your profile once. Reuse it every time.
              </h1>
              <p className="mt-4 max-w-md text-sm leading-6 text-slate-300">
                Signing in keeps the tools fast and spam-free, saves your scores for next
                time, and lets you share verified college details with the community.
              </p>
              <ul className="mt-7 space-y-3 text-sm text-slate-300">
                {[
                  "Your scores and profile saved for next time",
                  "Detailed score breakdowns for each college",
                  "A trusted account for sharing corrections and experiences",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-3">
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-400/15 text-emerald-300">
                      <CheckIcon className="h-3 w-3" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-12 border-t border-white/10 pt-5">
              <p className="text-xs font-semibold text-slate-400">A promise from Gaurab</p>
              <p className="mt-1 text-sm font-bold text-white">
                Your details stay private. No ads, no selling your data.
              </p>
            </div>
          </div>
        </section>

        <section className="p-6 sm:p-10">
          <div className="mx-auto w-full max-w-md">
            <div className="flex items-center justify-between gap-3">
              <h1 className="text-2xl font-black tracking-[-0.03em] text-slate-950">
                {mode === "signup" ? "Create your account" : "Welcome back"}
              </h1>
              <StatusPill tone="emerald">Private &amp; secure</StatusPill>
            </div>

            <div className="mt-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                aria-pressed={mode === "signin"}
                onClick={() => {
                  setMode("signin");
                  setStatus(null);
                  setGoogleError("");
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
                  setGoogleError("");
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

            <div className="mt-5">
              <button
                type="button"
                onClick={startGoogleAuth}
                disabled={googleLoading || submitting}
                className="btn-secondary w-full disabled:cursor-wait disabled:opacity-60"
              >
                <GoogleIcon />
                {googleLoading ? "Checking Google sign-in…" : "Continue with Google"}
              </button>
              <p className="mt-2 text-center text-[10px] leading-4 text-slate-400">
                Sign in or create an account with your Google email.
              </p>
              {googleError && (
                <InlineAlert tone="error" className="mt-3">
                  {googleError}
                </InlineAlert>
              )}
            </div>

            <div className="my-5 flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-slate-200" />
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                or use email
              </span>
              <span className="h-px flex-1 bg-slate-200" />
            </div>

            <form onSubmit={submit} className="space-y-4">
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
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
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
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={254}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder={
                    mode === "signin" ? "you@example.com or kaito" : "you@example.com"
                  }
                  className="field mt-1.5"
                />
              </label>
              <div className="block">
                <label htmlFor="login-password" className="field-label">
                  Password
                </label>
                <PasswordInput
                  id="login-password"
                  required
                  minLength={mode === "signup" ? 6 : undefined}
                  maxLength={72}
                  autoComplete={
                    mode === "signup" ? "new-password" : "current-password"
                  }
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={
                    mode === "signup" ? "At least 6 characters" : "Your password"
                  }
                  className="mt-1.5"
                />
              </div>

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
                <span className="font-bold text-indigo-700">Demo login:</span>{" "}
                username <code className="rounded bg-white px-1 py-0.5">{testAccount.username}</code>{" "}
                · password <code className="rounded bg-white px-1 py-0.5">{testAccount.password}</code>
              </div>
            )}

            <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 text-[11px] leading-5 text-slate-500">
              You can use the calculator as a guest. Details entered before signing in
              stay on this device and move to your account when you sign in, so you do
              not have to enter them again. We never sell your details or share them
              with advertisers.
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <Link href="/" className="-my-2 inline-flex items-center gap-1.5 py-2 text-xs font-bold text-indigo-700 hover:text-indigo-800">
                <ArrowLeftIcon className="h-3.5 w-3.5" />
                Keep browsing as guest
              </Link>
              <Link href="/home" className="-my-2 inline-flex items-center py-2 text-xs font-semibold text-slate-500 hover:text-slate-700">
                My dashboard
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
