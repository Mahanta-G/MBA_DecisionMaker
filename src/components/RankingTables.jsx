import { Card, InlineAlert, Skeleton, StatusPill } from "@/components/ui";
import { formatCurrency, formatInteger } from "@/utils/format";
import { formatDateTime } from "@/utils/rankings";

export function LeaderboardCard({
  title,
  description,
  count = 0,
  loading,
  error,
  empty = "No entries to display yet.",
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
        <StatusPill tone="indigo">{formatInteger(count)} ranked</StatusPill>
      </div>
      {loading ? (
        <div className="p-5">
          <Skeleton className="h-40 w-full" />
        </div>
      ) : error ? (
        <div className="p-5">
          <InlineAlert tone="error" title="Leaderboard unavailable">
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
  if (!rows.length) {
    return (
      <p className="px-5 py-8 text-center text-sm text-slate-500">
        No public donations to display yet.
      </p>
    );
  }

  return (
    <div
      className={`overflow-x-auto thin-scrollbar ${
        scrollable ? "max-h-[60vh] overflow-y-auto" : ""
      }`}
    >
      <table className="w-full min-w-[560px] text-left text-xs">
        <thead className="sticky top-0 bg-slate-50 text-[10px] tracking-wider text-slate-400">
          <tr>
            <th className="px-4 py-2.5">User Name</th>
            <th className="px-4 py-2.5">Message</th>
            <th className="px-4 py-2.5 text-right">Donation Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row, index) => (
            <tr key={`${row.name}-${index}`} className="align-top">
              <td className="px-4 py-3">
                <p className="font-bold text-slate-800">{row.name || "Anonymous"}</p>
              </td>
              <td className="max-w-[320px] px-4 py-3 text-slate-600">
                <p
                  className="line-clamp-2"
                  title={row.message && row.message !== "—" ? row.message : undefined}
                >
                  {row.message || "—"}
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
  );
}

export function ContributionLeaderboard({ rows = [], scrollable = false }) {
  if (!rows.length) {
    return (
      <p className="px-5 py-8 text-center text-sm text-slate-500">
        No public contribution rankings yet.
      </p>
    );
  }

  return (
    <div
      className={`overflow-x-auto thin-scrollbar ${
        scrollable ? "max-h-[60vh] overflow-y-auto" : ""
      }`}
    >
      <table className="w-full min-w-[560px] text-left text-xs">
        <thead className="sticky top-0 bg-slate-50 text-[10px] tracking-wider text-slate-400">
          <tr>
            <th className="px-4 py-2.5">Username</th>
            <th className="px-4 py-2.5">Contributions</th>
            <th className="px-4 py-2.5 text-right">Contribution Amounts</th>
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
                  className="line-clamp-2"
                  title={row.contributions || undefined}
                >
                  {row.contributions || "Community Entry"}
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
  );
}

export function MessageLeaderboard({ rows = [] }) {
  if (!rows.length) {
    return (
      <p className="px-5 py-8 text-center text-sm text-slate-500">
        No community messages yet. Sign in on the Information Board to send one.
      </p>
    );
  }

  return (
    <div className="divide-y divide-slate-100">
      {rows.map((row, index) => (
        <article key={row.id ?? index} className="px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-slate-900">{row.author}</p>
              {row.username && row.username !== row.author && (
                <p className="text-[10px] text-slate-400">@{row.username}</p>
              )}
            </div>
            <p className="text-[10px] text-slate-400">
              {formatDateTime(row.createdAt)}
            </p>
          </div>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
            {row.message}
          </p>
        </article>
      ))}
    </div>
  );
}
