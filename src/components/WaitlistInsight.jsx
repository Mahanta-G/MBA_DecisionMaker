import { StatusPill, WaitlistBadge } from "@/components/ui";
import { formatNumber, toFiniteNumber } from "@/utils/format";

function GapText({ value }) {
  const parsed = toFiniteNumber(value);
  if (parsed === null) return <>N/A</>;
  if (parsed > 0) return <>{formatNumber(parsed, 2)} pts below</>;
  if (parsed < 0) return <>{formatNumber(Math.abs(parsed), 2)} pts above</>;
  return <>Exactly at cutoff</>;
}

export default function WaitlistInsight({ waitlist, className = "" }) {
  if (!waitlist) {
    return (
      <div className={`rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500 ${className}`}>
        No waitlist movement data available.
      </div>
    );
  }

  const history = Array.isArray(waitlist.history) ? waitlist.history : [];
  const hasHistory = history.length > 0;
  const available = Boolean(waitlist.available) && waitlist.status !== "N/A";
  const borderline = Boolean(waitlist.borderline);

  return (
    <div
      className={`rounded-xl border p-4 ${
        borderline
          ? "border-amber-200 bg-amber-50/70"
          : "border-slate-200 bg-slate-50/70"
      } ${className}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
            Waitlist / buffer insight
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <WaitlistBadge waitlist={waitlist} />
            {available && (
              <StatusPill tone={borderline ? "amber" : "slate"}>
                Best-case gap: <GapText value={waitlist.gapToHeadline} />
              </StatusPill>
            )}
          </div>
        </div>
        {isPresent(waitlist.headlineCutoff) && (
          <StatusPill tone="indigo">
            Cutoff {formatNumber(waitlist.headlineCutoff, 2)}
            {isPresent(waitlist.headlineCutoffYear)
              ? ` · ${waitlist.headlineCutoffYear}`
              : ""}
          </StatusPill>
        )}
      </div>

      {available && (
        <p
          className={`mt-2 text-xs font-bold ${
            borderline ? "text-amber-800" : "text-slate-700"
          }`}
        >
          {waitlist.status}
        </p>
      )}

      {!available ? (
        <div className="mt-3 text-xs leading-5 text-slate-500">
          {hasHistory
            ? "Only one historical cutoff year is available, so a movement buffer cannot be calculated. The current cutoff is still shown above."
            : "No historical composite cutoffs are available for this institute and category."}
        </div>
      ) : (
        <>
          <p className="mt-3 text-xs leading-5 text-slate-600">
            Headline cutoff:{" "}
            <span className="font-bold text-slate-800">
              {formatNumber(waitlist.headlineCutoff, 2)}
            </span>
            . Best-case final composite at 100% GD/PI:{" "}
            <span className="font-bold text-slate-800">
              {formatNumber(waitlist.bestCaseCompositeScore, 2)}
            </span>
            . Historical movement buffer:{" "}
            <span className="font-bold text-slate-800">
              ±{formatNumber(waitlist.buffer, 2)}
            </span>{" "}
            composite points. A best-case shortfall inside that band is a borderline,
            waitlist-dependent convert.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-lg bg-white/80 px-3 py-2">
              <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
                Buffer band
              </p>
              <p className="mt-0.5 text-xs font-bold text-slate-800">
                ±{formatNumber(waitlist.buffer, 2)} pts
              </p>
            </div>
            <div className="rounded-lg bg-white/80 px-3 py-2">
              <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
                Historical spread
              </p>
              <p className="mt-0.5 text-xs font-bold text-slate-800">
                {formatNumber(waitlist.historicalSpread, 2)} pts
              </p>
            </div>
            <div className="rounded-lg bg-white/80 px-3 py-2">
              <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
                Avg YoY movement
              </p>
              <p className="mt-0.5 text-xs font-bold text-slate-800">
                {formatNumber(waitlist.averageMovement, 2)} pts
              </p>
            </div>
            <div className="rounded-lg bg-white/80 px-3 py-2">
              <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
                Latest movement
              </p>
              <p className="mt-0.5 text-xs font-bold text-slate-800">
                {toFiniteNumber(waitlist.latestMovement) === null
                  ? "N/A"
                  : `${toFiniteNumber(waitlist.latestMovement) > 0 ? "+" : ""}${formatNumber(
                      waitlist.latestMovement,
                      2,
                    )} pts`}
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
              History
            </span>
            {history.map((row) => (
              <span
                key={row.year}
                className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-600"
              >
                {row.year}: {formatNumber(row.value, 2)}
              </span>
            ))}
          </div>
        </>
      )}

      <p className="mt-3 text-[10px] leading-4 text-slate-400">
        Historical movement is a buffer estimate, not a convert guarantee. Cutoffs can move
        because of applicant quality, category seats, and waitlist policy.
      </p>
    </div>
  );
}

function isPresent(value) {
  return value !== null && value !== undefined && value !== "";
}
