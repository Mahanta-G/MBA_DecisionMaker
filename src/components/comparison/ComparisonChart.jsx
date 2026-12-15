"use client";

import { useMemo, useState } from "react";
import { formatNumber, toFiniteNumber } from "@/utils/format";

export const COMPARISON_YEARS = [2022, 2023, 2024, 2025];

const SERIES_COLORS = ["#4f46e5", "#059669", "#d97706", "#e11d48", "#0284c7"];

function niceMax(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(parsed));
  return Math.ceil(parsed / magnitude) * magnitude;
}

export default function ComparisonChart({
  colleges = [],
  metricKey,
  metricLabel,
  formatValue = formatNumber,
  isPercent = false,
  unit = "",
  chartType = "bar",
  className = "",
}) {
  const [hover, setHover] = useState(null);

  const series = useMemo(
    () =>
      colleges.map((institute, index) => ({
        name: institute?.institute_name ?? `Institute ${index + 1}`,
        color: SERIES_COLORS[index % SERIES_COLORS.length],
        values: COMPARISON_YEARS.map((year) =>
          toFiniteNumber(institute?.[`${metricKey}_${year}`]),
        ),
      })),
    [colleges, metricKey],
  );

  const finiteValues = series
    .flatMap((item) => item.values)
    .filter((value) => value !== null);

  if (!colleges.length) {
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
  const yMax = isPercent ? Math.max(100, niceMax(maxValue)) : niceMax(maxValue * 1.1);
  const width = 760;
  const height = 340;
  const margin = { top: 24, right: 20, bottom: 42, left: 62 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const yFor = (value) => margin.top + plotHeight - (value / yMax) * plotHeight;
  const xForYear = (index) =>
    margin.left +
    (COMPARISON_YEARS.length <= 1
      ? plotWidth / 2
      : (index / (COMPARISON_YEARS.length - 1)) * plotWidth);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((fraction) => fraction * yMax);
  const formatAxis = (value) =>
    isPercent ? `${formatNumber(value, 0)}%` : `${formatNumber(value, 0)}${unit}`;
  const setHovered = (item, year, value) =>
    setHover({ series: item.name, color: item.color, year, value });

  return (
    <div className={className}>
      <div className="mb-2 flex min-h-7 flex-wrap items-center gap-2 text-xs">
        {hover ? (
          <>
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: hover.color }}
            />
            <span className="font-bold text-slate-700">{hover.series}</span>
            <span className="text-slate-400">· {hover.year}</span>
            <span className="font-black text-slate-900">{formatValue(hover.value)}</span>
          </>
        ) : (
          <span className="text-slate-400">
            Hover or focus a {chartType === "line" ? "point" : "bar"} for a tooltip.
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={`${metricLabel ?? "Comparison"} ${chartType} chart for ${COMPARISON_YEARS.join(", ")}`}
      >
        <desc>
          {metricLabel} comparison across {COMPARISON_YEARS.join(", ")} for{" "}
          {series.map((item) => item.name).join(", ")}.
        </desc>

        {ticks.map((tick) => {
          const y = yFor(tick);
          return (
            <g key={tick}>
              <line
                x1={margin.left}
                x2={width - margin.right}
                y1={y}
                y2={y}
                stroke="var(--chart-grid)"
                strokeDasharray="3 4"
              />
              <text
                x={margin.left - 9}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fill="var(--chart-muted)"
              >
                {formatAxis(tick)}
              </text>
            </g>
          );
        })}

        {chartType === "bar" ? (
          <g>
            {series.map((item, seriesIndex) => {
              const groupWidth = plotWidth / COMPARISON_YEARS.length;
              const barWidth = Math.max(
                6,
                Math.min(30, (groupWidth - 18) / Math.max(series.length, 1)),
              );
              const innerWidth =
                series.length * barWidth + (series.length - 1) * 2;
              return item.values.map((value, yearIndex) => {
                if (value === null) return null;
                const barHeight = (value / yMax) * plotHeight;
                const x =
                  margin.left +
                  yearIndex * groupWidth +
                  (groupWidth - innerWidth) / 2 +
                  seriesIndex * (barWidth + 2);
                const y = margin.top + plotHeight - barHeight;
                return (
                  <rect
                    key={`${item.name}-${COMPARISON_YEARS[yearIndex]}`}
                    x={x}
                    y={y}
                    width={barWidth}
                    height={Math.max(1, barHeight)}
                    rx={3}
                    fill={item.color}
                    tabIndex={0}
                    role="img"
                    aria-label={`${item.name}, ${COMPARISON_YEARS[yearIndex]}: ${formatValue(value)}`}
                    onMouseEnter={() =>
                      setHovered(item, COMPARISON_YEARS[yearIndex], value)
                    }
                    onMouseLeave={() => setHover(null)}
                    onFocus={() =>
                      setHovered(item, COMPARISON_YEARS[yearIndex], value)
                    }
                    onBlur={() => setHover(null)}
                  >
                    <title>
                      {item.name} · {COMPARISON_YEARS[yearIndex]}: {formatValue(value)}
                    </title>
                  </rect>
                );
              });
            })}
          </g>
        ) : (
          <g>
            {series.map((item) => {
              const segments = [];
              let current = "";
              item.values.forEach((value, yearIndex) => {
                if (value === null) {
                  if (current) segments.push(current);
                  current = "";
                  return;
                }
                const x = xForYear(yearIndex);
                const y = yFor(value);
                current += current ? ` L ${x} ${y}` : `M ${x} ${y}`;
              });
              if (current) segments.push(current);

              return (
                <g key={item.name}>
                  {segments.map((path, index) => (
                    <path
                      key={`${item.name}-segment-${index}`}
                      d={path}
                      fill="none"
                      stroke={item.color}
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ))}
                  {item.values.map((value, yearIndex) => {
                    if (value === null) return null;
                    const x = xForYear(yearIndex);
                    const y = yFor(value);
                    return (
                      <circle
                        key={`${item.name}-${COMPARISON_YEARS[yearIndex]}`}
                        cx={x}
                        cy={y}
                        r={4}
                        fill="var(--chart-point)"
                        stroke={item.color}
                        strokeWidth={2.5}
                        tabIndex={0}
                        role="img"
                        aria-label={`${item.name}, ${COMPARISON_YEARS[yearIndex]}: ${formatValue(value)}`}
                        onMouseEnter={() =>
                          setHovered(item, COMPARISON_YEARS[yearIndex], value)
                        }
                        onMouseLeave={() => setHover(null)}
                        onFocus={() =>
                          setHovered(item, COMPARISON_YEARS[yearIndex], value)
                        }
                        onBlur={() => setHover(null)}
                      >
                        <title>
                          {item.name} · {COMPARISON_YEARS[yearIndex]}: {formatValue(value)}
                        </title>
                      </circle>
                    );
                  })}
                </g>
              );
            })}
          </g>
        )}

        <line
          x1={margin.left}
          x2={width - margin.right}
          y1={margin.top + plotHeight}
          y2={margin.top + plotHeight}
          stroke="var(--chart-axis)"
        />
        {COMPARISON_YEARS.map((year, index) => (
          <text
            key={year}
            x={
              chartType === "bar"
                ? margin.left + (index + 0.5) * (plotWidth / COMPARISON_YEARS.length)
                : xForYear(index)
            }
            y={height - 14}
            textAnchor="middle"
            fontSize="10"
            fontWeight="600"
            fill="var(--chart-label)"
          >
            {year}
          </text>
        ))}
      </svg>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
        {series.map((item) => (
          <span key={item.name} className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            {item.name}
          </span>
        ))}
      </div>
    </div>
  );
}
