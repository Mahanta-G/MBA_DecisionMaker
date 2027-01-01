"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { StatusPill } from "@/components/ui";
import { formatNumber, toFiniteNumber } from "@/utils/format";

function CutoffMethodNote() {
  return (
    <p className="mt-3 border-t border-slate-100 pt-2.5 text-[10px] leading-4 text-slate-500">
      Based on the previous-year cutoff method. Newer 2026 methods use revised
      weights, but their newer cutoffs are not published yet.{" "}
      <Link
        href="/insights"
        className="-mx-1 inline-flex min-h-9 items-center px-1 font-bold text-indigo-700 hover:text-indigo-900"
      >
        See 2026 key changes
      </Link>
    </p>
  );
}

function formatCutoffType(type) {
  if (type === "percentile") return "Percentile cutoff";
  if (type === "composite") return "Composite cutoff";
  return "Cutoff";
}

function pointCutoffTypeLabel(type) {
  if (type === "percentile") return "Percentile";
  if (type === "composite") return "Composite";
  return null;
}

export default function CutoffTrendChart({
  history = [],
  projectedValue = null,
  projectedYear = null,
  hasProjection = false,
  cutoffType = null,
  cutoffMethod = "",
  eyebrow = "Cutoff trend",
  title = "Year-on-year cutoff movement",
  historicalLabel = "Historical cutoff",
  projectionLabel = "Projected cutoff",
  cutoffLabel = null,
  showProjection = true,
  usageNote = "",
}) {
  const gradientId = useId().replace(/:/g, "");
  const [activeIndex, setActiveIndex] = useState(null);

  const historyPoints = (Array.isArray(history) ? history : [])
    .map((row) => ({
      year: toFiniteNumber(row?.year),
      value: toFiniteNumber(row?.value),
      cutoffType: row?.cutoffType ?? cutoffType ?? null,
      projected: false,
    }))
    .filter((row) => row.year !== null && row.value !== null)
    .sort((left, right) => left.year - right.year);

  const historyCutoffTypes = new Set(
    historyPoints.map((point) => point.cutoffType).filter(Boolean),
  );
  const hasMixedCutoffTypes = historyCutoffTypes.size > 1;
  const latestHistory = historyPoints[historyPoints.length - 1] ?? null;
  const projectedNumber = toFiniteNumber(projectedValue);
  const rawProjectedYear = toFiniteNumber(projectedYear);
  const resolvedProjectedValue =
    projectedNumber !== null ? projectedNumber : (latestHistory?.value ?? null);
  const resolvedProjectedYear =
    latestHistory === null
      ? rawProjectedYear
      : rawProjectedYear !== null && rawProjectedYear > latestHistory.year
        ? rawProjectedYear
        : latestHistory.year + 1;
  const showProjectedPoint =
    showProjection &&
    latestHistory !== null &&
    resolvedProjectedValue !== null &&
    resolvedProjectedYear !== null &&
    resolvedProjectedYear > latestHistory.year;

  const points = showProjectedPoint
    ? [
        ...historyPoints,
        {
          year: resolvedProjectedYear,
          value: resolvedProjectedValue,
          cutoffType: latestHistory?.cutoffType ?? cutoffType ?? null,
          projected: true,
        },
      ]
    : historyPoints;

  const activePoint =
    activeIndex !== null && points[activeIndex] ? points[activeIndex] : null;
  const latestPoint = historyPoints[historyPoints.length - 1] ?? null;
  const projectedPoint = showProjectedPoint ? points[points.length - 1] : null;
  const subjectLabel = hasMixedCutoffTypes
    ? "Cutoff"
    : cutoffLabel ?? formatCutoffType(cutoffType);
  const isTrendProjection =
    Boolean(hasProjection) &&
    Boolean(cutoffMethod) &&
    cutoffMethod !== "Latest Cutoff";

  if (!points.length) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-indigo-600">
          {eyebrow}
        </p>
        <h3 className="mt-1 text-sm font-bold text-slate-900">{title}</h3>
        <p className="mt-2 text-xs leading-5 text-slate-500">
          Past cutoff values are not available for this category yet.
        </p>
        <CutoffMethodNote />
      </div>
    );
  }

  const width = 760;
  const height = 300;
  const margin = { top: 38, right: 38, bottom: 52, left: 68 };
  const plotHeight = height - margin.top - margin.bottom;

  const values = points.map((point) => point.value);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const rawSpan = maxValue - minValue;
  const padding =
    rawSpan === 0
      ? Math.max(Math.abs(maxValue) * 0.025, 0.5)
      : Math.max(rawSpan * 0.24, 0.25);
  const yMin = Math.max(0, minValue - padding);
  const yMax = Math.min(100, maxValue + padding);
  const ySpan = yMax - yMin || 1;

  const years = points.map((point) => point.year);
  const minYear = Math.min(...years);
  const maxYear = Math.max(...years);
  const yearSpan = maxYear - minYear;
  const xStart = margin.left + 30;
  const xEnd = width - margin.right - 26;

  const xForYear = (year) => {
    if (yearSpan === 0) return (xStart + xEnd) / 2;
    return xStart + ((year - minYear) / yearSpan) * (xEnd - xStart);
  };
  const yForValue = (value) =>
    margin.top + plotHeight - ((value - yMin) / ySpan) * plotHeight;

  const ticks = Array.from({ length: 5 }, (_, index) => {
    const fraction = index / 4;
    return yMax - fraction * (yMax - yMin);
  });
  const tickDigits = ySpan < 1.5 ? 2 : 1;

  const positionedPoints = points.map((point) => ({
    ...point,
    x: xForYear(point.year),
    y: yForValue(point.value),
  }));
  const historicalPositioned = positionedPoints.filter(
    (point) => !point.projected,
  );
  const historicalPath = historicalPositioned
    .map(
      (point, index) =>
        `${index === 0 ? "M" : "L"} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`,
    )
    .join(" ");
  const lastHistoricalPositioned =
    historicalPositioned[historicalPositioned.length - 1] ?? null;
  const projectedPositioned =
    positionedPoints.find((point) => point.projected) ?? null;
  const areaPath =
    historicalPositioned.length > 1
      ? `${historicalPath} L ${historicalPositioned[
          historicalPositioned.length - 1
        ].x.toFixed(2)} ${(margin.top + plotHeight).toFixed(
          2,
        )} L ${historicalPositioned[0].x.toFixed(2)} ${(
          margin.top + plotHeight
        ).toFixed(2)} Z`
      : "";

  const latestDisplayValue = latestPoint
    ? formatNumber(latestPoint.value, 2)
    : "N/A";

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-indigo-600">
            {eyebrow}
          </p>
          <h3 className="mt-1 text-sm font-bold text-slate-900">{title}</h3>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">
            {subjectLabel} from the database
            {projectedPoint
              ? isTrendProjection
                ? ` with the projected ${projectedPoint.year} cutoff (${cutoffMethod}).`
                : ` with the projected ${projectedPoint.year} cutoff held at the latest published value.`
              : latestPoint
                ? `; latest published value from ${latestPoint.year} is used directly.`
                : "."}
            {hasMixedCutoffTypes
              ? " Historical points use different cutoff types, so each point is labeled Percentile or Composite."
              : ""}
            {usageNote ? ` ${usageNote}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusPill tone="slate">
            Latest {latestPoint?.year ?? "N/A"} · {latestDisplayValue}
          </StatusPill>
          {projectedPoint && (
            <StatusPill tone="sky">
              Projected {projectedPoint.year} ·{" "}
              {formatNumber(projectedPoint.value, 2)}
            </StatusPill>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-semibold text-slate-500">
        <span className="inline-flex items-center gap-2">
          <span
            className="h-0.5 w-5 rounded-full"
            style={{ backgroundColor: "var(--chart-history-line)" }}
            aria-hidden="true"
          />
          {historicalLabel}
        </span>
        {projectedPoint && (
          <span className="inline-flex items-center gap-2">
            <span
              className="w-5 border-t-2 border-dashed"
              style={{ borderColor: "var(--chart-projection-line)" }}
              aria-hidden="true"
            />
            {projectionLabel}
          </span>
        )}
        <span className="ml-auto text-[10px] font-semibold text-slate-400">
          {activePoint
            ? `${activePoint.year}: ${formatNumber(
                activePoint.value,
                2,
              )}${
                pointCutoffTypeLabel(activePoint.cutoffType)
                  ? ` (${pointCutoffTypeLabel(activePoint.cutoffType)})`
                  : ""
              } (${activePoint.projected ? "Projected" : "Historical"})`
            : "Hover or focus a point for its cutoff value."}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="mt-1 h-auto w-full"
        role="img"
        aria-label={`Year-on-year ${subjectLabel.toLowerCase()} trend from ${minYear} to ${maxYear}${
          projectedPoint
            ? `, including projected cutoff ${formatNumber(
                projectedPoint.value,
                2,
              )} for ${projectedPoint.year}`
            : ""
        }`}
      >
        <desc>
          {positionedPoints
            .map(
              (point) =>
                `${point.year}: ${formatNumber(point.value, 2)}${
                  pointCutoffTypeLabel(point.cutoffType)
                    ? ` (${pointCutoffTypeLabel(point.cutoffType)})`
                    : ""
                }${point.projected ? " (projected)" : ""}`,
            )
            .join("; ")}
        </desc>
        <defs>
          <linearGradient
            id={`cutoff-area-${gradientId}`}
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop
              offset="0%"
              stopColor="var(--chart-history-line)"
              stopOpacity="0.2"
            />
            <stop
              offset="100%"
              stopColor="var(--chart-history-line)"
              stopOpacity="0"
            />
          </linearGradient>
        </defs>

        {ticks.map((tick, index) => {
          const y = yForValue(tick);
          return (
            <g key={`${tick}-${index}`}>
              <line
                x1={margin.left}
                x2={width - margin.right}
                y1={y}
                y2={y}
                stroke="var(--chart-grid)"
                strokeDasharray="3 5"
              />
              <text
                x={margin.left - 10}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fill="var(--chart-label)"
              >
                {formatNumber(tick, tickDigits)}
              </text>
            </g>
          );
        })}

        {areaPath && (
          <path
            d={areaPath}
            fill={`url(#cutoff-area-${gradientId})`}
            stroke="none"
          />
        )}

        {historicalPositioned.length > 1 && (
          <path
            d={historicalPath}
            fill="none"
            stroke="var(--chart-history-line)"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {projectedPositioned && lastHistoricalPositioned && (
          <line
            x1={lastHistoricalPositioned.x}
            y1={lastHistoricalPositioned.y}
            x2={projectedPositioned.x}
            y2={projectedPositioned.y}
            stroke="var(--chart-projection-line)"
            strokeWidth="2.6"
            strokeDasharray="6 5"
            strokeLinecap="round"
          />
        )}

        {positionedPoints.map((point, index) => {
          const isActive = activeIndex === index;
          const pointTypeLabel = pointCutoffTypeLabel(point.cutoffType);
          const pointLabel = `${point.year}: ${formatNumber(
            point.value,
            2,
          )}${pointTypeLabel ? ` (${pointTypeLabel})` : ""}${
            point.projected ? " (projected)" : ""
          }`;
          return (
            <g key={`${point.year}-${point.projected ? "projected" : "history"}`}>
              {point.projected && (
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={10}
                  fill="var(--chart-projection-line)"
                  opacity="0.16"
                />
              )}
              <circle
                cx={point.x}
                cy={point.y}
                r={point.projected ? 5.5 : isActive ? 5.5 : 4.5}
                fill={
                  point.projected
                    ? "var(--chart-projection-line)"
                    : "var(--chart-point)"
                }
                stroke={
                  point.projected
                    ? "var(--chart-point)"
                    : "var(--chart-history-line)"
                }
                strokeWidth={point.projected ? 2 : 2.6}
                tabIndex={0}
                role="img"
                aria-label={pointLabel}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(null)}
                onFocus={() => setActiveIndex(index)}
                onBlur={() => setActiveIndex(null)}
                style={{ cursor: "pointer", outline: "none" }}
              >
                <title>{pointLabel}</title>
              </circle>
              {hasMixedCutoffTypes && pointTypeLabel && (
                <text
                  x={point.x}
                  y={point.y - 25}
                  textAnchor="middle"
                  fontSize="8"
                  fontWeight="700"
                  letterSpacing="0.04em"
                  fill={
                    point.projected
                      ? "var(--chart-projection-line)"
                      : "var(--chart-label)"
                  }
                >
                  {pointTypeLabel}
                </text>
              )}
              <text
                x={point.x}
                y={point.y - 12}
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fill={
                  point.projected
                    ? "var(--chart-projection-line)"
                    : "var(--chart-value)"
                }
              >
                {formatNumber(point.value, 2)}
              </text>
              <text
                x={point.x}
                y={height - margin.bottom + 22}
                textAnchor="middle"
                fontSize="10"
                fontWeight={point.projected ? "700" : "600"}
                fill={
                  point.projected
                    ? "var(--chart-projection-line)"
                    : "var(--chart-label)"
                }
              >
                {point.year}
              </text>
              {point.projected && (
                <text
                  x={point.x}
                  y={height - margin.bottom + 35}
                  textAnchor="middle"
                  fontSize="8"
                  fontWeight="700"
                  letterSpacing="0.06em"
                  fill="var(--chart-projection-line)"
                >
                  PROJECTED
                </text>
              )}
            </g>
          );
        })}

        <line
          x1={margin.left}
          x2={width - margin.right}
          y1={margin.top + plotHeight}
          y2={margin.top + plotHeight}
          stroke="var(--chart-axis)"
        />
      </svg>

      {historyPoints.length === 1 && (
        <p className="text-[10px] leading-4 text-slate-400">
          Only one published cutoff year is available, so the latest value is
          shown directly
          {projectedPoint
            ? " and carried forward as a simple next-year estimate."
            : "."}
        </p>
      )}
      <CutoffMethodNote />
    </div>
  );
}
