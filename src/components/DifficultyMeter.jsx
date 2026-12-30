const METER_SEGMENTS = [
  "bg-emerald-500",
  "bg-emerald-400",
  "bg-amber-500",
  "bg-orange-500",
  "bg-rose-500",
];

const ACTUAL_DIFFICULTY = {
  Toddler: { level: 1, label: "Toddler", textClass: "text-emerald-700" },
  Easy: { level: 2, label: "Easy", textClass: "text-emerald-700" },
  Normal: { level: 3, label: "Normal", textClass: "text-amber-700" },
  Hard: { level: 4, label: "Hard", textClass: "text-orange-700" },
  Hell: { level: 5, label: "Hell", textClass: "text-rose-700" },
  Unreachable: { level: 5, label: "Unreachable", textClass: "text-rose-700" },
};

const TARGET_DIFFICULTY = {
  "Very Easy": { level: 1, label: "Very Easy", textClass: "text-emerald-700" },
  Easy: { level: 2, label: "Easy", textClass: "text-emerald-700" },
  Moderate: { level: 3, label: "Moderate", textClass: "text-amber-700" },
  Hard: { level: 4, label: "Hard", textClass: "text-orange-700" },
  "Stretch/High target": {
    level: 5,
    label: "Stretch/High target",
    textClass: "text-rose-700",
  },
  Impossible: { level: 5, label: "Impossible", textClass: "text-rose-700" },
};

/**
 * Compact five-step green-to-red difficulty meter.
 * @param {{ difficulty?: string | null, scale?: "actual" | "target", className?: string }} props
 */
export default function DifficultyMeter({
  difficulty = null,
  scale = "actual",
  className = "",
}) {
  const table = scale === "target" ? TARGET_DIFFICULTY : ACTUAL_DIFFICULTY;
  const config = difficulty ? table[difficulty] : null;
  const level = config?.level ?? 0;

  return (
    <span
      className={`inline-flex items-center gap-2 ${className}`}
      title={config ? `Difficulty: ${config.label}` : "Difficulty unavailable"}
    >
      <span className="inline-flex items-end gap-0.5" aria-hidden="true">
        {METER_SEGMENTS.map((color, index) => {
          const step = index + 1;
          const filled = step <= level;
          const active = step === level;
          return (
            <span
              key={color}
              className={`w-1.5 rounded-full ${color} ${
                active ? "h-3.5" : "h-2.5"
              } ${filled ? "opacity-100" : "opacity-25"}`}
            />
          );
        })}
      </span>
      <span
        className={`whitespace-nowrap text-[11px] font-bold ${
          config?.textClass ?? "text-slate-500"
        }`}
      >
        {config?.label ?? "N/A"}
      </span>
    </span>
  );
}
