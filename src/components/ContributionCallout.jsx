import Link from "next/link";
import { Card } from "@/components/ui";
import { ArrowRightIcon, SlidersIcon } from "@/components/icons";

const CONTRIBUTION_PATH = "/info-board?tab=submit#submit-data";

export default function ContributionCallout({
  signedIn = false,
  className = "",
}) {
  const href = signedIn
    ? CONTRIBUTION_PATH
    : `/login?next=${encodeURIComponent(CONTRIBUTION_PATH)}`;

  return (
    <Card
      className={`flex flex-col gap-4 border-indigo-100 bg-indigo-50/40 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 ${className}`}
    >
      <div className="flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-indigo-100 bg-white text-[color:var(--ring)]">
          <SlidersIcon className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-black tracking-[-0.01em] text-slate-950">
            Help grow the college database
          </p>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-600">
            Know a correction, a missing detail, or a new college that should be
            in the database? Share what you know so other aspirants get more
            accurate estimates.
          </p>
        </div>
      </div>
      <Link href={href} className="btn-primary shrink-0">
        Add or correct college details
        <ArrowRightIcon className="h-4 w-4" />
      </Link>
    </Card>
  );
}
