"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { PowerIcon, RouteIcon } from "lucide-react";
import { useId, useMemo } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { DialogToggles } from "@/components/shared/dialog-toggles";
import { MultiSelect } from "@/components/shared/multi-select";
import { Pick, type PickItem } from "@/components/shared/pick";
import { ToggleCard } from "@/components/shared/toggle-card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogDivider,
  DialogFooter,
  DialogHeader,
  DialogSection,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ALARM_KIND_LABEL, alarmKindLabel } from "@/config/display-labels";
import {
  analyticItems,
  useAnalyticDirectory,
} from "@/features/analytic-catalog";
import {
  type Draft,
  emptyDraft,
  MAX_TARGETS,
  routeDraftSchema,
  SCOPE_LABEL,
  toDraft,
} from "../lib/edit-route";
import type { RiskFilter, RouteRecord, RouteScope, RoutesData } from "../types";

export type DialogTarget = "new" | RouteRecord | null;

const ANY = "any";
const NONE = "none";

const SCOPE_ITEMS = (Object.keys(SCOPE_LABEL) as RouteScope[]).map((value) => ({
  value,
  label: SCOPE_LABEL[value],
}));

const RISK_ITEMS: PickItem[] = [
  { value: ANY, label: "Any risk" },
  { value: "low", label: "Low or higher" },
  { value: "medium", label: "Medium or higher" },
  { value: "high", label: "High" },
];

const CHANNEL_LABEL: Record<string, string> = {
  whatsapp: "WhatsApp",
  telegram: "Telegram",
  email: "Email",
};

