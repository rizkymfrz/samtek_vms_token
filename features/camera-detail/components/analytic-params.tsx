"use client";

import { useState } from "react";
import { ToggleRightIcon, UserCheckIcon, UserXIcon } from "lucide-react";
import type { ReactNode } from "react";
import { MultiSelect } from "@/components/shared/multi-select";
import { Pick } from "@/components/shared/pick";
import { TimePicker } from "@/components/shared/time-picker";
import { ToggleCard } from "@/components/shared/toggle-card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import type { ParamSpec } from "@/features/edge-status";
import type { AnalyticParams, ParamValue } from "@/lib/api/analytic-params";
import { paramError, paramLabel, setParam } from "../lib/edit-analytic-params";

const DEFAULT = "__default";
const DEFAULT_DESCRIPTION = "Turn this option on or off.";

const TOGGLE_ICONS: Record<string, ReactNode> = {
  recognized_alarm: <UserCheckIcon />,
  stranger_alarm: <UserXIcon />,
};

const fallbackText = (spec: ParamSpec) =>
  spec.fallback === null ? "" : String(spec.fallback);

const ListControl = ({
  spec,
  value,
  onChange,
}: {
  spec: ParamSpec;
  value: string[];
  onChange: (value: ParamValue | undefined) => void;
}) => {
  if (spec.options.length > 0) {
    return (
      <MultiSelect options={spec.options} value={value} onChange={onChange} />
    );
  }
  return <FreeList value={value} onChange={onChange} />;
};

const parseList = (text: string) =>
  text
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

// Keeps the raw text while typing; parsing on every keystroke would trim the
// spaces and drop the trailing comma, so a phrase like "cat on a shelf" or a
// second item could never be typed.
const FreeList = ({
  value,
  onChange,
}: {
  value: string[];
  onChange: (value: ParamValue | undefined) => void;
}) => {
  const [draft, setDraft] = useState(value.join(", "));
  const current = parseList(draft);
  const inSync =
    current.length === value.length &&
    current.every((item, index) => item === value[index]);
  return (
    <Input
      placeholder="Comma separated"
      value={inSync ? draft : value.join(", ")}
      onChange={(event) => {
        setDraft(event.target.value);
        onChange(parseList(event.target.value));
      }}
    />
  );
};

const Control = ({
  spec,
  id,
  value,
  onChange,
}: {
  spec: ParamSpec;
  id: string;
  value: ParamValue | undefined;
  onChange: (value: ParamValue | undefined) => void;
}) => {
  const isInvalid = paramError(spec, value) !== null;
  switch (spec.kind) {
    case "boolean": {
      return (
        <ToggleCard
          id={id}
          icon={TOGGLE_ICONS[spec.key] ?? <ToggleRightIcon />}
          label={paramLabel(spec)}
          description={spec.description ?? DEFAULT_DESCRIPTION}
          checked={typeof value === "boolean" ? value : spec.fallback === true}
          onCheckedChange={onChange}
        />
      );
    }
    case "range": {
      const current =
        typeof value === "number"
          ? value
          : typeof spec.fallback === "number"
            ? spec.fallback
            : (spec.min ?? 0);
      return (
        <div className="flex items-center gap-4">
          <Slider
            aria-label={paramLabel(spec)}
            min={spec.min ?? 0}
            max={spec.max ?? 100}
            step={1}
            value={[current]}
            onValueChange={(next) =>
              onChange(Array.isArray(next) ? next[0] : next)
            }
          />
          <span className="w-8 text-right text-xs tabular-nums">{current}</span>
        </div>
      );
    }
    case "integer":
    case "number":
      return (
        <Input
          id={id}
          type="number"
          min={spec.min ?? undefined}
          max={spec.max ?? undefined}
          step={spec.kind === "integer" ? 1 : "any"}
          placeholder={fallbackText(spec)}
          aria-invalid={isInvalid}
          value={typeof value === "number" ? value : ""}
          onChange={(event) =>
            onChange(
              event.target.value === ""
                ? undefined
                : Number(event.target.value),
            )
          }
        />
      );
    case "time":
      return (
        <TimePicker
          label={paramLabel(spec)}
          value={typeof value === "string" ? value : fallbackText(spec)}
          onChange={onChange}
        />
      );
    case "choice":
      return (
        <Pick
          label={paramLabel(spec)}
          className="w-full"
          items={[
            {
              value: DEFAULT,
              label:
                spec.fallback === null
                  ? "Default"
                  : `Default (${fallbackText(spec)})`,
            },
            ...spec.options.map((option) => ({ value: option, label: option })),
          ]}
          value={typeof value === "string" ? value : DEFAULT}
          onChange={(next) => onChange(next === DEFAULT ? undefined : next)}
        />
      );
    case "list":
      return (
        <ListControl
          spec={spec}
          value={
            Array.isArray(value)
              ? value
              : Array.isArray(spec.fallback)
                ? spec.fallback
                : []
          }
          onChange={onChange}
        />
      );
    case "date":
    case "datetime":
      return (
        <Input
          id={id}
          type={spec.kind === "date" ? "date" : "datetime-local"}
          value={typeof value === "string" ? value : ""}
          onChange={(event) => onChange(event.target.value || undefined)}
        />
      );
    default:
      return (
        <Input
          id={id}
          placeholder={fallbackText(spec)}
          value={typeof value === "string" ? value : ""}
          onChange={(event) => onChange(event.target.value || undefined)}
        />
      );
  }
};

export const AnalyticParamFields = ({
  specs,
  params,
  idPrefix,
  onChange,
}: {
  specs: ParamSpec[];
  params: AnalyticParams;
  idPrefix: string;
  onChange: (params: AnalyticParams) => void;
}) => {
  return specs.map((spec) => {
    const id = `${idPrefix}-${spec.key}`;
    const error = paramError(spec, params[spec.key]);
    const isInline = spec.kind === "boolean";
    return (
      <Field key={spec.key} data-invalid={error !== null}>
        {!isInline && <FieldLabel htmlFor={id}>{paramLabel(spec)}</FieldLabel>}
        <Control
          spec={spec}
          id={id}
          value={params[spec.key]}
          onChange={(value) => onChange(setParam(params, spec.key, value))}
        />
        {error && <FieldError>{error}</FieldError>}
      </Field>
    );
  });
};
