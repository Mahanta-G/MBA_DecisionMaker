"use client";

import { useState } from "react";
import { formatNumber, toFiniteNumber } from "@/utils/format";

const SERIES_COLORS = ["#4f46e5", "#059669", "#d97706", "#e11d48", "#0284c7"];

export default function SingleValueChart({
  items = [],
  metricLabel,
  formatValue = formatNumber,
  unit = "",
  className = "",
}) {
  const [hover, setHover] = useState(null);
  const rows = items.map((item, index) => ({
    ...item,
    value: toFiniteNumber(item.value),
    color: SERIES_COLORS[index % SERIES_COLORS.length],
  }));
  const finiteValues = rows
    .map((item) => item.value)
    .filter((value) => value !== null);

  if (!rows.length) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-slate-500">
        Select at least one institute to render this chart.
      </div>
    );
  }

  if (!finiteValues.length) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-slate-500">
        No {metricLabel ?? "metric"} data is available for these institutes.
      </div>
    );
  }

  const maxValue = Math.max(...finiteValues);
  const yMax = maxValue > 0 ? maxValue * 1.08 : 1;
  const width = 760;
  const rowHeight = 44;
  const margin = { top: 24, right: 92, bottom: 16, left: 190 };
  const height = margin.top + margin.bottom + rows.length * rowHeight;
  const plotWidth = width - margin.left - margin.right;
  const barHeight = 22;

  return (
    <div className={className}>
      <div className="mb-2 flex min-h-7 flex-wrap items-center gap-2 text-xs">
        {hover ? (
          <>
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: hover.color }}
            />
            <span className="font-bold text-slate-700">{hover.name}</span>
            <span className="font-black text-slate-900">{formatValue(hover.value)}</span>
          </>
        ) : (
          <span className="text-slate-400">
            Hover or focus a bar for a tooltip.
          </span>
        )}
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={`${metricLabel ?? "Metric"} comparison for ${rows
          .map((item) => item.name)
          .join(", ")}`}
      >
        <desc>
          {metricLabel} comparison for {rows.map((item) => item.name).join(", ")}.
        </desc>
        {rows.map((item, index) => {
          const centerY = margin.top + index * rowHeight + rowHeight / 2;
          const barY = centerY - barHeight / 2;
          const value = item.value;
          const barWidth = value === null ? 0 : (value / yMax) * plotWidth;
          return (
            <g key={item.id ?? item.name}>
              <text
                x={margin.left - 12}
                y={centerY + 4}
                textAnchor="end"
                fontSize="11"
                fontWeight="600"
                fill="var(--chart-row-label)"
              >
                {item.name}
              </text>
              <rect
                x={margin.left}
                y={barY}
                width={Math.max(0, barWidth)}
                height={barHeight}
                rx={5}
                fill={value === null ? "var(--chart-bar-empty)" : item.color}
                tabIndex={0}
                role="img"
                aria-label={`${item.name}: ${
                  value === null ? "N/A" : formatValue(value)
                }`}
                onMouseEnter={() =>
                  setHover({
                    name: item.name,
                    color: item.color,
                    value,
                  })
                }
                onMouseLeave={() => setHover(null)}
                onFocus={() =>
                  setHover({
                    name: item.name,
                    color: item.color,
                    value,
                  })
                }
                onBlur={() => setHover(null)}
              >
                <title>
                  {item.name}: {value === null ? "N/A" : formatValue(value)}
                </title>
              </rect>
              <text
                x={
                  value === null
                    ? margin.left + 8
                    : Math.min(width - margin.right + 8, margin.left + barWidth + 8)
                }
                y={centerY + 4}
                fontSize="11"
                fontWeight="700"
                fill={value === null ? "var(--chart-muted)" : "var(--chart-value)"}
              >
                {value === null ? "N/A" : formatValue(value)}
              </text>
            </g>
          );
        })}
        <line
          x1={margin.left}
          x2={width - margin.right}
          y1={height - margin.bottom}
          y2={height - margin.bottom}
          stroke="var(--chart-grid)"
        />
      </svg>
      <p className="mt-2 text-[10px] text-slate-400">
        Single-value metric · scale {unit ? `in ${unit}` : "relative to the highest selected institute"}.
      </p>
    </div>
  );
}