const Form = ({
  target,
  data,
  isPending,
  error,
  onSave,
  onClose,
}: {
  target: "new" | RouteRecord;
  data: RoutesData;
  isPending: boolean;
  error: string | null;
  onSave: (draft: Draft, original: RouteRecord | null) => void | Promise<void>;
  onClose: () => void;
}) => {
  const editing = target === "new" ? null : target;
  const formId = useId();
  const catalog = useAnalyticDirectory();
  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<Draft>({
    resolver: zodResolver(routeDraftSchema),
    defaultValues: editing
      ? toDraft(
          editing,
          (deviceId) =>
            data.devices.find((device) => device.id === deviceId)?.serverId ??
            null,
        )
      : emptyDraft(),
  });
  const [scope, serverId, kind, targetIds] = useWatch({
    control,
    name: ["scope", "serverId", "kind", "targetIds"],
  });
  const locked = editing !== null;
  const kindItems = useMemo<PickItem[]>(() => {
    const kinds = Object.keys(ALARM_KIND_LABEL);
    if (kind && !kinds.includes(kind)) kinds.push(kind);
    return [
      { value: ANY, label: "All alarm types" },
      ...kinds.map((value) => ({ value, label: alarmKindLabel(value) })),
    ];
  }, [kind]);
  const analytics = useMemo<PickItem[]>(
    () => [{ value: ANY, label: "All analytics" }, ...analyticItems(catalog)],
    [catalog],
  );
  const recipientLabel = useMemo(() => {
    const labels = new Map(
      data.recipients.map((recipient) => [
        recipient.id,
        `${recipient.contactName} · ${CHANNEL_LABEL[recipient.channel] ?? recipient.channel} · ${recipient.address}`,
      ]),
    );
    editing?.targets.forEach((entry) =>
      labels.set(
        entry.contactChannelId,
        `${entry.contactName} · ${CHANNEL_LABEL[entry.channel] ?? entry.channel} · ${entry.address}`,
      ),
    );
    return labels;
  }, [data.recipients, editing]);
  const recipientOptions = useMemo(
    () => [
      ...new Set([
        ...data.recipients
          .filter((recipient) => recipient.isActive)
          .map((recipient) => recipient.id),
        ...targetIds,
      ]),
    ],
    [data.recipients, targetIds],
  );
  const serverItems = data.servers.map((server) => ({
    value: server.id,
    label: server.name,
  }));
  const deviceItems = data.devices
    .filter((device) => device.serverId === serverId)
    .map((device) => ({ value: device.id, label: device.name }));
  const groupItems = data.groups.map((group) => ({
    value: group.id,
    label: group.name,
  }));
  return (
    <>
      <DialogHeader icon={RouteIcon}>
        <DialogTitle>{editing ? "Edit route" : "Add route"}</DialogTitle>
        <DialogDescription>
          {editing
            ? "Change the details of this route."
            : "Choose which alarms are sent to which contacts."}
        </DialogDescription>
      </DialogHeader>
      <Separator />
      <DialogBody>
        <form
          id={formId}
          noValidate
          className="contents"
          onSubmit={handleSubmit((draft) => onSave(draft, editing))}
        >
          <DialogSection>
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor={`${formId}-name`}>Route name</FieldLabel>
              <Input
                id={`${formId}-name`}
                autoComplete="off"
                placeholder="e.g. Night shift alarms"
                {...register("name")}
                aria-invalid={!!errors.name}
              />
              {errors.name && <FieldError>{errors.name.message}</FieldError>}
            </Field>
            <Field>
              <FieldLabel>Applies to</FieldLabel>
              <Controller
                control={control}
                name="scope"
                render={({ field }) => (
                  <Pick
                    label="Applies to"
                    items={SCOPE_ITEMS}
                    value={field.value}
                    isDisabled={locked}
                    onChange={(value) => {
                      field.onChange(value);
                      setValue("groupId", null);
                      setValue("serverId", null);
                      setValue("deviceId", null);
                    }}
                    className="w-full"
                  />
                )}
              />
              {locked && (
                <FieldDescription>
                  The scope of a route cannot be changed.
                </FieldDescription>
              )}
            </Field>
            {scope === "group" && (
              <Field data-invalid={!!errors.groupId}>
                <FieldLabel>Group</FieldLabel>
                <Controller
                  control={control}
                  name="groupId"
                  render={({ field }) => (
                    <Pick
                      label="Group"
                      items={[
                        { value: NONE, label: "Select a group" },
                        ...groupItems,
                      ]}
                      value={field.value ?? NONE}
                      isDisabled={locked}
                      onChange={(value) =>
                        field.onChange(value === NONE ? null : value)
                      }
                      className="w-full"
                    />
                  )}
                />
                {errors.groupId && (
                  <FieldError>{errors.groupId.message}</FieldError>
                )}
              </Field>
            )}
            {(scope === "server" || scope === "device") && (
              <Field data-invalid={!!errors.serverId}>
                <FieldLabel>Edge server</FieldLabel>
                <Controller
                  control={control}
                  name="serverId"
                  render={({ field }) => (
                    <Pick
                      label="Edge server"
                      items={[
                        { value: NONE, label: "Select an edge server" },
                        ...serverItems,
                      ]}
                      value={field.value ?? NONE}
                      isDisabled={locked}
                      onChange={(value) => {
                        field.onChange(value === NONE ? null : value);
                        setValue("deviceId", null);
                      }}
                      className="w-full"
                    />
                  )}
                />
                {errors.serverId && (
                  <FieldError>{errors.serverId.message}</FieldError>
                )}
              </Field>
            )}
            {scope === "device" && (
              <Field data-invalid={!!errors.deviceId}>
                <FieldLabel>Camera</FieldLabel>
                <Controller
                  control={control}
                  name="deviceId"
                  render={({ field }) => (
                    <Pick
                      label="Camera"
                      items={[
                        { value: NONE, label: "Select a camera" },
                        ...deviceItems,
                      ]}
                      value={field.value ?? NONE}
                      isDisabled={locked || !serverId}
                      onChange={(value) =>
                        field.onChange(value === NONE ? null : value)
                      }
                      className="w-full"
                    />
                  )}
                />
                {errors.deviceId && (
                  <FieldError>{errors.deviceId.message}</FieldError>
                )}
              </Field>
            )}
          </DialogSection>
          <DialogDivider />
          <DialogSection>
            <Field>
              <FieldLabel>Analytic</FieldLabel>
              <Controller
                control={control}
                name="analyticId"
                render={({ field }) => (
                  <Pick
                    label="Analytic"
                    items={analytics}
                    value={field.value ?? ANY}
                    onChange={(value) =>
                      field.onChange(value === ANY ? null : value)
                    }
                    className="w-full"
                  />
                )}
              />
            </Field>
            <Field>
              <FieldLabel>Alarm type</FieldLabel>
              <Controller
                control={control}
                name="kind"
                render={({ field }) => (
                  <Pick
                    label="Alarm type"
                    items={kindItems}
                    value={field.value ?? ANY}
                    onChange={(value) =>
                      field.onChange(value === ANY ? null : value)
                    }
                    className="w-full"
                  />
                )}
              />
            </Field>
            <Field>
              <FieldLabel>Risk level</FieldLabel>
              <Controller
                control={control}
                name="minRiskLevel"
                render={({ field }) => (
                  <Pick
                    label="Risk level"
                    items={RISK_ITEMS}
                    value={field.value ?? ANY}
                    onChange={(value) =>
                      field.onChange(
                        value === ANY ? null : (value as RiskFilter),
                      )
                    }
                    className="w-full"
                  />
                )}
              />
            </Field>
            <Field data-invalid={!!errors.cooldownSeconds}>
              <FieldLabel htmlFor={`${formId}-cooldown`}>
                Cooldown (seconds)
              </FieldLabel>
              <Input
                id={`${formId}-cooldown`}
                inputMode="numeric"
                {...register("cooldownSeconds")}
                aria-invalid={!!errors.cooldownSeconds}
              />
              <FieldDescription>
                Hold back repeated alarms of the same kind for a recipient. 0
                sends every alarm.
              </FieldDescription>
              {errors.cooldownSeconds && (
                <FieldError>{errors.cooldownSeconds.message}</FieldError>
              )}
            </Field>
          </DialogSection>
          <DialogDivider />
          <DialogSection>
            <Field data-invalid={!!errors.targetIds}>
              <FieldLabel>Recipients</FieldLabel>
              <Controller
                control={control}
                name="targetIds"
                render={({ field }) => (
                  <MultiSelect
                    options={recipientOptions}
                    value={field.value}
                    onChange={field.onChange}
                    format={(id) => recipientLabel.get(id) ?? "Unknown channel"}
                    placeholder="Add recipient…"
                  />
                )}
              />
              <FieldDescription>
                {`Up to ${MAX_TARGETS} channels. Add contacts on the Contacts tab.`}
              </FieldDescription>
              {errors.targetIds && (
                <FieldError>{errors.targetIds.message}</FieldError>
              )}
              {error && <FieldError>{error}</FieldError>}
            </Field>
          </DialogSection>
        </form>
      </DialogBody>
      <DialogToggles>
        <Controller
          control={control}
          name="isActive"
          render={({ field }) => (
            <ToggleCard
              id={`${formId}-active`}
              icon={<PowerIcon />}
              label="Active"
              description="An inactive route sends no notifications."
              checked={field.value}
              onCheckedChange={field.onChange}
            />
          )}
        />
      </DialogToggles>
      <Separator />
      <DialogFooter>
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" form={formId} disabled={isPending}>
          {editing ? "Save" : "Add route"}
        </Button>
      </DialogFooter>
    </>
  );
};

export const RouteDialog = ({
  target,
  data,
  isPending,
  error,
  onSave,
  onClose,
}: {
  target: DialogTarget;
  data: RoutesData;
  isPending: boolean;
  error: string | null;
  onSave: (draft: Draft, original: RouteRecord | null) => void | Promise<void>;
  onClose: () => void;
}) => {
  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent size="md">
        {target && (
          <Form
            key={target === "new" ? "new" : target.id}
            target={target}
            data={data}
            isPending={isPending}
            error={error}
            onSave={onSave}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};
