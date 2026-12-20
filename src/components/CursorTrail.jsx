"use client";

import { useEffect, useRef } from "react";

const INTERACTIVE_SELECTOR =
  "a, button, input, select, textarea, summary, [role='button'], [data-cursor='interactive']";
const BUTTON_SELECTOR =
  "button:not(:disabled), .btn-primary, .btn-secondary, .btn-ghost, a[class~='bg-indigo-600'], [role='button'], [data-cursor-button]";
const DOT_COUNT = 9;
const DOT_OPACITIES = [0.72, 0.6, 0.5, 0.4, 0.32, 0.25, 0.19, 0.14, 0.1];

export default function CursorTrail() {
  const layerRef = useRef(null);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;

    const dots = Array.from(layer.querySelectorAll(".cursor-trail-dot"));
    if (!dots.length) return;

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reducedMotion.matches) return;

    dots.forEach((dot, index) => {
      dot.style.opacity = String(DOT_OPACITIES[index] ?? 0.1);
    });

    const points = dots.map(() => ({ x: -120, y: -120 }));
    let targetX = -120;
    let targetY = -120;
    let active = false;
    let visible = false;
    let frame = null;
    let idleTimer = null;
    let activeButton = null;

    const setVisible = (next) => {
      if (visible === next) return;
      visible = next;
      layer.classList.toggle("is-visible", visible);
    };

    const clearIdleTimer = () => {
      if (idleTimer !== null) {
        window.clearTimeout(idleTimer);
        idleTimer = null;
      }
    };

    const clearButtonSpotlight = () => {
      if (!activeButton) return;
      activeButton.removeAttribute("data-cursor-spotlight");
      activeButton.style.removeProperty("--cursor-x");
      activeButton.style.removeProperty("--cursor-y");
      activeButton = null;
    };

    const hide = () => {
      clearIdleTimer();
      if (frame !== null) {
        window.cancelAnimationFrame(frame);
        frame = null;
      }
      active = false;
      layer.classList.remove("is-active");
      setVisible(false);
      clearButtonSpotlight();
    };

    const render = () => {
      frame = null;
      let leadX = targetX;
      let leadY = targetY;
      let settled = true;

      for (let index = 0; index < points.length; index += 1) {
        const point = points[index];
        const follow = index === 0 ? 0.5 : 0.36;
        point.x += (leadX - point.x) * follow;
        point.y += (leadY - point.y) * follow;
        dots[index].style.transform = `translate3d(${point.x.toFixed(2)}px, ${point.y.toFixed(2)}px, 0)`;
        if (
          Math.abs(leadX - point.x) > 0.2 ||
          Math.abs(leadY - point.y) > 0.2
        ) {
          settled = false;
        }
        leadX = point.x;
        leadY = point.y;
      }

      if (!settled) {
        frame = window.requestAnimationFrame(render);
      } else if (visible) {
        clearIdleTimer();
        idleTimer = window.setTimeout(() => {
          idleTimer = null;
          if (visible) setVisible(false);
        }, 140);
      }
    };

    const schedule = () => {
      if (frame === null) frame = window.requestAnimationFrame(render);
    };

    const updateSpotlight = (target, x, y) => {
      const button =
        target instanceof Element ? target.closest(BUTTON_SELECTOR) : null;

      if (button !== activeButton) {
        clearButtonSpotlight();
        activeButton = button;
        if (activeButton) {
          activeButton.setAttribute("data-cursor-spotlight", "true");
        }
      }

      if (activeButton) {
        const rect = activeButton.getBoundingClientRect();
        activeButton.style.setProperty(
          "--cursor-x",
          `${Math.round(x - rect.left)}px`,
        );
        activeButton.style.setProperty(
          "--cursor-y",
          `${Math.round(y - rect.top)}px`,
        );
      }
    };

    const onPointerMove = (event) => {
      if (event.pointerType === "touch") return;

      clearIdleTimer();
      const x = event.clientX;
      const y = event.clientY;
      targetX = x;
      targetY = y;

      const nextActive = Boolean(
        event.target instanceof Element &&
          event.target.closest(INTERACTIVE_SELECTOR),
      );
      if (nextActive !== active) {
        active = nextActive;
        layer.classList.toggle("is-active", active);
      }

      updateSpotlight(event.target, x, y);

      if (!visible) {
        for (const point of points) {
          point.x = x;
          point.y = y;
        }
        const transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
        for (const dot of dots) dot.style.transform = transform;
        setVisible(true);
      }

      schedule();
    };

    const handleLeave = () => hide();
    const handleVisibilityChange = () => {
      if (document.hidden) hide();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", handleLeave);
    window.addEventListener("blur", handleLeave);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearIdleTimer();
      if (frame !== null) window.cancelAnimationFrame(frame);
      clearButtonSpotlight();
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", handleLeave);
      window.removeEventListener("blur", handleLeave);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return (
    <div ref={layerRef} className="cursor-trail-layer" aria-hidden="true">
      {Array.from({ length: DOT_COUNT }, (_, index) => (
        <span key={index} className="cursor-trail-dot" />
      ))}
    </div>
  );
}
