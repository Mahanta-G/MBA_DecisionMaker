"use client";

import { useEffect } from "react";
import "./globals.css";
import LoadFailure from "@/components/LoadFailure";

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Application failed to load:", error);
    try {
      const dark = window.localStorage.getItem("cat_helper_theme") === "dark";
      document.documentElement.classList.toggle("dark", dark);
      document.documentElement.style.colorScheme = dark ? "dark" : "light";
    } catch {
      // Ignore storage failures in restricted browsing modes.
    }
  }, [error]);

  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        <title>Connection mystery · CAT Helper</title>
        <div className="flex-1">
          <LoadFailure variant="error" onRetry={() => retry()} standalone />
        </div>
      </body>
    </html>
  );
}
