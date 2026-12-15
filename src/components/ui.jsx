import { clampPercent, formatNumber, toFiniteNumber } from "@/utils/format";

const DIFFICULTY_STYLES = {
  Toddler: {
    badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
    dot: "bg-emerald-500",
  },
  Easy: {
    badge: "border-sky-200 bg-sky-50 text-sky-700",
    dot: "bg-sky-500",
  },
  Normal: {
    badge: "border-amber-200 bg-amber-50 text-amber-700",
    dot: "bg-amber-500",
  },
  Hard: {
    badge: "border-orange-200 bg-orange-50 text-orange-700",
    dot: "bg-orange-500",
  },
  Hell: {
    badge: "border-rose-200 bg-rose-50 text-rose-700",
    dot: "bg-rose-500",
  },
  Unreachable: {
    badge: "border-rose-200 bg-rose-50 text-rose-700",
    dot: "bg-rose-500",
  },
};

const CHANCE_STYLES = {
  High: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Moderate: "border-sky-200 bg-sky-50 text-sky-700",
  Reach: "border-amber-200 bg-amber-50 text-amber-700",
  Ineligible: "border-rose-200 bg-rose-50 text-rose-700",
};

const TONE_STYLES = {
  indigo: "bg-indigo-500",
  emerald: "bg-emerald-500",
  sky: "bg-sky-500",
  amber: "bg-amber-500",
  orange: "bg-orange-500",
  rose: "bg-rose-500",
  slate: "bg-slate-400",
};

const ALERT_STYLES = {
  info: "border-sky-200 bg-sky-50 text-sky-800",
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
  error: "border-rose-200 bg-rose-50 text-rose-800",
};

/**
 * @param {{eyebrow?: *, title: *, description?: *, actions?: *, children?: *}} props
 */
export function PageHeader({
  eyebrow = null,
  title,
  description = null,
  actions = null,
  children = null,
}) {
  return (
    <div className="border-b border-slate-200/80 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-10 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            {eyebrow && (
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-indigo-600">
                {eyebrow}
              </p>
            )}
            <h1 className="mt-2 text-3xl font-black tracking-[-0.035em] text-slate-950 sm:text-4xl">
              {title}
            </h1>
            {description && (
              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
                {description}
              </p>
            )}
          </div>
          {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
        </div>
        {children}
      </div>
    </div>
  );
}

export function Card({ as: Tag = "div", className = "", children, ...props }) {
  return (
    <Tag
      className={`rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03),0_12px_32px_-16px_rgba(15,23,42,0.16)] ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}

/**
 * @param {{eyebrow?: *, title?: *, description?: *, actions?: *, children?: *, className?: string}} props
 */
export function SectionCard({
  eyebrow = null,
  title = null,
  description = null,
  actions = null,
  children = null,
  className = "",
}) {
  return (
    <Card className={className}>
      {(eyebrow || title || description || actions) && (
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-6">
          <div>
            {eyebrow && (
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">
                {eyebrow}
              </p>
            )}
            {title && (
              <h2 className="mt-1 text-lg font-bold tracking-[-0.015em] text-slate-900">
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                {description}
              </p>
            )}
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </Card>
  );
}

/**
 * @param {{tier?: *, status?: *, percentage?: *, className?: string}} props
 */
export function DifficultyBadge({ tier = null, status = null, className = "" }) {
  const key = tier || (status === "Unreachable" ? "Unreachable" : null);
  if (!key || !DIFFICULTY_STYLES[key]) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-500 ${className}`}
      >
        N/A
      </span>
    );
  }
  const style = DIFFICULTY_STYLES[key];
  return (
    <span
      title={status || key}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${style.badge} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {key}
    </span>
  );
}

const WAITLIST_STYLES = {
  "Borderline / Waitlist-Dependent Convert": {
    badge: "border-amber-200 bg-amber-50 text-amber-700",
    label: "Borderline",
  },
  "Clears with strong GD/PI": {
    badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
    label: "Clears with GD/PI",
  },
  "Already above cutoff": {
    badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
    label: "Above cutoff",
  },
  "Outside waitlist buffer": {
    badge: "border-slate-200 bg-slate-50 text-slate-600",
    label: "Outside buffer",
  },
  "N/A": {
    badge: "border-slate-200 bg-slate-50 text-slate-500",
    label: "N/A",
  },
};

/**
 * @param {{waitlist?: *, className?: string}} props
 */
export function WaitlistBadge({ waitlist = null, className = "" }) {
  const status = waitlist?.status || "N/A";
  const style = WAITLIST_STYLES[status] ?? WAITLIST_STYLES["N/A"];
  return (
    <span
      title={
        waitlist?.available
          ? status
          : "At least two historical cutoff years are needed to estimate movement."
      }
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${style.badge} ${className}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === "Borderline / Waitlist-Dependent Convert"
            ? "bg-amber-500"
            : status === "Outside waitlist buffer" || status === "N/A"
              ? "bg-slate-400"
              : "bg-emerald-500"
        }`}
      />
      {style.label}
    </span>
  );
}

/**
 * @param {{waitlist?: *, className?: string}} props
 */
export function WaitlistGap({ waitlist = null, className = "" }) {
  const gap = toFiniteNumber(waitlist?.gapToHeadline);
  const buffer = toFiniteNumber(waitlist?.buffer);
  let text = "N/A · needs 2+ historical years";
  if (waitlist?.available && gap !== null) {
    if (gap > 0) text = `${formatNumber(gap, 2)} pts below`;
    else if (gap < 0) text = `Clears by ${formatNumber(Math.abs(gap), 2)} pts`;
    else text = "Exactly at cutoff";
    if (buffer !== null) text += ` · buffer ±${formatNumber(buffer, 2)}`;
  }
  return (
    <p className={`mt-1.5 max-w-48 text-[10px] leading-4 text-slate-500 ${className}`}>
      {text}
    </p>
  );
}

/**
 * @param {{tier?: *, percentage?: *, className?: string}} props
 */
export function ChanceBadge({ tier = null, percentage = null, className = "" }) {
  const tone = CHANCE_STYLES[tier] ?? "border-slate-200 bg-slate-50 text-slate-600";
  const amount = toFiniteNumber(percentage);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${tone} ${className}`}
    >
      {tier || "N/A"}
      {amount !== null && <span className="opacity-70">· {Math.round(amount)}%</span>}
    </span>
  );
}

