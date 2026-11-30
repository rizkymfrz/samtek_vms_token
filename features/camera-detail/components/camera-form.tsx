"use client";
import { CctvIcon, CircleDotIcon, PowerIcon, Trash2Icon } from "lucide-react";
import { useId, useState } from "react";
import { Controller, type UseFormReturn, useWatch } from "react-hook-form";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Pick } from "@/components/shared/pick";
import { ToggleCard } from "@/components/shared/toggle-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { mqttConfig } from "@/config/mqtt";
import {
  analyticItems,
  useAnalyticDirectory,
} from "@/features/analytic-catalog";
import {
  type EdgeRecording,
  type ParamSpec,
  useEdgeRecording,
} from "@/features/edge-status";
import { LicenseHint, useLicense, withLicenseMark } from "@/features/license";
import { OFF_SEARCH_INDEX } from "@/lib/api/search-index";
import { AnalyticParamFields } from "./analytic-params";
import { SearchIndexFields } from "./search-index-fields";
import { SpeakerRuleFields } from "./speaker-rule-fields";
import type { DetailDraft } from "../lib/detail-draft";
import type { CameraDetail } from "../types";

const recordingHint = (recording: EdgeRecording, isLive: boolean) => {
  const base = "Record this camera on the edge server.";
  if (!isLive) return base;
  if (!recording.isAvailable)
    return `${base} Recording is not available on this edge server.`;
  return recording.retentionDays === null
    ? base
    : `${base} Kept for ${recording.retentionDays} ${recording.retentionDays === 1 ? "day" : "days"}.`;
};

export const CameraForm = ({
  detail,
  form,
  specs,
  isKnown,
  isRemoving,
  onRemove,
}: {
  detail: CameraDetail;
  form: UseFormReturn<DetailDraft>;
  specs: ParamSpec[];
  isKnown: boolean;
  isRemoving: boolean;
  onRemove: () => void;
}) => {
  const [isConfirming, setIsConfirming] = useState(false);
  const formId = useId();
  const catalog = useAnalyticDirectory();
  const {
    register,
    control,
    formState: { errors },
  } = form;
  const analyticId = useWatch({ control, name: "analyticId" });
  const recording = useEdgeRecording(detail.edgeServerId);
  const { data: license } = useLicense(detail.edgeServerId);
  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded bg-primary text-primary-foreground">
            <CctvIcon className="size-4" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <h2 className="text-sm font-medium">Camera setup</h2>
            <p className="text-xs text-muted-foreground">
              Edit the camera details, then save them.
            </p>
          </div>
          <Button
            variant="destructive"
            size="icon"
            aria-label="Delete camera"
            title="Delete camera"
            onClick={() => setIsConfirming(true)}
          >
            <Trash2Icon />
          </Button>
        </div>
        <Separator />
        <div className="grid gap-4 lg:grid-cols-[1fr_auto_1fr]">
          <div className="flex min-w-0 flex-col gap-4">
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor={`${formId}-name`}>Name</FieldLabel>
              <Input
                id={`${formId}-name`}
                {...register("name")}
                aria-invalid={!!errors.name}
              />
              {errors.name && <FieldError>{errors.name.message}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor={`${formId}-server`}>Edge server</FieldLabel>
              <Input
                id={`${formId}-server`}
                value={detail.serverName}
                disabled
                readOnly
              />
            </Field>
            <Field data-invalid={!!errors.sourceMain}>
              <FieldLabel htmlFor={`${formId}-main`}>Main stream</FieldLabel>
              <Input
                id={`${formId}-main`}
                {...register("sourceMain")}
                placeholder="rtsp://10.0.0.10/stream1"
                aria-invalid={!!errors.sourceMain}
              />
              {errors.sourceMain && (
                <FieldError>{errors.sourceMain.message}</FieldError>
              )}
            </Field>
            <Field data-invalid={!!errors.sourceSub}>
              <FieldLabel htmlFor={`${formId}-sub`}>
                Sub stream (optional)
              </FieldLabel>
              <Input
                id={`${formId}-sub`}
                {...register("sourceSub")}
                placeholder="rtsp://10.0.0.10/stream2"
                aria-invalid={!!errors.sourceSub}
              />
              {errors.sourceSub && (
                <FieldError>{errors.sourceSub.message}</FieldError>
              )}
            </Field>
            <Field data-invalid={!!errors.sourceThird}>
              <FieldLabel htmlFor={`${formId}-third`}>
                Third stream (optional)
              </FieldLabel>
              <Input
                id={`${formId}-third`}
                {...register("sourceThird")}
                placeholder="bodyworn://1001?channel=0&stream=main"
                aria-invalid={!!errors.sourceThird}
              />
              {errors.sourceThird && (
                <FieldError>{errors.sourceThird.message}</FieldError>
              )}
            </Field>
            <Controller
              control={control}
              name="isEnabled"
              render={({ field }) => (
                <ToggleCard
                  id={`${formId}-enabled`}
                  icon={<PowerIcon />}
                  label="Enabled"
                  description="A disabled camera stops streaming and analyzing."
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
            <Controller
              control={control}
              name="isRecordingEnabled"
              render={({ field }) => (
                <ToggleCard
                  id={`${formId}-recording`}
                  icon={<CircleDotIcon />}
                  label="Recording"
                  description={recordingHint(recording, mqttConfig !== null)}
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
            <SearchIndexFields detail={detail} form={form} specs={specs} />
            <SpeakerRuleFields detail={detail} form={form} specs={specs} />
          </div>
          <Separator orientation="vertical" className="max-lg:hidden" />
          <div className="flex min-w-0 flex-col gap-4">
            <Field>
              <FieldLabel>Analytic</FieldLabel>
              <Controller
                control={control}
                name="analyticId"
                render={({ field }) => (
                  <Pick
                    label="Analytic"
                    items={withLicenseMark(
                      [
                        { value: "none", label: "No analytic" },
                        ...analyticItems(catalog),
                      ],
                      license,
                    )}
                    value={field.value ?? "none"}
                    onChange={(value) => {
                      field.onChange(value === "none" ? null : value);
                      form.setValue(
                        "analyticParams",
                        {},
                        { shouldDirty: true },
                      );
                      form.setValue("searchIndex", OFF_SEARCH_INDEX, {
                        shouldDirty: true,
                      });
                    }}
                    className="w-full"
                  />
                )}
              />
              <LicenseHint
                serverId={detail.edgeServerId}
                analyticId={analyticId}
                counted={detail.isEnabled && detail.analyticId === analyticId}
              />
            </Field>
            {analyticId && (
              <>
                {specs.length > 0 ? (
                  <Controller
                    control={control}
                    name="analyticParams"
                    render={({ field }) => (
                      <AnalyticParamFields
                        specs={specs}
                        params={field.value}
                        idPrefix={formId}
                        onChange={field.onChange}
                      />
                    )}
                  />
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {isKnown
                      ? "This analytic has no parameters."
                      : "Parameters load when the edge server is online."}
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </CardContent>
      <ConfirmDialog
        isOpen={isConfirming}
        icon={Trash2Icon}
        variant="destructive"
        title="Delete this camera?"
        description="The camera is removed from every layout, but its alarms are kept."
        confirmLabel="Delete camera"
        isConfirmDisabled={isRemoving}
        onClose={() => setIsConfirming(false)}
        onConfirm={onRemove}
      />
    </Card>
  );
};
