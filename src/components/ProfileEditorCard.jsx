import { useEffect, useRef, useState } from "react";
import { Card, InlineAlert } from "@/components/ui";
import PredictionModeSelect from "@/components/PredictionModeSelect";
import { ArrowRightIcon } from "@/components/icons";
import { toFiniteNumber } from "@/utils/format";

const percentileFields = [
  ["cat_overall", "Overall percentile", "Enter CAT Overall Percentile"],
  ["varc_percentile", "VARC percentile", "Enter CAT VARC Percentile"],
  ["dilr_percentile", "DILR percentile", "Enter CAT DILR Percentile"],
  ["qa_percentile", "QA percentile", "Enter CAT QA Percentile"],
];

const markFields = [
  ["overall_marks", "Overall marks", "Enter CAT Overall Marks"],
  ["varc_marks", "VARC marks", "Enter CAT VARC Marks"],
  ["dilr_marks", "DILR marks", "Enter CAT DILR Marks"],
  ["qa_marks", "QA marks", "Enter CAT QA Marks"],
];

const academicFields = [
  ["class_10_percentage", "Class 10 %", "Enter Class 10 Percentage"],
  ["class_12_percentage", "Class 12 %", "Enter Class 12 Percentage"],
  ["graduation_percentage", "Graduation %", "Enter Graduation Percentage"],
];

const flagFields = [
  ["has_masters", "Masters degree"],
  ["is_ini", "Institute of national importance"],
  ["has_diversity_leadership", "Diversity leadership"],
  ["has_prof_qualification", "Professional qualification"],
  ["is_non_engg", "Non-engineering background"],
];

function inputTextFromValue(value) {
  return value === null || value === undefined || value === "" ? "" : String(value);
}

function InputField({
  field,
  label,
  value,
  onChange,
  placeholder = "-",
  type = "number",
  min = "0",
  step = "any",
  ariaLabel,
}) {
  const [draft, setDraft] = useState(() => inputTextFromValue(value));
  const editingRef = useRef(false);

  useEffect(() => {
    if (!editingRef.current) setDraft(inputTextFromValue(value));
  }, [value]);

  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <input
        type={type}
        min={min}
        step={step}
        data-profile-field={field}
        aria-label={ariaLabel ?? `Enter ${label}`}
        value={draft}
        onFocus={() => {
          editingRef.current = true;
        }}
        onChange={(event) => {
          const next = event.target.value;
          setDraft(next);
          onChange(next);
        }}
        onBlur={(event) => {
          editingRef.current = false;
          const parsed = toFiniteNumber(event.target.value);
          setDraft(parsed === null ? "" : String(parsed));
        }}
        placeholder={placeholder}
        className="field mt-1.5"
      />
    </label>
  );
}

function SelectField({ field, label, value, options, onChange }) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <select
        data-profile-field={field}
        aria-label={`Select ${label}`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="field mt-1.5"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option === "Non_Male" ? "Non-male / female" : option}
          </option>
        ))}
      </select>
    </label>
  );
}

