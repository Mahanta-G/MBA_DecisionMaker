import { formatCount, getMilestoneView } from "@/utils/milestones";

export default function MilestoneProgressBar({ totalUsers = 0 }) {
  const view = getMilestoneView(totalUsers);

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" aria-label="Community milestone progress">
      {view.tiers.map((tier) => (
        <div key={tier.target}>
          <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
            <span className={tier.unlocked ? "text-emerald-700" : "text-slate-500"}>
              {formatCount(tier.target)} users
            </span>
            <span className={tier.unlocked ? "text-emerald-700" : "text-slate-400"}>
              {tier.unlocked ? "Unlocked" : `${Math.floor(tier.progress)}%`}
            </span>
          </div>
          <div
            className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-label={`${formatCount(tier.target)} user milestone`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(tier.progress)}
          >
            <div
              className={`h-full rounded-full transition-all ${
                tier.unlocked ? "bg-emerald-500" : "bg-indigo-500"
              }`}
              style={{ width: `${tier.progress}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
