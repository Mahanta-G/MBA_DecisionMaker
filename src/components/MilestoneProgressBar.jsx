import { formatCount, getMilestoneView } from "@/utils/milestones";

export default function MilestoneProgressBar({ totalUsers = 0 }) {
  const view = getMilestoneView(totalUsers);

  return (
    <div
      className="flex flex-wrap gap-2.5"
      aria-label="Community milestone progress"
    >
      {view.tiers.map((tier) => (
        <div key={tier.target} className="min-w-[5.5rem] flex-1">
          <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
            <span className={tier.unlocked ? "text-emerald-700" : "text-slate-500"}>
              {formatCount(tier.target)}
            </span>
            <span className={tier.unlocked ? "text-emerald-700" : "text-slate-400"}>
              {tier.unlocked ? "Unlocked" : `${Math.floor(tier.progress)}%`}
            </span>
          </div>
          <p className="text-[9px] font-semibold text-slate-400">members</p>
          <div
            className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-label={`${formatCount(tier.target)} member goal`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(tier.progress)}
          >
            <div
              className={`h-full w-full origin-left rounded-full transition-transform ${
                tier.unlocked ? "bg-emerald-500" : "bg-indigo-500"
              }`}
              style={{
                transform: `scaleX(${Math.max(0, Math.min(100, tier.progress)) / 100})`,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
