"use client";

import { useCallback, useEffect, useState } from "react";
import { SwipeHorizontalIcon } from "@/components/icons";

/**
 * Tracks whether a horizontally scrollable element actually overflows its
 * container, so table hints only appear when there are hidden columns.
 */
export function useHorizontalOverflow() {
  const [node, setNode] = useState(null);
  const [overflowing, setOverflowing] = useState(false);
  const scrollRef = useCallback((next) => setNode(next), []);

  useEffect(() => {
    if (!node) return;

    const update = () => {
      setOverflowing(node.scrollWidth - node.clientWidth > 4);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    if (node.firstElementChild) observer.observe(node.firstElementChild);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [node]);

  return { scrollRef, overflowing };
}

export default function TableScrollHint({
  show = true,
  className = "",
  children = "Swipe or scroll left or right to see all columns",
}) {
  if (!show) return null;
  return (
    <p
      className={`flex items-center gap-2 border-b border-indigo-100 bg-indigo-50/70 px-4 py-2 text-[11px] font-semibold leading-4 text-indigo-800 ${className}`}
    >
      <SwipeHorizontalIcon className="h-3.5 w-3.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}
