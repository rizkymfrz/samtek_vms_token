"use client";
import { ZapIcon } from "lucide-react";
import { useId } from "react";
import { Controller, type UseFormReturn, useWatch } from "react-hook-form";
import { MultiSelect } from "@/components/shared/multi-select";
import { ToggleCard } from "@/components/shared/toggle-card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { useEdgeActions } from "@/features/actions";
import type { ParamSpec } from "@/features/edge-status";
import { RuleTriggerFields } from "./rule-trigger-fields";
import type { DetailDraft } from "../lib/detail-draft";
import type { CameraDetail } from "../types";

export const ActionRuleFields = ({
  detail,
  form,
  specs,
}: {
  detail: CameraDetail;
  form: UseFormReturn<DetailDraft>;
  specs: ParamSpec[];
}) => {
  const formId = useId();
  const { control } = form;
  const rule = useWatch({ control, name: "actionRule" });
  const actions = useEdgeActions(detail.edgeServerId);
  if (detail.actionRule === undefined) return null;
  const errors = form.formState.errors.actionRule;
  const list = actions.data ?? [];
  const actionById = new Map(list.map((item) => [item.id, item]));
  const applyError =
    detail.applyError?.field?.startsWith("action_rule") === true
      ? detail.applyError.message
      : null;
  return (
    <div className="flex flex-col gap-4">
      <Controller
        control={control}
        name="actionRule.isOn"
        render={({ field }) => (
          <ToggleCard
            id={`${formId}-action`}
            icon={<ZapIcon />}
            label="Action"
            description="Forward the alarms of this camera to actions of this edge server when an alarm matches."
            checked={field.value}
            onCheckedChange={field.onChange}
          />
        )}
      />
      {applyError && (
        <span role="alert" className="text-xs text-destructive">
          {applyError}
        </span>
      )}
      {rule.isOn && (
        <>
          <Field data-invalid={!!errors?.actionIds}>
            <FieldLabel>Actions</FieldLabel>
            {actions.isError ? (
              <span className="text-xs text-muted-foreground">
                You do not have permission to view actions.
              </span>
            ) : list.length === 0 ? (
              <span className="text-xs text-muted-foreground">
                {actions.isPending
                  ? "Loading actions…"
                  : "This edge server has no actions. Add one on the Actions page."}
              </span>
            ) : (
              <Controller
                control={control}
                name="actionRule.actionIds"
                render={({ field }) => (
                  <MultiSelect
                    options={list.map((item) => item.id)}
                    format={(id) => {
                      const action = actionById.get(id);
                      if (!action) return id;
                      return action.isEnabled
                        ? action.name
                        : `${action.name} (disabled)`;
                    }}
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Add action…"
                  />
                )}
              />
            )}
            {errors?.actionIds && (
              <FieldError>{errors.actionIds.message}</FieldError>
            )}
          </Field>
          <RuleTriggerFields
            form={form}
            prefix="actionRule"
            specs={specs}
            scheduleLabel="Only send on a schedule"
            scheduleDescription="Send only on the chosen days and times."
          />
        </>
      )}
    </div>
  );
};
