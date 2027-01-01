"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/utils/supabaseClient";
import { resolveAuthUser } from "@/utils/auth";
import { clearGuestProfile } from "@/hooks/useStudentProfile";
import { useTheme } from "@/components/ThemeProvider";
import ProfileSettingsDialog from "@/components/ProfileSettingsDialog";
import {
  ArrowUpRightIcon,
  ChaiCupIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  MoonIcon,
  SunIcon,
} from "@/components/icons";
import {
  TEST_ACCOUNT,
  TEST_AUTH_EVENT,
  clearTestUser,
  readTestUser,
} from "@/utils/testAuth";

const links = [
  ["/home", "Home"],
  ["/college-prediction", "College Predictor"],
  ["/college-comparison", "Compare Colleges"],
  ["/prep-helper", "Prep Guide"],
  ["/info-board", "Community"],
  ["/ranking-board", "Supporters"],
  ["/about", "About"],
];

function isActive(pathname, href) {
  if (href === "/home") return pathname === "/home";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { isDark, toggleTheme } = useTheme();
  const [menuPathname, setMenuPathname] = useState(pathname);
  const [open, setOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [profileSettings, setProfileSettings] = useState(null);
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const profileMenuRef = useRef(null);
  const menuToggleRef = useRef(null);

  if (pathname !== menuPathname) {
    setMenuPathname(pathname);
    setOpen(false);
    setProfileMenuOpen(false);
  }

  useEffect(() => {
    let active = true;

    const applyUser = (sessionUser) => {
      if (!active) return;
      const testUser = readTestUser();
      setUser(testUser ?? sessionUser ?? null);
      setAuthReady(true);
    };

    const initialTestUser = readTestUser();
    if (initialTestUser) applyUser(null);

    const onTestAuth = () => applyUser(null);
    window.addEventListener(TEST_AUTH_EVENT, onTestAuth);

    if (!supabase) {
      if (!initialTestUser) applyUser(null);
      return () => {
        active = false;
        window.removeEventListener(TEST_AUTH_EVENT, onTestAuth);
      };
    }

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === "INITIAL_SESSION" && !session?.user) return;
        applyUser(session?.user ?? null);
      },
    );
    resolveAuthUser(supabase).then((authUser) => applyUser(authUser));
    return () => {
      active = false;
      subscription.subscription.unsubscribe();
      window.removeEventListener(TEST_AUTH_EVENT, onTestAuth);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    const closeOnOutsidePress = (event) => {
      const menu = document.getElementById("mobile-navigation");
      if (
        menu?.contains(event.target) ||
        menuToggleRef.current?.contains(event.target)
      ) {
        return;
      }
      setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    document.addEventListener("pointerdown", closeOnOutsidePress, true);
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("pointerdown", closeOnOutsidePress, true);
    };
  }, [open]);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const closeOnOutsidePress = (event) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target)
      ) {
        setProfileMenuOpen(false);
      }
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setProfileMenuOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsidePress);
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsidePress);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [profileMenuOpen]);

  const closeSettings = useCallback(() => setProfileSettings(null), []);
  const openSettings = (section = "profile") => {
    setProfileMenuOpen(false);
    setOpen(false);
    setProfileSettings({ section });
  };

  const scrollToDonate = (event) => {
    if (pathname !== "/about") return;
    const target = document.getElementById("donate");
    if (!target) return;
    event.preventDefault();
    const menuWasOpen = open;
    setOpen(false);

    const runScroll = () => {
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      target.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      });
      if (window.location.hash !== "#donate") {
        window.history.replaceState(
          null,
          "",
          `${window.location.pathname}${window.location.search}#donate`,
        );
      }
    };

    // Wait for the mobile menu to close and the layout to settle before
    // measuring the donation section position.
    if (menuWasOpen) {
      window.requestAnimationFrame(() =>
        window.requestAnimationFrame(runScroll),
      );
    } else {
      runScroll();
    }
  };

  const signOut = async () => {
    const hadTestUser = Boolean(readTestUser());
    clearTestUser();
    clearGuestProfile();
    if (hadTestUser) window.dispatchEvent(new Event(TEST_AUTH_EVENT));
    try {
      await supabase?.auth.signOut();
    } catch (error) {
      console.error("Sign out request failed:", error?.message);
    } finally {
      window.dispatchEvent(new Event(TEST_AUTH_EVENT));
      setUser(null);
      setOpen(false);
      setProfileMenuOpen(false);
      setProfileSettings(null);
      router.push("/");
    }
  };

  const displayIdentity = user?.isTestUser
    ? user.user_metadata?.username || TEST_ACCOUNT.username
    : user?.user_metadata?.username || user?.email;

  const displayInitial =
    String(displayIdentity || user?.email || "?")
      .trim()
      .charAt(0)
      .toUpperCase() || "?";

  const themeSwitch = (
    <span
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition ${
        isDark
          ? "border-indigo-600 bg-indigo-600"
          : "border-slate-300 bg-slate-200"
      }`}
      aria-hidden="true"
    >
      <span
        className={`toggle-knob absolute left-0.5 top-0.5 h-3.5 w-3.5 rounded-full shadow-sm transition-transform ${
          isDark ? "translate-x-4" : ""
        }`}
      />
    </span>
  );

  return (
    <>
      {open && (
        <div
          aria-hidden="true"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/35 xl:hidden"
        />
      )}

      <header className="app-navbar sticky top-0 z-50 border-b border-slate-200/80 bg-white/90">
        <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <Link href="/home" className="flex min-h-11 shrink-0 items-center gap-2.5">
            <span className="brand-logo" aria-hidden="true">
              <Image
                src="/Logo.png"
                alt="CAT Helper logo"
                width={512}
                height={512}
                priority
                sizes="128px"
              />
            </span>
            <span className="leading-tight">
              <span className="block text-[15px] font-black tracking-[-0.03em] text-slate-950">
                CAT <span className="text-indigo-600">Helper</span>
              </span>
              <span className="hidden text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400 sm:block">
                CAT &amp; B-school planning
              </span>
            </span>
          </Link>

          <div className="hidden items-center gap-0.5 xl:flex">
            {links.map(([href, label]) => (
              <Link
                key={href}
                href={href}
                aria-current={isActive(pathname, href) ? "page" : undefined}
                className={`whitespace-nowrap rounded-lg px-2 py-2 text-[13px] font-semibold transition ${
                  isActive(pathname, href)
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {label}
              </Link>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <Link
              href="/about#donate"
              onClick={scrollToDonate}
              title="Any chai or coffee treat is appreciated! Support CAT Helper's hosting & upkeep."
              className="chai-fund group max-[359px]:pr-[5px]"
            >
              <span className="chai-cup" aria-hidden="true">
                <ChaiCupIcon className="h-[18px] w-[18px]" />
              </span>
              <span className="hidden flex-col items-start leading-none min-[360px]:flex">
                <span className="text-[11px] font-black tracking-[-0.01em] text-amber-900">
                  Chai fund
                </span>
                <span className="mt-1 hidden whitespace-nowrap text-[9px] font-bold tracking-[0.01em] text-amber-700 min-[500px]:block xl:hidden">
                  Any treat is appreciated!
                </span>
              </span>
              <span className="sr-only min-[360px]:hidden">
                Chai fund: any treat is appreciated!
              </span>
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="theme-toggle hidden h-11 w-11 shrink-0 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 sm:grid"
            >
              {isDark ? (
                <SunIcon className="h-[18px] w-[18px]" />
              ) : (
                <MoonIcon className="h-[18px] w-[18px]" />
              )}
            </button>

            <div className="hidden items-center xl:flex">
              {!authReady ? (
                <span
                  className="h-10 w-28 rounded-xl bg-slate-100"
                  aria-hidden="true"
                />
              ) : user ? (
                <div className="relative" ref={profileMenuRef}>
                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen((value) => !value)}
                    aria-expanded={profileMenuOpen}
                    aria-haspopup="menu"
                    className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-left transition hover:border-slate-300 hover:bg-slate-50"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-indigo-600 text-xs font-black text-white">
                      {displayInitial}
                    </span>
                    <span className="max-w-28" title={displayIdentity}>
                      <span className="block text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
                        Signed in
                      </span>
                      <span className="block truncate text-xs font-semibold text-slate-700">
                        {displayIdentity}
                      </span>
                    </span>
                    <span className="sr-only">Open profile settings menu</span>
                    <ChevronDownIcon
                      className={`h-3.5 w-3.5 text-slate-400 transition-transform ${profileMenuOpen ? "rotate-180" : ""}`}
                    />
                  </button>

                  {profileMenuOpen && (
                    <div
                      role="menu"
                      aria-label="Account menu"
                      className="profile-menu pop-in absolute right-0 z-50 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_24px_60px_-30px_rgba(36, 31, 24,0.55)]"
                    >
                      <div className="px-2 pb-2 pt-1">
                        <p className="truncate text-xs font-bold text-slate-800">
                          {displayIdentity}
                        </p>
                        {user.email && (
                          <p className="truncate text-[10px] text-slate-500">
                            {user.email}
                          </p>
                        )}
                      </div>
                      <div className="border-t border-slate-100 pt-1">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => openSettings("profile")}
                          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        >
                          Profile settings
                          <ChevronRightIcon className="h-3.5 w-3.5 text-slate-400" />
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => openSettings("password")}
                          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        >
                          Change password
                          <ChevronRightIcon className="h-3.5 w-3.5 text-slate-400" />
                        </button>
                      </div>
                      <div className="mt-1 border-t border-slate-100 pt-1">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={signOut}
                          className="w-full rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        >
                          Sign out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  href="/login"
                  className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700"
                >
                  Login / Sign up
                </Link>
              )}
            </div>

            <button
              ref={menuToggleRef}
              type="button"
              className="grid h-11 w-11 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 xl:hidden"
              onClick={() => setOpen((value) => !value)}
              aria-label={open ? "Close navigation" : "Open navigation"}
              aria-expanded={open}
              aria-controls="mobile-navigation"
            >
              <span className="sr-only">Menu</span>
              <span className="flex w-5 flex-col gap-1">
                <span
                  className={`h-0.5 w-5 rounded-full bg-current transition ${
                    open ? "translate-y-1.5 rotate-45" : ""
                  }`}
                />
                <span
                  className={`h-0.5 w-5 rounded-full bg-current transition ${open ? "opacity-0" : ""}`}
                />
                <span
                  className={`h-0.5 w-5 rounded-full bg-current transition ${
                    open ? "-translate-y-1.5 -rotate-45" : ""
                  }`}
                />
              </span>
            </button>
          </div>
        </nav>

        {open && (
          <div
            id="mobile-navigation"
            role="navigation"
            aria-label="Mobile navigation"
            className="mobile-menu pop-in max-h-[calc(100dvh-4rem-env(safe-area-inset-top,0px))] overflow-y-auto border-t border-slate-200 bg-white px-4 py-4 shadow-lg shadow-slate-900/5 thin-scrollbar xl:hidden"
          >
            <div className="mx-auto grid max-w-7xl gap-1">
              <Link
                href="/about#donate"
                onClick={(event) => {
                  setOpen(false);
                  scrollToDonate(event);
                }}
                className="chai-menu-card mb-2 flex items-center gap-3 rounded-2xl border border-amber-200 p-3"
              >
                <span className="chai-cup" aria-hidden="true">
                  <ChaiCupIcon className="h-[18px] w-[18px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-black tracking-[-0.01em] text-amber-950">
                    Chai &amp; coffee fund
                  </span>
                  <span className="mt-0.5 block text-[11px] font-semibold leading-4 text-amber-800">
                    Any little treat for the builder is appreciated!
                  </span>
                </span>
                <ArrowUpRightIcon className="h-4 w-4 shrink-0 text-amber-700" />
              </Link>
              <button
                type="button"
                role="switch"
                aria-checked={isDark}
                onClick={toggleTheme}
                className="mb-1 flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-xs font-bold text-slate-700 transition hover:bg-slate-50"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600">
                    {isDark ? (
                      <SunIcon className="h-4 w-4" />
                    ) : (
                      <MoonIcon className="h-4 w-4" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block">Dark mode</span>
                    <span className="mt-0.5 block text-[10px] font-semibold text-slate-400">
                      {isDark
                        ? "On. Tap to switch to light"
                        : "Off. Tap to switch to dark"}
                    </span>
                  </span>
                </span>
                {themeSwitch}
              </button>
              {links.map(([href, label]) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  aria-current={isActive(pathname, href) ? "page" : undefined}
                  className={`flex min-h-11 items-center rounded-xl px-3 py-2.5 text-sm font-semibold ${
                    isActive(pathname, href)
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {label}
                </Link>
              ))}
              <Link
                href="/"
                onClick={() => setOpen(false)}
                className="mt-2 flex min-h-11 items-center justify-center rounded-xl bg-slate-900 px-3 py-2.5 text-center text-sm font-bold text-white"
              >
                Open calculator
              </Link>
              <div className="mt-3 border-t border-slate-100 pt-3">
                {!authReady ? (
                  <span
                    className="block h-10 w-full rounded-xl bg-slate-100"
                    aria-hidden="true"
                  />
                ) : user ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                          Signed in
                        </p>
                        <p className="truncate text-xs font-semibold text-slate-700">
                          {displayIdentity}
                        </p>
                        {user.email && (
                          <p className="truncate text-[10px] text-slate-400">
                            {user.email}
                          </p>
                        )}
                      </div>
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-indigo-600 text-xs font-black text-white">
                        {displayInitial}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => openSettings("profile")}
                        className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                      >
                        Profile settings
                      </button>
                      <button
                        type="button"
                        onClick={() => openSettings("password")}
                        className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                      >
                        Change password
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={signOut}
                      className="min-h-11 w-full rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-bold text-rose-700 transition hover:border-rose-300"
                    >
                      Sign out
                    </button>
                  </div>
                ) : (
                  <Link
                    href="/login"
                    onClick={() => setOpen(false)}
                    className="flex min-h-11 items-center justify-center rounded-xl bg-indigo-600 px-3 py-2.5 text-center text-sm font-bold text-white"
                  >
                    Login / Sign up
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {profileSettings && user && (
        <ProfileSettingsDialog
          user={user}
          initialSection={profileSettings.section}
          onClose={closeSettings}
        />
      )}
    </>
  );
}
