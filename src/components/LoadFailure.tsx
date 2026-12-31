"use client";

import Link from "next/link";
import { ArrowLeftIcon, RefreshIcon } from "@/components/icons";

type LoadFailureProps = {
  variant?: "error" | "loading";
  onRetry?: (() => void) | null;
  standalone?: boolean;
};

function ConnectionMysteryScene() {
  return (
    <svg
      viewBox="0 0 340 150"
      className="load-scene"
      role="presentation"
      aria-hidden="true"
    >
      <circle cx="56" cy="82" r="48" className="load-scene__glow load-scene__glow--wifi" />
      <circle cx="284" cy="82" r="48" className="load-scene__glow load-scene__glow--server" />

      <path d="M100 82 H240" className="load-scene__cable" />

      <g>
        <circle cx="56" cy="82" r="35" className="load-scene__node" />
        <path
          d="M34 76c12-12 32-12 44 0"
          className="load-scene__wave load-scene__wave--outer"
        />
        <path
          d="M41 84c8-8 22-8 30 0"
          className="load-scene__wave load-scene__wave--mid"
        />
        <path
          d="M48 92c5-4.5 11-4.5 16 0"
          className="load-scene__wave load-scene__wave--inner"
        />
        <circle cx="56" cy="100" r="3.2" className="load-scene__wifi-dot" />
      </g>

      <g>
        <rect
          x="249"
          y="48"
          width="70"
          height="68"
          rx="16"
          className="load-scene__node"
        />
        <rect x="260" y="60" width="48" height="10" rx="5" className="load-scene__slot" />
        <circle cx="299" cy="65" r="2.6" className="load-scene__led load-scene__led--1" />
        <rect x="260" y="77" width="48" height="10" rx="5" className="load-scene__slot" />
        <circle cx="299" cy="82" r="2.6" className="load-scene__led load-scene__led--2" />
        <rect x="260" y="94" width="48" height="10" rx="5" className="load-scene__slot" />
        <circle cx="299" cy="99" r="2.6" className="load-scene__led load-scene__led--3" />
        <path
          d="M322 54c0 4-2.6 6.4-2.6 9a2.6 2.6 0 0 0 5.2 0c0-2.6-2.6-5-2.6-9Z"
          className="load-scene__sweat"
        />
      </g>

      <g transform="translate(118 82)">
        <g className="load-scene__packet">
          <g className="load-scene__packet-bob">
            <circle cx="0" cy="0" r="14" className="load-scene__packet-bubble" />
            <text
              x="0"
              y="5"
              textAnchor="middle"
              className="load-scene__packet-mark"
            >
              ?
            </text>
          </g>
        </g>
      </g>

      <g className="load-scene__spark load-scene__spark--one">
        <path
          d="M152 34l4 7 8 1-6 5 2 8-8-4-7 5 1-8-6-5 8-2Z"
          className="load-scene__star"
        />
      </g>
      <g className="load-scene__spark load-scene__spark--two">
        <circle cx="204" cy="120" r="3" className="load-scene__star" />
      </g>
    </svg>
  );
}

export default function LoadFailure({
  variant = "error",
  onRetry = null,
  standalone = false,
}: LoadFailureProps) {
  const isLoading = variant === "loading";
  const Heading = isLoading ? "p" : "h1";

  return (
    <main
      className={`flex ${
        standalone ? "min-h-[100dvh]" : "min-h-[calc(100dvh-4rem)]"
      } items-center justify-center px-4 py-10 sm:px-6 sm:py-14`}
    >
      <section
        role={isLoading ? "status" : "alert"}
        aria-live={isLoading ? "polite" : "assertive"}
        aria-labelledby="load-state-title"
        className="surface-card w-full max-w-2xl rounded-[28px] border border-slate-200/80 bg-white px-5 py-8 text-center sm:px-10 sm:py-10"
      >
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-600">
          {isLoading ? "Still loading" : "Connection mystery"}
        </p>

        <div className="mx-auto mt-4 max-w-md">
          <ConnectionMysteryScene />
        </div>

        <Heading
          id="load-state-title"
          className="mt-4 text-2xl font-black leading-tight tracking-[-0.035em] text-slate-950 sm:text-3xl"
        >
          Is your network down, or is my server just busy?
        </Heading>
        <p className="mt-2 text-base font-bold text-[color:var(--accent-warm)]">
          I guess we&apos;ll never know :p
        </p>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600">
          {isLoading
            ? "Hang tight while this page loads. If it takes longer than a chai break, give it another try."
            : "One of them is definitely having a moment. Take a sip of chai, then give it another shot, or head back home while the internet sorts itself out."}
        </p>

        {isLoading ? (
          <div
            className="mt-6 flex items-center justify-center gap-1.5"
            aria-hidden="true"
          >
            <span className="load-dot" />
            <span className="load-dot" />
            <span className="load-dot" />
          </div>
        ) : (
          <>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => onRetry?.()}
                className="btn-primary"
              >
                <RefreshIcon className="h-4 w-4" />
                Try again
              </button>
              <Link href="/" className="btn-secondary">
                <ArrowLeftIcon className="h-4 w-4" />
                Back to home
              </Link>
            </div>
            <p className="mt-4 text-[11px] leading-5 text-slate-400">
              Still stuck? It&apos;s probably the server. Definitely the server.
              (Please don&apos;t tell the server.)
            </p>
          </>
        )}
      </section>
    </main>
  );
}
