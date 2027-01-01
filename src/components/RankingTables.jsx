"use client";

import { Card, InlineAlert, Skeleton, StatusPill } from "@/components/ui";
import TableScrollHint, {
  useHorizontalOverflow,
} from "@/components/TableScrollHint";
import { formatCurrency, formatInteger } from "@/utils/format";
import { formatDateTime } from "@/utils/rankings";

export function LeaderboardCard({
  title,
  description,
  count = 0,
  loading,
  error,
  empty = "Nothing to show yet.",
  children,
}) {
  const isEmpty = Number(count) <= 0;
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-lg font-bold text-slate-950">{title}</h2>
          <p className="mt-1 max-w-xl text-xs leading-5 text-slate-500">
            {description}
          </p>
        </div>
        <StatusPill tone="indigo">{formatInteger(count)} listed</StatusPill>
      </div>
      {loading ? (
        <div className="p-5">
          <Skeleton className="h-40 w-full" />
        </div>
      ) : error ? (
        <div className="p-5">
          <InlineAlert tone="error" title="This list could not be loaded">
            {error}
          </InlineAlert>
        </div>
      ) : isEmpty ? (
        <p className="px-5 py-8 text-center text-sm text-slate-500">{empty}</p>
      ) : (
        children
      )}
    </Card>
  );
}

export function DonationLeaderboard({ rows = [], scrollable = false }) {
  const { scrollRef, overflowing } = useHorizontalOverflow();

  if (!rows.length) {
    return (
      <p className="px-5 py-8 text-center text-sm text-slate-500">
        No public donations to show yet.
      </p>
    );
  }

  return (
    <div>
      <TableScrollHint show={overflowing}>
        Swipe or scroll left or right to see all columns
      </TableScrollHint>
      <div
        ref={scrollRef}
        className={`overflow-x-auto thin-scrollbar ${
          scrollable ? "max-h-[60vh] overflow-y-auto" : ""
        }`}
        role="region"
        aria-label="Public donations leaderboard"
        tabIndex={0}
      >
        <table className="w-full min-w-[560px] text-left text-xs">
        <thead className="sticky top-0 bg-slate-50 text-[10px] tracking-wider text-slate-400">
          <tr>
            <th className="px-4 py-2.5">Name</th>
            <th className="px-4 py-2.5">Message</th>
            <th className="px-4 py-2.5 text-right">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row, index) => (
            <tr key={`${row.name}-${index}`} className="align-top">
              <td className="px-4 py-3">
                <p className="break-words font-bold text-slate-800 [overflow-wrap:anywhere]">
                  {row.name || "Anonymous"}
                </p>
              </td>
              <td className="max-w-[320px] px-4 py-3 text-slate-600">
                <p
                  className="line-clamp-2 break-words [overflow-wrap:anywhere]"
                  title={
                    row.message && row.message !== "No message"
                      ? row.message
                      : undefined
                  }
                >
                  {row.message || "No message"}
                </p>
              </td>
              <td className="px-4 py-3 text-right font-bold tabular-nums text-slate-800">
                {formatCurrency(Number(row.amount ?? 0))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}

export function ContributionLeaderboard({ rows = [], scrollable = false }) {
  const { scrollRef, overflowing } = useHorizontalOverflow();

  if (!rows.length) {
    return (
      <p className="px-5 py-8 text-center text-sm text-slate-500">
        No community contributions to show yet.
      </p>
    );
  }

  return (
    <div>
      <TableScrollHint show={overflowing}>
        Swipe or scroll left or right to see all columns
      </TableScrollHint>
      <div
        ref={scrollRef}
        className={`overflow-x-auto thin-scrollbar ${
          scrollable ? "max-h-[60vh] overflow-y-auto" : ""
        }`}
        role="region"
        aria-label="Community contributors leaderboard"
        tabIndex={0}
      >
        <table className="w-full min-w-[560px] text-left text-xs">
        <thead className="sticky top-0 bg-slate-50 text-[10px] tracking-wider text-slate-400">
          <tr>
            <th className="px-4 py-2.5">Member</th>
            <th className="px-4 py-2.5">What they shared</th>
            <th className="px-4 py-2.5 text-right">Contribution score</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row, index) => (
            <tr key={`${row.username}-${index}`} className="align-top">
              <td className="px-4 py-3">
                <p
                  className="max-w-[190px] truncate font-bold text-slate-800"
                  title={row.username}
                >
                  {row.username || "Contributor"}
                </p>
              </td>
              <td className="max-w-[360px] px-4 py-3 text-slate-600">
                <p
                  className="line-clamp-2 break-words [overflow-wrap:anywhere]"
                  title={row.contributions || undefined}
                >
                  {row.contributions || "Community contribution"}
                </p>
              </td>
              <td className="px-4 py-3 text-right font-bold tabular-nums text-slate-800">
                {formatInteger(row.contributionAmount ?? 1)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}

export function MessageLeaderboard({
  rows = [],
  signedIn = false,
  checkingAuth = false,
}) {
  if (!rows.length) {
    return (
      <p className="px-5 py-8 text-center text-sm text-slate-500">
        No notes from the community yet.
        {!checkingAuth &&
          (signedIn
            ? " Open the Share info tab to add one."
            : " Sign in to share one from the Share info tab.")}
      </p>
    );
  }

  return (
    <div className="divide-y divide-slate-100">
      {rows.map((row, index) => (
        <article key={row.id ?? index} className="px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="break-words text-sm font-bold text-slate-900 [overflow-wrap:anywhere]">
                {row.author}
              </p>
              {row.username && row.username !== row.author && (
                <p className="break-words text-[10px] text-slate-400 [overflow-wrap:anywhere]">
                  @{row.username}
                </p>
              )}
            </div>
            <p className="shrink-0 text-[10px] text-slate-400">
              {formatDateTime(row.createdAt)}
            </p>
          </div>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600 [overflow-wrap:anywhere]">
            {row.message}
          </p>
        </article>
      ))}
    </div>
  );
}
