"use client";

import { useState } from "react";
import { formatInteger, formatPercent } from "@/utils/format";

function polarToCartesian(cx, cy, radius, angleDegrees) {
  const angle = ((angleDegrees - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(angle),
    y: cy + radius * Math.sin(angle),
  };
}

function donutArc(cx, cy, outerRadius, innerRadius, startAngle, endAngle) {
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  const outerStart = polarToCartesian(cx, cy, outerRadius, startAngle);
  const outerEnd = polarToCartesian(cx, cy, outerRadius, endAngle);
  const innerEnd = polarToCartesian(cx, cy, innerRadius, endAngle);
  const innerStart = polarToCartesian(cx, cy, innerRadius, startAngle);

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y}`,
    "Z",
  ].join(" ");
}

export default function PieChart({
  slices = [],
  centerValue,
  centerLabel = "seats",
  className = "",
}) {
  const [hover, setHover] = useState(null);
  const total = slices.reduce(
    (sum, slice) => sum + Math.max(0, Number(slice.value) || 0),
    0,
  );

  if (!slices.length || total <= 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-slate-500">
        No intake composition data is available for this institute.
      </div>
    );
  }

  const cx = 180;
  const cy = 130;
  const outerRadius = 100;
  const innerRadius = 58;

  return (
    <div className={className}>
      <div className="mb-2 flex min-h-7 flex-wrap items-center gap-2 text-xs">
        {hover ? (
          <>
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: hover.color }}
            />
            <span className="font-bold text-slate-700">{hover.label}</span>
            <span className="font-black text-slate-900">
              {formatInteger(hover.count)} · {formatPercent(hover.percent, 1)}
            </span>
          </>
        ) : (
          <span className="text-slate-400">Hover or focus a slice for details.</span>
        )}
      </div>
      <svg
        viewBox="0 0 360 260"
        className="mx-auto h-auto w-full max-w-md"
        role="img"
        aria-label={`Intake gender diversity pie chart: ${slices
          .map(
            (slice) =>
              `${slice.label} ${formatInteger(slice.count)} seats (${formatPercent(
                slice.percent,
                1,
              )})`,
          )
          .join(", ")}`}
      >
        <desc>
          Intake composition split between diverse/non-male and remaining seats.
        </desc>
        {slices.map((slice, sliceIndex) => {
          const value = Math.max(0, Number(slice.value) || 0);
          const before = slices
            .slice(0, sliceIndex)
            .reduce(
              (sum, previous) => sum + Math.max(0, Number(previous.value) || 0),
              0,
            );
          const startAngle = (before / total) * 360;
          const endAngle = ((before + value) / total) * 360;
          const percent = total > 0 ? (value / total) * 100 : 0;
          if (value <= 0) return null;
          const isFullCircle = value === total;

          return (
            <g key={slice.label}>
              {isFullCircle ? (
                <circle
                  cx={cx}
                  cy={cy}
                  r={(outerRadius + innerRadius) / 2}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth={outerRadius - innerRadius}
                  tabIndex={0}
                  role="img"
                  aria-label={`${slice.label}: ${formatInteger(slice.count)} seats`}
                  onMouseEnter={() => setHover({ ...slice, percent })}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover({ ...slice, percent })}
                  onBlur={() => setHover(null)}
                >
                  <title>
                    {slice.label}: {formatInteger(slice.count)} seats ·{" "}
                    {formatPercent(percent, 1)}
                  </title>
                </circle>
              ) : (
                <path
                  d={donutArc(
                    cx,
                    cy,
                    outerRadius,
                    innerRadius,
                    startAngle,
                    endAngle,
                  )}
                  fill={slice.color}
                  stroke="var(--chart-point)"
                  strokeWidth={2}
                  tabIndex={0}
                  role="img"
                  aria-label={`${slice.label}: ${formatInteger(slice.count)} seats`}
                  onMouseEnter={() => setHover({ ...slice, percent })}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover({ ...slice, percent })}
                  onBlur={() => setHover(null)}
                >
                  <title>
                    {slice.label}: {formatInteger(slice.count)} seats ·{" "}
                    {formatPercent(percent, 1)}
                  </title>
                </path>
              )}
            </g>
          );
        })}
        <text
          x={cx}
          y={cy - 4}
          textAnchor="middle"
          fontSize="24"
          fontWeight="800"
          fill="var(--chart-center)"
        >
          {centerValue === null || centerValue === undefined
            ? formatInteger(total)
            : formatInteger(centerValue)}
        </text>
        <text
          x={cx}
          y={cy + 16}
          textAnchor="middle"
          fontSize="10"
          fontWeight="600"
          fill="var(--chart-label)"
        >
          {centerLabel}
        </text>
      </svg>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {slices.map((slice) => {
          const percent = total > 0 ? (slice.value / total) * 100 : 0;
          return (
            <div
              key={slice.label}
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2"
            >
              <span className="flex min-w-0 items-center gap-2 text-[11px] font-semibold text-slate-600">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: slice.color }}
                />
                <span className="truncate">{slice.label}</span>
              </span>
              <span className="shrink-0 text-right text-[10px] font-bold text-slate-700">
                {formatInteger(slice.count)}
                <span className="ml-1 font-semibold text-slate-400">
                  {formatPercent(percent, 1)}
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