export function StatusPill({ children, tone = "slate", className = "" }) {
  const tones = {
    slate: "border-slate-200 bg-slate-50 text-slate-600",
    indigo: "border-indigo-200 bg-indigo-50 text-indigo-700",
    emerald: "border-emerald-200 bg-emerald-50 text-emerald-700",
    sky: "border-sky-200 bg-sky-50 text-sky-700",
    amber: "border-amber-200 bg-amber-50 text-amber-700",
    rose: "border-rose-200 bg-rose-50 text-rose-700",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold ${tones[tone] ?? tones.slate} ${className}`}
    >
      {children}
    </span>
  );
}

/**
 * @param {{value: *, label?: *, valueLabel?: *, tone?: string, size?: string, showValue?: boolean, className?: string}} props
 */
export function ProgressBar({
  value,
  label = null,
  valueLabel = null,
  tone = "indigo",
  size = "md",
  showValue = false,
  className = "",
}) {
  const parsed = toFiniteNumber(value);
  const width = clampPercent(parsed);
  const height = size === "sm" ? "h-1.5" : size === "lg" ? "h-3" : "h-2";
  return (
    <div className={className}>
      {(label || showValue) && (
        <div className="mb-1.5 flex items-center justify-between gap-3 text-[11px]">
          {label && <span className="font-medium text-slate-500">{label}</span>}
          {showValue && (
            <span className="font-bold tabular-nums text-slate-700">
              {valueLabel ?? (parsed === null ? "N/A" : `${formatNumber(width, 1)}%`)}
            </span>
          )}
        </div>
      )}
      <div
        className={`w-full overflow-hidden rounded-full bg-slate-100 ${height}`}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(width)}
        aria-label={label || "Progress"}
      >
        <div
          className={`h-full rounded-full ${TONE_STYLES[tone] ?? TONE_STYLES.indigo}`}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}

/**
 * @param {{label: *, value: *, hint?: *, className?: string}} props
 */
export function Metric({ label, value, hint = null, className = "" }) {
  return (
    <div className={className}>
      <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
        {label}
      </dt>
      <dd className="mt-1 text-sm font-bold text-slate-900">{value}</dd>
      {hint && <p className="mt-0.5 text-[11px] text-slate-500">{hint}</p>}
    </div>
  );
}

export function Skeleton({ className = "" }) {
  return <div className={`skeleton rounded-xl ${className}`} aria-hidden="true" />;
}

export function SkeletonTable({ rows = 5, columns = 5 }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="border-b border-slate-100 bg-slate-50/80 px-5 py-4">
        <Skeleton className="h-4 w-48" />
      </div>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, row) => (
          <div
            key={row}
            className="grid gap-3 px-5 py-4"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: columns }).map((__, column) => (
              <Skeleton key={column} className="h-4 w-full" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * @param {{icon?: *, title: *, description?: *, action?: *, className?: string}} props
 */
export function EmptyState({
  icon = "◎",
  title,
  description = null,
  action = null,
  className = "",
}) {
  return (
    <div
      className={`flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center ${className}`}
    >
      <div className="grid h-14 w-14 place-items-center rounded-2xl border border-indigo-100 bg-indigo-50 text-2xl text-indigo-600">
        {icon}
      </div>
      <h3 className="mt-4 text-lg font-bold text-slate-900">{title}</h3>
      {description && (
        <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/**
 * @param {{tone?: *, title?: *, children?: *, className?: string}} props
 */
export function InlineAlert({
  tone = "info",
  title = null,
  children = null,
  className = "",
}) {
  return (
    <div
      className={`rounded-xl border px-4 py-3 text-sm ${ALERT_STYLES[tone] ?? ALERT_STYLES.info} ${className}`}
      role={tone === "error" ? "alert" : "status"}
    >
      {title && <p className="font-bold">{title}</p>}
      {children && <div className={title ? "mt-1" : ""}>{children}</div>}
    </div>
  );
}

export function TrendBars({ values, years, tone = "indigo", compact = false }) {
  const max = Math.max(
    1,
    ...values.map((value) => toFiniteNumber(value) ?? 0),
  );
  return (
    <div className={`flex items-end gap-2 ${compact ? "h-14" : "h-24"}`}>
      {values.map((value, index) => {
        const parsed = toFiniteNumber(value);
        const height = parsed === null ? 4 : Math.max(6, (parsed / max) * 100);
        return (
          <div key={years[index] ?? index} className="flex flex-1 flex-col items-center gap-1">
            <div className="flex h-full w-full items-end justify-center">
              <div
                className={`w-full max-w-8 rounded-t-md ${
                  parsed === null ? "bg-slate-200" : TONE_STYLES[tone] ?? TONE_STYLES.indigo
                }`}
                style={{ height: `${height}%` }}
                title={`${years[index] ?? ""}: ${parsed === null ? "N/A" : `${formatNumber(parsed, 1)}%`}`}
              />
            </div>
            <span className="text-[9px] font-semibold text-slate-400">
              {years[index] ?? ""}
            </span>
          </div>
        );
      })}
    </div>
  );
}
