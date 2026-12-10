"use client";
import { useId } from "react";
import { Pick } from "@/components/shared/pick";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useEdgeNvrs } from "@/features/nvrs";
import { LOCAL_TARGET, type RecordingDraft } from "../lib/edit-recording";

export const RecordingTarget = ({
  edgeServerId,
  value,
  error,
  onChange,
}: {
  edgeServerId: string;
  value: RecordingDraft;
  error?: string;
  onChange: (next: RecordingDraft) => void;
}) => {
  const id = useId();
  const nvrs = useEdgeNvrs(edgeServerId);
  const isNvr = value.destination !== LOCAL_TARGET;
  const items = [
    { value: LOCAL_TARGET, label: "Edge server" },
    ...(nvrs.data ?? []).map((nvr) => ({
      value: nvr.id,
      label: nvr.isEnabled ? nvr.name : `${nvr.name} (disabled)`,
    })),
  ];
  if (isNvr && !items.some((item) => item.value === value.destination)) {
    items.push({
      value: value.destination,
      label: nvrs.isPending
        ? "Loading…"
        : `Unknown NVR (ID ${value.destination})`,
    });
  }
  return (
    <>
      <Field>
        <FieldLabel>Record to</FieldLabel>
        <Pick
          label="Record to"
          items={items}
          value={value.destination}
          onChange={(destination) =>
            onChange({
              destination,
              channel: destination === LOCAL_TARGET ? "" : value.channel,
            })
          }
          className="w-full"
        />
        {nvrs.isError ? (
          <span className="text-xs text-muted-foreground">
            You do not have permission to view NVRs.
          </span>
        ) : (
          !nvrs.isPending &&
          (nvrs.data ?? []).length === 0 && (
            <span className="text-xs text-muted-foreground">
              This edge server has no NVRs. Add one on the NVRs page.
            </span>
          )
        )}
      </Field>
      {isNvr && (
        <Field data-invalid={!!error}>
          <FieldLabel htmlFor={`${id}-channel`}>Channel (optional)</FieldLabel>
          <Input
            id={`${id}-channel`}
            inputMode="numeric"
            placeholder="e.g. 5"
            value={value.channel}
            onChange={(event) =>
              onChange({ ...value, channel: event.target.value })
            }
            aria-invalid={!!error}
          />
          {error && <FieldError>{error}</FieldError>}
        </Field>
      )}
    </>
  );
};
