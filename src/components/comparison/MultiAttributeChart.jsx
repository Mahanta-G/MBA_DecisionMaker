"use client";

import { useMemo, useState } from "react";
import { metricValue } from "@/utils/comparison";
import { formatNumber, toFiniteNumber } from "@/utils/format";

const YEARS = [2022, 2023, 2024, 2025];
const SERIES_COLORS = ["#4f46e5", "#059669", "#d97706", "#e11d48", "#0284c7"];

export default function MultiAttributeChart({
  institute,
  prediction,
  metricKeys = [],
  metrics,
  chartType = "bar",
  className = "",
}) {
  const [hover, setHover] = useState(null);

  const series = useMemo(
    () =>
      metricKeys.map((key, index) => {
        const config = metrics[key];
        const color = SERIES_COLORS[index % SERIES_COLORS.length];
        if (!config) {
          return {
            key,
            label: key,
            color,
            kind: "single",
            rawValues: [null],
            normalizedValues: [null],
            format: formatNumber,
            unit: "",
          };
        }

        if (config.kind === "multi") {
          const rawValues = YEARS.map((year) =>
            toFiniteNumber(institute?.[`${config.key}_${year}`]),
          );
          const max = Math.max(
            0,
            ...rawValues.filter((value) => value !== null),
          );
          return {
            key,
            label: config.shortLabel ?? config.label,
            color,
            kind: "multi",
            rawValues,
            normalizedValues: rawValues.map((value) =>
              value === null || max <= 0 ? null : (value / max) * 100,
            ),
            format: config.format,
            unit: config.unit ?? "",
          };
        }

        const rawValue = metricValue(institute, prediction, key);

        return {
          key,
          label: config.shortLabel ?? config.label,
          color,
          kind: "single",
          rawValues: [rawValue],
          normalizedValues:
            rawValue === null ? [null] : rawValue > 0 ? [100] : [0],
          format: config.format,
          unit: config.unit ?? "",
        };
      }),
    [institute, metricKeys, metrics, prediction],
  );

  const finiteRawValues = series.flatMap((item) =>
    item.rawValues.filter((value) => value !== null),
  );

  if (!institute) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-slate-500">
        Select one institute to combine multiple attributes.
      </div>
    );
  }

  if (!finiteRawValues.length) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-slate-500">
        No data is available for the selected attributes.
      </div>
    );
  }

  const width = 760;
  const height = 360;
  const margin = { top: 30, right: 20, bottom: 46, left: 62 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const yFor = (value) => margin.top + plotHeight - (value / 100) * plotHeight;
  const xForYear = (index) => margin.left + (index / (YEARS.length - 1)) * plotWidth;
  const groupWidth = plotWidth / YEARS.length;
  const maxBarsPerYear = Math.max(
    1,
    ...YEARS.map((_, yearIndex) =>
      series.filter((item) => {
        const value =
          item.kind === "single"
            ? yearIndex === YEARS.length - 1
              ? item.normalizedValues[0]
              : null
            : item.normalizedValues[yearIndex];
        return value !== null;
      }).length,
    ),
  );
  const barWidth = Math.min(26, Math.max(6, (groupWidth - 18) / maxBarsPerYear));
  const singleSeries = series.filter((item) => item.kind === "single");
  const setHovered = (item, year, rawValue) =>
    setHover({
      series: item.label,
      color: item.color,
      year,
      rawValue,
      format: item.format,
      unit: item.unit,
      kind: item.kind,
    });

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
            <span className="text-slate-400">
              · {hover.kind === "single" ? "current" : hover.year}
            </span>
            <span className="font-black text-slate-900">
              {hover.rawValue === null ? "N/A" : hover.format(hover.rawValue)}
            </span>
            <span className="text-[10px] text-slate-400">{hover.unit}</span>
          </>
        ) : (
          <span className="text-slate-400">
            Normalized index (0–100). Hover a bar or point for the raw value.
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Normalized multi-attribute ${chartType} chart for ${
          institute.institute_name ?? "the selected institute"
        }`}
      >
        <desc>
          Each metric is scaled to its own maximum so mixed units remain comparable.
        </desc>
        {[0, 25, 50, 75, 100].map((tick) => {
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
                {tick}
              </text>
            </g>
          );
        })}
        <text x={margin.left} y={14} fontSize="10" fontWeight="700" fill="var(--chart-label)">
          Normalized index (0–100)
        </text>

        {chartType === "bar" ? (
          <g>
            {YEARS.map((year, yearIndex) => {
              const bars = series
                .map((item, seriesIndex) => {
                  const normalized =
                    item.kind === "single"
                      ? yearIndex === YEARS.length - 1
                        ? item.normalizedValues[0]
                        : null
                      : item.normalizedValues[yearIndex];
                  const rawValue =
                    item.kind === "single"
                      ? item.rawValues[0]
                      : item.rawValues[yearIndex];
                  if (normalized === null) return null;
                  return { item, seriesIndex, normalized, rawValue };
                })
                .filter(Boolean);
              const innerWidth =
                bars.length * barWidth + Math.max(0, bars.length - 1) * 2;
              return bars.map((bar, barIndex) => {
                const barHeight = (bar.normalized / 100) * plotHeight;
                const x =
                  margin.left +
                  yearIndex * groupWidth +
                  (groupWidth - innerWidth) / 2 +
                  barIndex * (barWidth + 2);
                const y = margin.top + plotHeight - barHeight;
                return (
                  <rect
                    key={`${bar.item.key}-${year}`}
                    x={x}
                    y={y}
                    width={barWidth}
                    height={Math.max(1, barHeight)}
                    rx={3}
                    fill={bar.item.color}
                    tabIndex={0}
                    role="img"
                    aria-label={`${bar.item.label}, ${year}: ${
                      bar.rawValue === null ? "N/A" : bar.item.format(bar.rawValue)
                    }`}
                    onMouseEnter={() =>
                      setHovered(bar.item, year, bar.rawValue)
                    }
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHovered(bar.item, year, bar.rawValue)}
                    onBlur={() => setHover(null)}
                  >
                    <title>
                      {bar.item.label} · {year}:{" "}
                      {bar.rawValue === null ? "N/A" : bar.item.format(bar.rawValue)}
                    </title>
                  </rect>
                );
              });
            })}
          </g>
        ) : (
          <g>
            {series.map((item) => {
              if (item.kind === "single") {
                const value = item.normalizedValues[0];
                if (value === null) return null;
                const offset =
                  (singleSeries.findIndex((entry) => entry.key === item.key) -
                    (singleSeries.length - 1) / 2) *
                  10;
                const x = xForYear(YEARS.length - 1) + offset;
                const y = yFor(value);
                return (
                  <circle
                    key={item.key}
                    cx={x}
                    cy={y}
                    r={5}
                    fill="var(--chart-point)"
                    stroke={item.color}
                    strokeWidth={3}
                    tabIndex={0}
                    role="img"
                    aria-label={`${item.label}, current: ${
                      item.rawValues[0] === null
                        ? "N/A"
                        : item.format(item.rawValues[0])
                    }`}
                    onMouseEnter={() =>
                      setHovered(item, "current", item.rawValues[0])
                    }
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHovered(item, "current", item.rawValues[0])}
                    onBlur={() => setHover(null)}
                  >
                    <title>
                      {item.label} · current:{" "}
                      {item.rawValues[0] === null
                        ? "N/A"
                        : item.format(item.rawValues[0])}
                    </title>
                  </circle>
                );
              }

              const segments = [];
              let current = "";
              item.normalizedValues.forEach((value, yearIndex) => {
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
                <g key={item.key}>
                  {segments.map((path, index) => (
                    <path
                      key={`${item.key}-segment-${index}`}
                      d={path}
                      fill="none"
                      stroke={item.color}
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ))}
                  {item.normalizedValues.map((value, yearIndex) => {
                    if (value === null) return null;
                    return (
                      <circle
                        key={`${item.key}-${YEARS[yearIndex]}`}
                        cx={xForYear(yearIndex)}
                        cy={yFor(value)}
                        r={4}
                        fill="var(--chart-point)"
                        stroke={item.color}
                        strokeWidth={2.5}
                        tabIndex={0}
                        role="img"
                        aria-label={`${item.label}, ${YEARS[yearIndex]}: ${
                          item.rawValues[yearIndex] === null
                            ? "N/A"
                            : item.format(item.rawValues[yearIndex])
                        }`}
                        onMouseEnter={() =>
                          setHovered(
                            item,
                            YEARS[yearIndex],
                            item.rawValues[yearIndex],
                          )
                        }
                        onMouseLeave={() => setHover(null)}
                        onFocus={() =>
                          setHovered(
                            item,
                            YEARS[yearIndex],
                            item.rawValues[yearIndex],
                          )
                        }
                        onBlur={() => setHover(null)}
                      >
                        <title>
                          {item.label} · {YEARS[yearIndex]}:{" "}
                          {item.rawValues[yearIndex] === null
                            ? "N/A"
                            : item.format(item.rawValues[yearIndex])}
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
        {YEARS.map((year, index) => (
          <text
            key={year}
            x={
              chartType === "bar"
                ? margin.left + (index + 0.5) * groupWidth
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
          <span
            key={item.key}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600"
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            {item.label}
            <span className="font-normal text-slate-400">
              {item.kind === "single" ? "(current)" : "(2022–2025)"}
            </span>
          </span>
        ))}
      </div>
      <p className="mt-2 text-[10px] leading-4 text-slate-400">
        Each metric is normalized to its own maximum. Single-value metrics appear at the
        latest year; tooltips show exact raw values and units.
      </p>
    </div>
  );
}
