import { Card } from "@/components/ui";
import {
  displayText,
  formatCompactNumber,
  formatNumber,
  toFiniteNumber,
} from "@/utils/format";

function formatJoinedValues(values) {
  if (values.every((value) => toFiniteNumber(value) === null)) return "N/A";
  return values.map((value) => formatCompactNumber(value)).join(" / ");
}

export function getProfileSummaryItems(profile, isTarget) {
  const source = profile ?? {};
  const overallPercentile =
    toFiniteNumber(source.cat_overall) ?? toFiniteNumber(source.cat_percentile);
  const academics = formatJoinedValues([
    source.class_10_percentage,
    source.class_12_percentage,
    source.graduation_percentage,
  ]);
  const sectionals = formatJoinedValues([
    source.varc_percentile,
    source.dilr_percentile,
    source.qa_percentile,
  ]);
  const workEx = toFiniteNumber(source.work_ex_months) ?? 0;
  const workValue = `${formatNumber(workEx, 0)} months`;
  const category = displayText(source.category, "GEN");
  const gender =
    source.gender === "Non_Male"
      ? "Non-male"
      : displayText(source.gender, "Male");
  const stream = displayText(source.academic_stream, "Engineering");
  const profileLine = `${category}, ${gender}, ${stream}`;

  if (isTarget) {
    return [
      { label: "Goal", value: "Find CAT score needed", className: "col-span-3" },
      {
        label: "10th / 12th / Grad",
        value: academics,
        field: "class_10_percentage",
        className: "col-span-2",
      },
      { label: "Work experience", value: workValue, field: "work_ex_months" },
      {
        label: "Profile",
        value: profileLine,
        field: "category",
        className: "col-span-3",
      },
    ];
  }

  return [
    {
      label: "CAT percentile",
      value:
        overallPercentile === null
          ? "N/A"
          : formatCompactNumber(overallPercentile),
      field: "cat_overall",
    },
    {
      label: "VARC / DILR / QA",
      value: sectionals,
      field: "varc_percentile",
    },
    {
      label: "10th / 12th / Grad",
      value: academics,
      field: "class_10_percentage",
    },
    { label: "Work experience", value: workValue, field: "work_ex_months" },
    {
      label: "Profile",
      value: profileLine,
      field: "category",
      className: "col-span-2",
    },
  ];
}

function SummaryItem({ label, value, field, className = "", onClick }) {
  if (onClick && field) {
    return (
      <button
        type="button"
        onClick={() => onClick(field)}
        className={`group min-h-11 min-w-0 rounded-xl text-left outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)] ${className}`}
      >
        <span className="block text-[11px] font-medium leading-4 text-slate-500">
          {label}
        </span>
        <span className="mt-0.5 block break-words text-[13px] font-bold leading-5 tabular-nums text-slate-950 underline decoration-transparent decoration-2 underline-offset-4 transition group-hover:text-indigo-800 group-hover:decoration-indigo-300 sm:text-sm">
          {value}
        </span>
      </button>
    );
  }
  return (
    <div className={`min-w-0 ${className}`}>
      <dt className="text-[11px] font-medium leading-4 text-slate-500">
        {label}
      </dt>
      <dd className="mt-0.5 break-words text-[13px] font-bold leading-5 tabular-nums text-slate-950 sm:text-sm">
        {value}
      </dd>
    </div>
  );
}

/**
 * @param {object} props
 * @param {{ label: string; value: string; field?: string; className?: string }[]} props.items
 * @param {boolean} props.isEditing
 * @param {() => void} props.onToggleMobile
 * @param {() => void} props.onFocusForm
 * @param {((field?: string) => void) | null} [props.onItemClick]
 * @param {boolean} [props.singleToggle]
 */
export default function ProfileSummaryCard({
  items,
  isEditing,
  onToggleMobile,
  onFocusForm,
  onItemClick = null,
  singleToggle = false,
}) {
  const buttonBase =
    "min-h-11 w-full items-center justify-center rounded-xl border border-indigo-300 bg-white px-4 py-2.5 text-sm font-bold text-indigo-700 transition hover:border-indigo-400 hover:bg-indigo-50";
  const ItemContainer = onItemClick ? "div" : "dl";
  return (
    <Card className="p-5 sm:p-6">
      <ItemContainer className="grid grid-cols-[0.95fr_1.15fr_1fr] gap-x-2.5 gap-y-4 sm:gap-x-3">
        {items.map((item) => (
          <SummaryItem
            key={item.label}
            {...item}
            onClick={onItemClick}
          />
        ))}
      </ItemContainer>
      {singleToggle ? (
        <button
          type="button"
          onClick={onToggleMobile}
          aria-controls="profile-details"
          aria-expanded={isEditing}
          className={`${buttonBase} mt-5 inline-flex`}
        >
          {isEditing ? "Close" : "Change my details"}
        </button>
      ) : (
        <>
          <button
            type="button"
            onClick={onToggleMobile}
            aria-controls="profile-details"
            aria-expanded={isEditing}
            className={`${buttonBase} mt-5 inline-flex lg:hidden`}
          >
            {isEditing ? "Close" : "Change my details"}
          </button>
          <button
            type="button"
            onClick={onFocusForm}
            className={`${buttonBase} mt-5 hidden lg:inline-flex`}
          >
            Change my details
          </button>
        </>
      )}
    </Card>
  );
}