function FlagPills({ label, active, onChange }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
      <span className="pr-2 text-[11px] font-semibold leading-4 text-slate-600">
        {label}
      </span>
      <div
        className="flex shrink-0 rounded-lg bg-slate-100 p-0.5"
        role="group"
        aria-label={label}
      >
        <button
          type="button"
          aria-pressed={active}
          aria-label={`${label}: Yes`}
          onClick={() => onChange(1)}
          className={`inline-flex min-h-8 min-w-11 items-center justify-center rounded-md px-3 py-1.5 text-[10px] font-bold ${
            active
              ? "bg-slate-900 text-white shadow-sm"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Yes
        </button>
        <button
          type="button"
          aria-pressed={!active}
          aria-label={`${label}: No`}
          onClick={() => onChange(0)}
          className={`inline-flex min-h-8 min-w-11 items-center justify-center rounded-md px-3 py-1.5 text-[10px] font-bold ${
            !active
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          No
        </button>
      </div>
    </div>
  );
}

export default function ProfileEditorCard({
  profile,
  mode,
  onChangeMode,
  updateProfile,
  updateNumber,
  onSubmit,
  submitLabel = null,
  submitDisabled = false,
  showModeSelect = true,
  showSetupPrompt = false,
  validation = "",
  profileError = "",
  className = "",
}) {
  const isTarget = mode === "target";
  const hasTargetProfileSignals =
    ["class_10_percentage", "class_12_percentage", "graduation_percentage"].some(
      (field) => toFiniteNumber(profile?.[field]) !== null,
    ) || (toFiniteNumber(profile?.work_ex_months) ?? 0) > 0;
  const defaultSubmitLabel = isTarget
    ? "Find my target scores"
    : "See my top 10 colleges";

  return (
    <Card className={`overflow-hidden ${className}`}>
      <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
        <h2 className="text-xl font-black tracking-[-0.025em] text-slate-950">
          Tell us about yourself
        </h2>
        <p className="mt-1.5 text-xs leading-5 text-slate-500">
          Your details save on this device automatically and sync when you sign in.
        </p>
        {showSetupPrompt && (
          <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[11px] leading-5 text-emerald-900">
            <strong className="font-bold">Welcome to CAT Helper.</strong> Add your
            CAT scores and academic details here. They will save to your account
            so you can use them next time.
          </div>
        )}
      </div>

      <div className="space-y-6 px-5 py-5 sm:px-6">
        {showModeSelect && (
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3">
            <PredictionModeSelect value={mode} onChange={onChangeMode} />
          </div>
        )}
        <section>
          <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            The basics
          </h3>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <SelectField
              field="category"
              label="Category"
              value={String(profile.category ?? "GEN")}
              options={["GEN", "OBC", "EWS", "SC", "ST"]}
              onChange={(value) => updateProfile({ category: value })}
            />
            <SelectField
              field="is_pwd"
              label="Specially abled"
              value={profile.is_pwd === 1 ? "Yes" : "No"}
              options={["No", "Yes"]}
              onChange={(value) =>
                updateProfile({ is_pwd: value === "Yes" ? 1 : 0 })
              }
            />
            <SelectField
              field="gender"
              label="Gender"
              value={String(profile.gender ?? "Male")}
              options={["Male", "Non_Male"]}
              onChange={(value) => updateProfile({ gender: value })}
            />
            <SelectField
              field="academic_stream"
              label="Graduation degree"
              value={String(profile.academic_stream ?? "Engineering")}
              options={[
                "Engineering",
                "MBBS",
                "Design/Architecture",
                "Commerce",
                "Arts",
                "Science",
                "Other",
              ]}
              onChange={(value) => updateProfile({ academic_stream: value })}
            />
            <SelectField
              field="professional_qualification"
              label="Professional qualification"
              value={String(profile.professional_qualification ?? "None")}
              options={[
                "None",
                "CA",
                "CFA",
                "CS",
                "ICWA",
                "FRM",
                "Professional Certificate",
                "Other",
              ]}
              onChange={(value) =>
                updateProfile({
                  professional_qualification: value,
                  has_prof_qualification: value === "None" ? 0 : 1,
                })
              }
            />
          </div>
        </section>

        {!isTarget && (
          <>
            <section>
              <div className="flex items-center justify-between">
                <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                  CAT percentiles
                </h3>
                <span className="text-[10px] font-semibold text-indigo-600">
                  If you have them
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {percentileFields.map(([field, label, ariaLabel]) => (
                  <InputField
                    key={field}
                    field={field}
                    label={label}
                    ariaLabel={ariaLabel}
                    value={profile[field]}
                    onChange={(value) => updateNumber(field, value)}
                  />
                ))}
              </div>
            </section>

            <section>
              <div className="flex items-center justify-between">
                <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                  CAT marks
                </h3>
                <span className="text-[10px] font-semibold text-indigo-600">
                  Out of 204
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {markFields.map(([field, label, ariaLabel]) => (
                  <InputField
                    key={field}
                    field={field}
                    label={label}
                    ariaLabel={ariaLabel}
                    value={profile[field]}
                    onChange={(value) => updateNumber(field, value)}
                  />
                ))}
              </div>
              <p className="mt-2 text-[11px] leading-5 text-slate-500">
                Some colleges use your raw CAT marks instead of percentile.
                Section marks also matter where VARC, DILR, and QA are checked
                separately.
              </p>
            </section>
          </>
        )}

        <section>
          <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            School &amp; college marks
          </h3>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {academicFields.map(([field, label, ariaLabel]) => (
              <InputField
                key={field}
                field={field}
                label={label}
                ariaLabel={ariaLabel}
                value={profile[field]}
                onChange={(value) => updateNumber(field, value)}
              />
            ))}
          </div>
          {profile.has_masters === 1 && (
            <div className="mt-3">
              <InputField
                field="masters_percentage"
                label="Master's %"
                ariaLabel="Enter Master's Percentage"
                value={profile.masters_percentage}
                onChange={(value) => updateNumber("masters_percentage", value)}
              />
            </div>
          )}
        </section>

        <section>
          <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Work experience
          </h3>
          <div className="mt-3">
            <InputField
              field="work_ex_months"
              label="Months completed"
              ariaLabel="Enter Months of Work Experience"
              value={profile.work_ex_months}
              onChange={(value) => updateNumber("work_ex_months", value)}
              placeholder="0"
            />
          </div>
          <p className="mt-2 text-[11px] leading-5 text-slate-500">
            Many colleges give points for full-time work experience. The score
            usually rises until about 24 months and then lowers after 36 months.
          </p>
        </section>

        <section>
          <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Other details that may add points
          </h3>
          <div className="mt-3 space-y-2">
            {flagFields.map(([field, label]) => (
              <FlagPills
                key={field}
                label={label}
                active={profile[field] === 1}
                onChange={(value) => updateProfile({ [field]: value })}
              />
            ))}
          </div>
          <p className="mt-2 text-[11px] leading-5 text-slate-500">
            Choose &ldquo;Yes&rdquo; only where it applies to you. Some colleges
            give extra points for these.
          </p>
        </section>

        {!isTarget && validation && (
          <InlineAlert tone="warning">{validation}</InlineAlert>
        )}
        {isTarget && !hasTargetProfileSignals && (
          <InlineAlert tone="info" title="More details, better estimate">
            You can use this mode without a CAT score. Adding your school marks,
            graduation %, work experience, and other details makes the target
            score more accurate.
          </InlineAlert>
        )}
        {isTarget && validation && (
          <InlineAlert tone="warning">{validation}</InlineAlert>
        )}
        {profileError && (
          <InlineAlert tone="warning" title="Profile not synced">
            {profileError}
          </InlineAlert>
        )}

        <button
          type="button"
          onClick={onSubmit}
          disabled={submitDisabled}
          aria-label={submitLabel ?? defaultSubmitLabel}
          className="btn-primary w-full py-3.5 text-sm"
        >
          {submitLabel ?? defaultSubmitLabel}
          <ArrowRightIcon className="h-4 w-4" />
        </button>
        <p className="-mt-2 text-center text-[10px] leading-4 text-slate-400">
          For guidance only. This is an early calculator and may not be 100%
          accurate, so always check the latest official rules.
        </p>
      </div>
    </Card>
  );
}
