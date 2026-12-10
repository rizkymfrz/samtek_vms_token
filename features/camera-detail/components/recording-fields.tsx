"use client";
import { CircleDotIcon } from "lucide-react";
import { useId } from "react";
import { Controller, type UseFormReturn, useWatch } from "react-hook-form";
import { StatusDot } from "@/components/shared/status-dot";
import { ToggleCard } from "@/components/shared/toggle-card";
import { mqttConfig } from "@/config/mqtt";
import { LOCAL_TARGET, RecordingTarget } from "@/features/cameras";
import {
  type EdgeRecording,
  useEdgeRecording,
  useRecordingDevice,
} from "@/features/edge-status";
import type { DetailDraft } from "../lib/detail-draft";
import { remoteLine } from "../lib/remote-status";
import type { CameraDetail } from "../types";

const hint = (isNvr: boolean, recording: EdgeRecording, isLive: boolean) => {
  if (isNvr) return "Record this camera on an NVR of this edge server.";
  const base = "Record this camera on the edge server.";
  if (!isLive) return base;
  if (!recording.isAvailable)
    return `${base} Recording is not available on this edge server.`;
  return recording.retentionDays === null
    ? base
    : `${base} Kept for ${recording.retentionDays} ${recording.retentionDays === 1 ? "day" : "days"}.`;
};

export const RecordingFields = ({
  detail,
  form,
}: {
  detail: CameraDetail;
  form: UseFormReturn<DetailDraft>;
}) => {
  const formId = useId();
  const { control } = form;
  const isOn = useWatch({ control, name: "isRecordingEnabled" });
  const recording = useWatch({ control, name: "recording" });
  const edgeRecording = useEdgeRecording(detail.edgeServerId);
  const canChoose = detail.recordingRemote !== undefined;
  const device = useRecordingDevice(detail.edgeServerId, detail.id);
  const line =
    recording.destination !== LOCAL_TARGET &&
    detail.recordingRemote?.nvrId === recording.destination
      ? remoteLine(device?.remote ?? null, recording.destination)
      : null;
  const applyError =
    detail.applyError?.field?.startsWith("recording") === true
      ? detail.applyError.message
      : null;
  return (
    <div className="flex flex-col gap-4">
      <Controller
        control={control}
        name="isRecordingEnabled"
        render={({ field }) => (
          <ToggleCard
            id={`${formId}-recording`}
            icon={<CircleDotIcon />}
            label="Recording"
            description={hint(
              canChoose && recording.destination !== LOCAL_TARGET,
              edgeRecording,
              mqttConfig !== null,
            )}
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
      {isOn && canChoose && (
        <Controller
          control={control}
          name="recording"
          render={({ field }) => (
            <RecordingTarget
              edgeServerId={detail.edgeServerId}
              value={field.value}
              error={form.formState.errors.recording?.channel?.message}
              onChange={field.onChange}
            />
          )}
        />
      )}
      {isOn && line && (
        <span className="flex items-center gap-2 text-xs text-muted-foreground">
          <StatusDot status={line.dot} />
          {line.text}
        </span>
      )}
    </div>
  );
};
