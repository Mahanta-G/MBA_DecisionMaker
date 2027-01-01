"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/utils/supabaseClient";
import {
  readAccountProfileCache,
  updateUserProfileFields,
  writeAccountProfileCache,
} from "@/hooks/useStudentProfile";
import { InlineAlert } from "@/components/ui";
import PasswordInput from "@/components/PasswordInput";
import { CloseIcon } from "@/components/icons";
import { useTheme } from "@/components/ThemeProvider";
import {
  TEST_AUTH_EVENT,
  updateTestPassword,
  updateTestProfile,
} from "@/utils/testAuth";
import { INPUT_LIMITS } from "@/utils/validation";
import { trapTabKey } from "@/utils/focusTrap";

const USERNAME_TAKEN_MESSAGE =
  "This username is already taken. Please choose a different username.";

function normalizeUsername(value) {
  return typeof value === "string" ? value.trim() : "";
}

function validateUsernameFormat(candidate) {
  const username = normalizeUsername(candidate);
  if (!username) return "Choose a username.";
  if (username.length < 3) return "Username must be at least 3 characters.";
  if (username.length > 30) return "Username must be 30 characters or fewer.";
  if (!/^[a-zA-Z0-9_]+$/.test(username)) {
    return "Username can only contain letters, numbers, and underscores.";
  }
  return "";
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
  const username = normalizeUsername(candidate);
  if (!username) return { available: false, error: null };
  if (!supabase) {
    return { available: null, error: new Error("Supabase is not configured.") };
  }
  try {
    const { data, error } = await supabase.rpc("is_username_available", {
      candidate_username: username,
    });
    if (error) return { available: null, error };
    return { available: parseAvailability(data), error: null };
  } catch (error) {
    return { available: null, error };
  }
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

function initialIdentity(user) {
  const metadata = user?.user_metadata ?? {};
  const username =
    normalizeUsername(metadata.username) ||
    (user?.email ? String(user.email).split("@")[0] : "");
  const displayName =
    (typeof metadata.display_name === "string" && metadata.display_name.trim()) ||
    (typeof metadata.full_name === "string" && metadata.full_name.trim()) ||
    "";
  return { username, displayName };
}

export default function ProfileSettingsDialog({
  user,
  initialSection = "profile",
  onClose,
}) {
  const { isDark, toggleTheme } = useTheme();
  const initial = initialIdentity(user);
  const [username, setUsername] = useState(initial.username);
  const [displayName, setDisplayName] = useState(initial.displayName);
  const [profileStatus, setProfileStatus] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState(null);
  const [savingPassword, setSavingPassword] = useState(false);
  const usernameRef = useRef(null);
  const newPasswordRef = useRef(null);
  const darkToggleRef = useRef(null);
  const dialogRef = useRef(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === "Tab") {
        trapTabKey(event, dialogRef.current);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      if (previousFocus?.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [onClose]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (initialSection === "password") {
        newPasswordRef.current?.focus();
        newPasswordRef.current?.scrollIntoView({ block: "center" });
      } else if (initialSection === "appearance") {
        darkToggleRef.current?.focus();
      } else {
        usernameRef.current?.focus();
        usernameRef.current?.select?.();
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [initialSection]);

  if (!user) return null;

  const saveProfile = async (event) => {
    event.preventDefault();
    setProfileStatus(null);

    const trimmedUsername = normalizeUsername(username);
    const formatError = validateUsernameFormat(trimmedUsername);
    if (formatError) {
      setProfileStatus({ tone: "error", message: formatError });
      return;
    }
    const trimmedDisplayName = displayName.trim();
    if (trimmedDisplayName.length > 60) {
      setProfileStatus({
        tone: "error",
        message: "Display name must be 60 characters or fewer.",
      });
      return;
    }

    setSavingProfile(true);
    try {
      if (user.isTestUser) {
        updateTestProfile({
          username: trimmedUsername,
          display_name: trimmedDisplayName,
        });
        writeAccountProfileCache(user.id, {
          ...readAccountProfileCache(user.id),
          username: trimmedUsername,
          email: user.email ?? "",
          full_name: trimmedDisplayName || trimmedUsername,
        });
        window.dispatchEvent(new Event(TEST_AUTH_EVENT));
        setProfileStatus({
          tone: "success",
          message: "Profile settings saved for this demo account.",
        });
        return;
      }

      if (!supabase) {
        throw new Error("Supabase is not configured.");
      }

      const currentUsername = normalizeUsername(user.user_metadata?.username);
      const usernameChanged =
        trimmedUsername.toLowerCase() !== currentUsername.toLowerCase();

      if (usernameChanged) {
        const availability = await checkUsernameAvailable(trimmedUsername);
        if (availability.available === false) {
          setProfileStatus({ tone: "error", message: USERNAME_TAKEN_MESSAGE });
          return;
        }

        const { error: profileError } = await updateUserProfileFields(
          user.id,
          { username: trimmedUsername },
        );
        if (profileError) {
          if (isUniqueUsernameError(profileError)) {
            setProfileStatus({
              tone: "error",
              message: USERNAME_TAKEN_MESSAGE,
            });
            return;
          }
          throw profileError;
        }
      }

      const { error: authError } = await supabase.auth.updateUser({
        data: {
          ...(user.user_metadata ?? {}),
          username: trimmedUsername,
          display_name: trimmedDisplayName || null,
          full_name: trimmedDisplayName || trimmedUsername,
        },
      });
      if (authError) throw authError;

      const { error: identityError } = await updateUserProfileFields(
        user.id,
        {
          username: trimmedUsername,
          email: user.email ?? "",
          full_name: trimmedDisplayName || trimmedUsername,
        },
      );
      if (identityError) {
        if (isUniqueUsernameError(identityError)) {
          setProfileStatus({ tone: "error", message: USERNAME_TAKEN_MESSAGE });
          return;
        }
        throw identityError;
      }

      writeAccountProfileCache(user.id, {
        ...readAccountProfileCache(user.id),
        username: trimmedUsername,
        email: user.email ?? "",
        full_name: trimmedDisplayName || trimmedUsername,
      });
      setProfileStatus({
        tone: "success",
        message: "Profile settings updated.",
      });
    } catch (error) {
      if (isUniqueUsernameError(error)) {
        setProfileStatus({ tone: "error", message: USERNAME_TAKEN_MESSAGE });
      } else {
        console.error("Profile settings could not be updated:", error?.message);
        setProfileStatus({
          tone: "error",
          message:
            "Profile settings could not be updated. Please try again.",
        });
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (event) => {
    event.preventDefault();
    setPasswordStatus(null);

    if (newPassword.length < INPUT_LIMITS.passwordMin) {
      setPasswordStatus({
        tone: "error",
        message: "New password must be at least 6 characters.",
      });
      return;
    }
    if (newPassword.length > INPUT_LIMITS.passwordMax) {
      setPasswordStatus({
        tone: "error",
        message: "New password must be 72 characters or fewer.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus({
        tone: "error",
        message: "New password and confirmation do not match.",
      });
      return;
    }

    setSavingPassword(true);
    try {
      if (user.isTestUser) {
        updateTestPassword(newPassword);
        setNewPassword("");
        setConfirmPassword("");
        setPasswordStatus({
          tone: "success",
          message:
            "Demo account password updated. Use the new password next time you sign in.",
        });
        return;
      }

      if (!supabase) {
        throw new Error("Supabase is not configured.");
      }
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) throw error;
      setNewPassword("");
      setConfirmPassword("");
      setPasswordStatus({
        tone: "success",
        message: "Password updated. You remain signed in on this device.",
      });
    } catch (error) {
      console.error("Password could not be updated:", error?.message);
      setPasswordStatus({
        tone: "error",
        message: "Password could not be updated. Please try again.",
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const sectionHighlight = (section) =>
    initialSection === section ? "ring-2 ring-indigo-100/60" : "";

  return (
    <div
      className="safe-overlay fixed inset-0 z-[100] overflow-y-auto bg-slate-950/60 thin-scrollbar"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="flex min-h-full items-center justify-center py-2"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-settings-title"
          tabIndex={-1}
          className="my-auto w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_30px_80px_-30px_rgba(36, 31, 24,0.65)] sm:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">
                Account settings
              </p>
              <h2
                id="profile-settings-title"
                className="mt-1 text-xl font-black tracking-[-0.03em] text-slate-950"
              >
                Profile settings
              </h2>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                Manage your appearance, profile details, and password.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close profile settings"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-500 transition hover:bg-slate-50 hover:text-slate-800 sm:h-9 sm:w-9"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 space-y-4">
            <section
              aria-labelledby="settings-appearance-title"
              className={`rounded-2xl border border-slate-200 bg-slate-50/60 p-4 ${sectionHighlight("appearance")}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">
                    Appearance
                  </p>
                  <h3
                    id="settings-appearance-title"
                    className="mt-0.5 text-sm font-bold text-slate-900"
                  >
                    Dark mode
                  </h3>
                  <p className="mt-1 text-[11px] leading-5 text-slate-500">
                    Switch the dashboard between light and dark themes. Your preference is
                    saved on this device.
                  </p>
                </div>
                <button
                  type="button"
                  ref={darkToggleRef}
                  role="switch"
                  aria-checked={isDark}
                  aria-label="Toggle dark mode"
                  onClick={toggleTheme}
                  className="grid h-11 w-14 shrink-0 place-items-center rounded-xl"
                >
                  <span
                    className={`relative inline-flex h-6 w-11 items-center rounded-full border transition ${
                      isDark
                        ? "border-indigo-600 bg-indigo-600"
                        : "border-slate-300 bg-slate-200"
                    }`}
                  >
                    <span
                      className={`toggle-knob absolute left-0.5 top-0.5 h-4 w-4 rounded-full shadow-sm transition-transform ${
                        isDark ? "translate-x-5" : ""
                      }`}
                    />
                  </span>
                </button>
              </div>
            </section>

            <section
              aria-labelledby="settings-profile-title"
              className={`rounded-2xl border border-slate-200 bg-white p-4 ${sectionHighlight("profile")}`}
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">
                Profile
              </p>
              <h3
                id="settings-profile-title"
                className="mt-0.5 text-sm font-bold text-slate-900"
              >
                Profile details
              </h3>
              <form onSubmit={saveProfile} className="mt-3 space-y-3">
                <label className="block">
                  <span className="field-label">Username</span>
                  <input
                    ref={usernameRef}
                    type="text"
                    aria-label="Username"
                    required
                    minLength={3}
                    maxLength={30}
                    autoComplete="username"
                    value={username}
                    onChange={(event) => {
                      setUsername(event.target.value);
                      setProfileStatus(null);
                    }}
                    placeholder="Your unique username"
                    className="field mt-1.5"
                  />
                  <span className="mt-1 block text-[10px] leading-4 text-slate-400">
                    3–30 characters. Letters, numbers, and underscores only.
                  </span>
                </label>
                <label className="block">
                  <span className="field-label">Display name</span>
                  <input
                    type="text"
                    aria-label="Display name"
                    maxLength={INPUT_LIMITS.displayName}
                    autoComplete="name"
                    value={displayName}
                    onChange={(event) => {
                      setDisplayName(event.target.value);
                      setProfileStatus(null);
                    }}
                    placeholder="Optional name shown with your activity"
                    className="field mt-1.5"
                  />
                </label>
                <label className="block">
                  <span className="field-label">Email</span>
                  <input
                    type="email"
                    aria-label="Email address"
                    value={user.email ?? ""}
                    readOnly
                    disabled
                    className="field mt-1.5 opacity-70"
                  />
                  <span className="mt-1 block text-[10px] leading-4 text-slate-400">
                    Email is tied to your sign-in account and cannot be changed here.
                  </span>
                </label>
                {user.isTestUser && (
                  <p className="rounded-xl border border-indigo-200 bg-indigo-50/60 px-3 py-2 text-[11px] leading-5 text-slate-500">
                    Demo account: profile changes are saved locally on this device.
                  </p>
                )}
                {profileStatus && (
                  <InlineAlert tone={profileStatus.tone}>
                    {profileStatus.message}
                  </InlineAlert>
                )}
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="btn-primary w-full disabled:cursor-wait disabled:opacity-70"
                >
                  {savingProfile ? "Saving…" : "Save profile"}
                </button>
              </form>
            </section>

            <section
              aria-labelledby="settings-password-title"
              className={`rounded-2xl border border-slate-200 bg-white p-4 ${sectionHighlight("password")}`}
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">
                Security
              </p>
              <h3
                id="settings-password-title"
                className="mt-0.5 text-sm font-bold text-slate-900"
              >
                Change password
              </h3>
              <form onSubmit={savePassword} className="mt-3 space-y-3">
                <div className="block">
                  <label htmlFor="settings-new-password" className="field-label">
                    New password
                  </label>
                  <PasswordInput
                    id="settings-new-password"
                    ariaLabel="New password"
                    inputRef={newPasswordRef}
                    required
                    minLength={6}
                    maxLength={INPUT_LIMITS.passwordMax}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(event) => {
                      setNewPassword(event.target.value);
                      setPasswordStatus(null);
                    }}
                    placeholder="At least 6 characters"
                    className="mt-1.5"
                  />
                </div>
                <div className="block">
                  <label htmlFor="settings-confirm-password" className="field-label">
                    Confirm new password
                  </label>
                  <PasswordInput
                    id="settings-confirm-password"
                    ariaLabel="Confirm new password"
                    required
                    minLength={6}
                    maxLength={INPUT_LIMITS.passwordMax}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => {
                      setConfirmPassword(event.target.value);
                      setPasswordStatus(null);
                    }}
                    placeholder="Re-enter your new password"
                    className="mt-1.5"
                  />
                </div>
                {passwordStatus && (
                  <InlineAlert tone={passwordStatus.tone}>
                    {passwordStatus.message}
                  </InlineAlert>
                )}
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="btn-secondary w-full disabled:cursor-wait disabled:opacity-70"
                >
                  {savingPassword ? "Updating…" : "Update password"}
                </button>
              </form>
            </section>
          </div>

          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
