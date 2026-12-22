"use client";
import { RadioIcon } from "lucide-react";
import { useId } from "react";
import { Controller, type UseFormReturn, useWatch } from "react-hook-form";
import { MultiSelect } from "@/components/shared/multi-select";
import { Pick } from "@/components/shared/pick";
import { StatusDot } from "@/components/shared/status-dot";
import { ToggleCard } from "@/components/shared/toggle-card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { LOCAL_TARGET } from "@/features/cameras";
import { useEdgeCameraEvents, useServerOnline } from "@/features/edge-status";
import {
  MAX_CAMERA_EVENT_PORT,
  MIN_CAMERA_EVENT_PORT,
} from "@/lib/api/camera-events";
import { cameraEventsLine } from "../lib/camera-events-status";
import type { DetailDraft } from "../lib/detail-draft";
import { readsPort } from "../lib/edit-camera-events";
import type { CameraDetail } from "../types";

const CAMERA_TOPICS = [
  "tns1:VideoSource/MotionAlarm",
  "tns1:RuleEngine/CellMotionDetector/Motion",
  "tns1:RuleEngine/TamperDetector/Tamper",
  "tns1:AudioAnalytics/Audio/DetectedSound",
];

const NVR_TOPICS = [
  "tns1:VideoSource/MotionAlarm",
  "tns1:VideoSource/VideoLossAlarm",
  "tns1:RuleEngine/LineDetector/Crossed",
  "tns1:RuleEngine/FieldDetector/ObjectsInside",
  "tns1:RuleEngine/FaceRecognitionDetector/ObjectIsRecognized",
  "tns1:UserAlarm/IVA/HumanShapeDetect",
];

const ORIGINS = [
  { value: "camera", label: "Camera" },
  { value: "nvr", label: "NVR" },
];

const FEEDS = [
  { value: "pull", label: "Event service" },
  { value: "metadata", label: "Stream metadata" },
];

const unique = (items: string[]) => [...new Set(items)];

const unavailableHint = (isOnline: boolean) =>
  isOnline
    ? "This edge server cannot read camera events yet."
    : "Camera events are available when the edge server is online.";

const formatTopic = (topic: string) => topic.replace(/^tns1:/, "");

export const CameraEventsFields = ({
  detail,
  form,
}: {
  detail: CameraDetail;
  form: UseFormReturn<DetailDraft>;
}) => {
  const formId = useId();
  const { control } = form;
  const events = useWatch({ control, name: "cameraEvents" });
  const isRecording = useWatch({ control, name: "isRecordingEnabled" });
  const recording = useWatch({ control, name: "recording" });
  const edgeEvents = useEdgeCameraEvents(detail.edgeServerId);
  const serverOnline = useServerOnline();
  if (detail.cameraEvents === undefined) return null;
  const isOnline = serverOnline(
    { id: detail.edgeServerId, isActive: detail.isServerActive },
    detail.isServerOnline,
  );
  const isSupported = edgeEvents !== null;
  const isOnNvr = isRecording && recording.destination !== LOCAL_TARGET;
  const canChooseOrigin = isOnNvr || events.origin === "nvr";
  const errors = form.formState.errors.cameraEvents;
  const line = cameraEventsLine(edgeEvents?.get(detail.id) ?? null);
  const applyError =
    detail.applyError?.field?.startsWith("camera_events") === true
      ? detail.applyError.message
      : null;
  const suggestions = events.origin === "nvr" ? NVR_TOPICS : CAMERA_TOPICS;
  const topicOptions = unique([...suggestions, ...events.topics]);
  const storeOptions = unique([
    ...(events.topics.length > 0 ? events.topics : suggestions),
    ...events.store,
  ]);
  return (
    <div className="flex flex-col gap-4">
      <Controller
        control={control}
        name="cameraEvents.isOn"
        render={({ field }) => (
          <ToggleCard
            id={`${formId}-events`}
            icon={<RadioIcon />}
            label="Camera events"
            description={
              isSupported || field.value
                ? "Read the events the camera reports, such as motion and tamper."
                : unavailableHint(isOnline)
            }
            checked={field.value}
            onCheckedChange={(checked) => {
              if (checked && !isSupported) return;
              field.onChange(checked);
            }}
          />
        )}
      />
      {applyError && (
        <span role="alert" className="text-xs text-destructive">
          {applyError}
        </span>
      )}
      {events.isOn && (
        <>
          {canChooseOrigin && (
            <Field data-invalid={!!errors?.origin}>
              <FieldLabel>Event source</FieldLabel>
              <Controller
                control={control}
                name="cameraEvents.origin"
                render={({ field }) => (
                  <Pick
                    label="Event source"
                    items={ORIGINS}
                    value={field.value}
                    onChange={field.onChange}
                    className="w-full"
                  />
                )}
              />
              {errors?.origin && (
                <FieldError>{errors.origin.message}</FieldError>
              )}
            </Field>
          )}
          {events.origin === "camera" && (
            <Field>
              <FieldLabel>Event feed</FieldLabel>
              <Controller
                control={control}
                name="cameraEvents.feed"
                render={({ field }) => (
                  <Pick
                    label="Event feed"
                    items={FEEDS}
                    value={field.value}
                    onChange={field.onChange}
                    className="w-full"
                  />
                )}
              />
            </Field>
          )}
          {readsPort(events) && (
            <Field data-invalid={!!errors?.port}>
              <FieldLabel htmlFor={`${formId}-port`}>ONVIF port</FieldLabel>
              <Controller
                control={control}
                name="cameraEvents.port"
                render={({ field }) => (
                  <Input
                    id={`${formId}-port`}
                    type="number"
                    min={MIN_CAMERA_EVENT_PORT}
                    max={MAX_CAMERA_EVENT_PORT}
                    value={Number.isNaN(field.value) ? "" : field.value}
                    aria-invalid={!!errors?.port}
                    onChange={(event) =>
                      field.onChange(event.target.valueAsNumber)
                    }
                  />
                )}
              />
              {errors?.port && <FieldError>{errors.port.message}</FieldError>}
            </Field>
          )}
          <Field data-invalid={!!errors?.topics}>
            <FieldLabel>Topics to read</FieldLabel>
            <Controller
              control={control}
              name="cameraEvents.topics"
              render={({ field }) => (
                <MultiSelect
                  options={topicOptions}
                  value={field.value}
                  onChange={field.onChange}
                  format={formatTopic}
                  placeholder="All topics"
                />
              )}
            />
            {errors?.topics && <FieldError>{errors.topics.message}</FieldError>}
          </Field>
          <Field data-invalid={!!errors?.store}>
            <FieldLabel>Topics to keep</FieldLabel>
            <Controller
              control={control}
              name="cameraEvents.store"
              render={({ field }) => (
                <MultiSelect
                  options={storeOptions}
                  value={field.value}
                  onChange={field.onChange}
                  format={formatTopic}
                  placeholder="None"
                />
              )}
            />
            {errors?.store && <FieldError>{errors.store.message}</FieldError>}
          </Field>
          {line && (
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              <StatusDot status={line.dot} />
              {line.text}
            </span>
          )}
        </>
      )}
    </div>
  );
};
