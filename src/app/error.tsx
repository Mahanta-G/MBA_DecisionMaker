"use client";

import { useEffect } from "react";
import LoadFailure from "@/components/LoadFailure";

export default function Error({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Page failed to load:", error);
  }, [error]);

  return <LoadFailure variant="error" onRetry={() => retry()} />;
}
