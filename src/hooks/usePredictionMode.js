"use client";

import { useCallback, useSyncExternalStore } from "react";

export const PREDICTION_MODE_STORAGE_KEY = "cat_helper_prediction_mode";

export const PREDICTION_MODES = [
  {
    value: "actual",
    label: "Have Given CAT (Know Score / Percentile)",
  },
  {
    value: "target",
    label: "Planning to Take CAT (Target Score Needed for Calls)",
  },
];

const normalizeMode = (value) => (value === "target" ? "target" : "actual");
const listeners = new Set();

const subscribe = (callback) => {
  listeners.add(callback);
  const onStorage = (event) => {
    if (event.key === PREDICTION_MODE_STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
};

const getSnapshot = () => {
  try {
    return normalizeMode(
      window.localStorage.getItem(PREDICTION_MODE_STORAGE_KEY),
    );
  } catch {
    return "actual";
  }
};

const getServerSnapshot = () => "actual";

export function usePredictionMode() {
  const mode = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setMode = useCallback((nextMode) => {
    const next = normalizeMode(nextMode);
    try {
      window.localStorage.setItem(PREDICTION_MODE_STORAGE_KEY, next);
    } catch {
      // Ignore storage failures in restricted browsing modes.
    }
    listeners.forEach((listener) => listener());
  }, []);

  return { mode, setMode };
}
