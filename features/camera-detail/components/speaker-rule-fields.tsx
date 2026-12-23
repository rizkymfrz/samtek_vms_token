"use client";
import { useMutation } from "@tanstack/react-query";
import { PlayIcon, Volume2Icon } from "lucide-react";
import { useId } from "react";
import { Controller, type UseFormReturn, useWatch } from "react-hook-form";
import { MultiSelect } from "@/components/shared/multi-select";
import { Pick } from "@/components/shared/pick";
import { ToggleCard } from "@/components/shared/toggle-card";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { type ParamSpec, useServerOnline } from "@/features/edge-status";
import {
  testSpeakerRule,
  useEdgeSpeakers,
  useSpeakerAudio,
} from "@/features/speakers";
import { MAX_DURATION_SECONDS, MAX_REPEAT_COUNT } from "@/lib/api/speaker-rule";
import { messageOf } from "@/lib/axios/browser-client";
import { RuleNumberField, RuleTriggerFields } from "./rule-trigger-fields";
import type { DetailDraft } from "../lib/detail-draft";
import type { CameraDetail } from "../types";

const NO_AUDIO = "none";

export const SpeakerRuleFields = ({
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
  const rule = useWatch({ control, name: "speakerRule" });
  const serverOnline = useServerOnline();
  const speakers = useEdgeSpeakers(detail.edgeServerId);
  const audio = useSpeakerAudio();
  const test = useMutation({
    mutationFn: () => testSpeakerRule(detail.edgeServerId, detail.id),
    onSuccess: (calls) => {
      const played = calls.filter((call) => call.status === "success").length;
      const failed = calls.find((call) => call.status !== "success");
      toast.add({
        title:
          played === calls.length
            ? `The rule played on ${played} ${played === 1 ? "speaker" : "speakers"}`
            : `The rule played on ${played} of ${calls.length} speakers`,
        description: failed?.reason ?? failed?.status,
        type: played === calls.length ? "success" : "warning",
      });
    },
    onError: (error) =>
      toast.add({
        title: "Failed to test the rule",
        description: messageOf(error),
        type: "error",
      }),
  });
  if (detail.speakerRule === undefined) return null;
  const errors = form.formState.errors.speakerRule;
  const files = (audio.data?.audios ?? []).filter(
    (item) => item.edgeId === detail.edgeServerId,
  );
  const audioItems = [
    { value: NO_AUDIO, label: "Select an audio file" },
    ...files.map((item) => ({ value: item.id, label: item.name })),
  ];
  if (rule.audioId && !files.some((item) => item.id === rule.audioId)) {
    audioItems.push({
      value: rule.audioId,
      label: audio.isPending ? "Loading…" : `Unknown file (ID ${rule.audioId})`,
    });
  }
  const speakerById = new Map(
    (speakers.data ?? []).map((item) => [item.id, item]),
  );
  const applyError =
    detail.applyError?.field?.startsWith("speaker_rule") === true
      ? detail.applyError.message
      : null;
  const canTest =
    detail.speakerRule !== null &&
    !form.formState.dirtyFields.speakerRule &&
    serverOnline(
      { id: detail.edgeServerId, isActive: detail.isServerActive },
      detail.isServerOnline,
    ) &&
    !test.isPending;
  return (
    <div className="flex flex-col gap-4">
      <Controller
        control={control}
        name="speakerRule.isOn"
        render={({ field }) => (
          <ToggleCard
            id={`${formId}-speaker`}
            icon={<Volume2Icon />}
            label="Speaker"
            description="Play an audio file on the speakers of this edge server when an alarm matches."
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
          <div className="flex flex-col gap-4 sm:flex-row">
            <Field
              data-invalid={!!errors?.speakerIds}
              className="min-w-0 flex-1"
            >
              <FieldLabel>Speakers</FieldLabel>
              {speakers.isError ? (
                <span className="text-xs text-muted-foreground">
                  You do not have permission to view speakers.
                </span>
              ) : (speakers.data ?? []).length === 0 ? (
                <span className="text-xs text-muted-foreground">
                  {speakers.isPending
                    ? "Loading speakers…"
                    : "This edge server has no speakers. Add one on the Speakers page."}
                </span>
              ) : (
                <Controller
                  control={control}
                  name="speakerRule.speakerIds"
                  render={({ field }) => (
                    <MultiSelect
                      options={(speakers.data ?? []).map((item) => item.id)}
                      format={(id) => {
                        const speaker = speakerById.get(id);
                        if (!speaker) return id;
                        return speaker.isEnabled
                          ? speaker.name
                          : `${speaker.name} (disabled)`;
                      }}
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Add speaker…"
                    />
                  )}
                />
              )}
              {errors?.speakerIds && (
                <FieldError>{errors.speakerIds.message}</FieldError>
              )}
            </Field>
            <Field data-invalid={!!errors?.audioId} className="min-w-0 flex-1">
              <FieldLabel>Audio file</FieldLabel>
              <Controller
                control={control}
                name="speakerRule.audioId"
                render={({ field }) => (
                  <Pick
                    label="Audio file"
                    items={audioItems}
                    value={field.value || NO_AUDIO}
                    onChange={(value) =>
                      field.onChange(value === NO_AUDIO ? "" : value)
                    }
                    className="w-full"
                  />
                )}
              />
              {errors?.audioId ? (
                <FieldError>{errors.audioId.message}</FieldError>
              ) : (
                files.length === 0 &&
                !audio.isPending && (
                  <span className="text-xs text-muted-foreground">
                    Upload an audio file on the Speakers page first.
                  </span>
                )
              )}
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <RuleNumberField
              form={form}
              id={`${formId}-repeat`}
              name="speakerRule.repeatCount"
              label="Repeat"
              min={1}
              max={MAX_REPEAT_COUNT}
              error={errors?.repeatCount?.message}
            />
            <RuleNumberField
              form={form}
              id={`${formId}-duration`}
              name="speakerRule.maxDurationSeconds"
              label="Maximum duration (seconds)"
              min={1}
              max={MAX_DURATION_SECONDS}
              error={errors?.maxDurationSeconds?.message}
            />
          </div>
          <RuleTriggerFields
            form={form}
            prefix="speakerRule"
            specs={specs}
            scheduleLabel="Only play on a schedule"
            scheduleDescription="Play only on the chosen days and times."
          />
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            disabled={!canTest}
            onClick={() => test.mutate()}
          >
            <PlayIcon />
            {test.isPending ? "Playing…" : "Test rule"}
          </Button>
        </>
      )}
    </div>
  );
};
