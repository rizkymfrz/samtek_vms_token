"use client";
import { CalendarClockIcon } from "lucide-react";
import { useId } from "react";
import { Controller, type UseFormReturn, useWatch } from "react-hook-form";
import { MultiSelect } from "@/components/shared/multi-select";
import { TimePicker } from "@/components/shared/time-picker";
import { ToggleCard } from "@/components/shared/toggle-card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ALARM_KIND_LABEL, alarmKindLabel } from "@/config/display-labels";
import type { ParamSpec } from "@/features/edge-status";
import { MAX_COOLDOWN_SECONDS, SPEAKER_DAYS } from "@/lib/api/speaker-rule";
import { labelOptions } from "./search-index-fields";
import type { DetailDraft } from "../lib/detail-draft";

type Prefix = "speakerRule" | "actionRule";

const DAY_LABEL: Record<(typeof SPEAKER_DAYS)[number], string> = {
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
  sun: "Sun",
};

export const RuleNumberField = ({
  form,
  name,
  label,
  min,
  max,
  error,
  id,
}: {
  form: UseFormReturn<DetailDraft>;
  name:
    | "speakerRule.repeatCount"
    | "speakerRule.maxDurationSeconds"
    | `${Prefix}.cooldownSeconds`;
  label: string;
  min: number;
  max: number;
  error?: string;
  id: string;
}) => (
  <Field data-invalid={!!error}>
    <FieldLabel htmlFor={id}>{label}</FieldLabel>
    <Controller
      control={form.control}
      name={name}
      render={({ field }) => (
        <Input
          id={id}
          type="number"
          min={min}
          max={max}
          value={Number.isNaN(field.value) ? "" : String(field.value)}
          aria-invalid={!!error}
          onChange={(event) => field.onChange(event.target.valueAsNumber)}
        />
      )}
    />
    {error && <FieldError>{error}</FieldError>}
  </Field>
);

export const RuleTriggerFields = ({
  form,
  prefix,
  specs,
  scheduleLabel,
  scheduleDescription,
}: {
  form: UseFormReturn<DetailDraft>;
  prefix: Prefix;
  specs: ParamSpec[];
  scheduleLabel: string;
  scheduleDescription: string;
}) => {
  const formId = useId();
  const { control } = form;
  const rule = useWatch({ control, name: prefix });
  const params = useWatch({ control, name: "analyticParams" });
  const errors = form.formState.errors[prefix];
  const kindOptions = [
    ...new Set([...Object.keys(ALARM_KIND_LABEL), ...rule.kinds]),
  ];
  const labels = [...new Set([...labelOptions(specs, params), ...rule.labels])];
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field data-invalid={!!errors?.kinds} className="min-w-0">
          <FieldLabel>Alarm types</FieldLabel>
          <Controller
            control={control}
            name={`${prefix}.kinds`}
            render={({ field }) => (
              <MultiSelect
                options={kindOptions}
                format={(kind) => alarmKindLabel(kind)}
                value={field.value}
                onChange={field.onChange}
                placeholder="Add alarm type…"
              />
            )}
          />
          {errors?.kinds && <FieldError>{errors.kinds.message}</FieldError>}
        </Field>
        <Field className="min-w-0">
          <FieldLabel>Labels</FieldLabel>
          <Controller
            control={control}
            name={`${prefix}.labels`}
            render={({ field }) => (
              <MultiSelect
                options={labels}
                value={field.value}
                onChange={field.onChange}
                placeholder="Add label…"
              />
            )}
          />
        </Field>
      </div>
      <RuleNumberField
        form={form}
        id={`${formId}-cooldown`}
        name={`${prefix}.cooldownSeconds`}
        label="Cooldown (seconds)"
        min={0}
        max={MAX_COOLDOWN_SECONDS}
        error={errors?.cooldownSeconds?.message}
      />
      <Controller
        control={control}
        name={`${prefix}.hasSchedule`}
        render={({ field }) => (
          <ToggleCard
            id={`${formId}-schedule`}
            icon={<CalendarClockIcon />}
            label={scheduleLabel}
            description={scheduleDescription}
            checked={field.value}
            onCheckedChange={field.onChange}
          />
        )}
      />
      {rule.hasSchedule && (
        <>
          <Field data-invalid={!!errors?.days}>
            <FieldLabel>Days</FieldLabel>
            <Controller
              control={control}
              name={`${prefix}.days`}
              render={({ field }) => (
                <MultiSelect
                  options={[...SPEAKER_DAYS]}
                  format={(day) =>
                    DAY_LABEL[day as (typeof SPEAKER_DAYS)[number]]
                  }
                  value={field.value}
                  onChange={(days) =>
                    field.onChange(
                      SPEAKER_DAYS.filter((day) => days.includes(day)),
                    )
                  }
                  placeholder="Add day…"
                />
              )}
            />
            {errors?.days && <FieldError>{errors.days.message}</FieldError>}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={!!errors?.start}>
              <FieldLabel>From</FieldLabel>
              <Controller
                control={control}
                name={`${prefix}.start`}
                render={({ field }) => (
                  <TimePicker
                    label="From"
                    hasSeconds={false}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
              {errors?.start && <FieldError>{errors.start.message}</FieldError>}
            </Field>
            <Field data-invalid={!!errors?.end}>
              <FieldLabel>Until</FieldLabel>
              <Controller
                control={control}
                name={`${prefix}.end`}
                render={({ field }) => (
                  <TimePicker
                    label="Until"
                    hasSeconds={false}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
              {errors?.end && <FieldError>{errors.end.message}</FieldError>}
            </Field>
          </div>
          <Field data-invalid={!!errors?.timezone}>
            <FieldLabel htmlFor={`${formId}-timezone`}>Time zone</FieldLabel>
            <Input
              id={`${formId}-timezone`}
              autoComplete="off"
              placeholder="e.g. Asia/Jakarta"
              aria-invalid={!!errors?.timezone}
              {...form.register(`${prefix}.timezone`)}
            />
            {errors?.timezone && (
              <FieldError>{errors.timezone.message}</FieldError>
            )}
          </Field>
        </>
      )}
    </>
  );
};
