import { formatNumber, toFiniteNumber } from "@/utils/format";

export default function TargetSectionalsCell({ prediction }) {
  const sectionals = prediction?.targetSectionals;
  const rows = sectionals
    ? [
        ["VARC", sectionals.varc],
        ["DILR", sectionals.dilr],
        ["QA", sectionals.qa],
      ].filter(([, value]) => toFiniteNumber(value) !== null)
    : [];

  if (!rows.length) return <span className="text-slate-400">N/A</span>;

  return (
    <div className="space-y-0.5">
      {rows.map(([label, value]) => (
        <p key={label} className="text-[11px] text-slate-600">
          <span className="font-semibold text-slate-500">{label}</span>{" "}
          <span className="font-bold tabular-nums text-slate-800">
            {formatNumber(value, 2)}
          </span>
        </p>
      ))}
    </div>
  );
}
