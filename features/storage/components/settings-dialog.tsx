"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { PinIcon, SettingsIcon } from "lucide-react";
import { useId } from "react";
import { Controller, useForm } from "react-hook-form";
import { DialogToggles } from "@/components/shared/dialog-toggles";
import { TimePicker } from "@/components/shared/time-picker";
import { ToggleCard } from "@/components/shared/toggle-card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogSection,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  type SettingsDraft,
  settingsDraftSchema,
  toSettingsDraft,
} from "../lib/edit-settings";
import type { BackupSettings } from "../types";

export type SettingsTarget = {
  serverId: string;
  serverName: string;
  original: BackupSettings;
} | null;

const Form = ({
  target,
  isPending,
  error,
  onSave,
  onClose,
}: {
  target: NonNullable<SettingsTarget>;
  isPending: boolean;
  error: string | null;
  onSave: (
    target: NonNullable<SettingsTarget>,
    draft: SettingsDraft,
  ) => void | Promise<void>;
  onClose: () => void;
}) => {
  const formId = useId();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SettingsDraft>({
    resolver: zodResolver(settingsDraftSchema),
    defaultValues: toSettingsDraft(target.original),
  });
  return (
    <>
      <DialogHeader icon={SettingsIcon}>
        <DialogTitle>Backup settings</DialogTitle>
        <DialogDescription>
          {`Applies to ${target.serverName}.`}
        </DialogDescription>
      </DialogHeader>
      <Separator />
      <DialogBody>
        <form
          id={formId}
          noValidate
          className="contents"
          onSubmit={handleSubmit((values) => onSave(target, values))}
        >
          <DialogSection>
            <Field data-invalid={!!errors.schedule}>
              <FieldLabel>Backup time</FieldLabel>
              <Controller
                control={control}
                name="schedule"
                render={({ field }) => (
                  <TimePicker
                    label="Backup time"
                    hasSeconds={false}
                    value={field.value}
                    onChange={field.onChange}
                    className="w-full"
                  />
                )}
              />
              {errors.schedule && (
                <FieldError>{errors.schedule.message}</FieldError>
              )}
            </Field>
            <Field data-invalid={!!errors.retentionDays}>
              <FieldLabel htmlFor={`${formId}-retention`}>
                Retention (days)
              </FieldLabel>
              <Input
                id={`${formId}-retention`}
                inputMode="numeric"
                {...register("retentionDays")}
                aria-invalid={!!errors.retentionDays}
              />
              {errors.retentionDays && (
                <FieldError>{errors.retentionDays.message}</FieldError>
              )}
            </Field>
            <Field data-invalid={!!errors.reserveMb}>
              <FieldLabel htmlFor={`${formId}-reserve`}>
                Reserved space (MB)
              </FieldLabel>
              <Input
                id={`${formId}-reserve`}
                inputMode="numeric"
                {...register("reserveMb")}
                aria-invalid={!!errors.reserveMb}
              />
              {errors.reserveMb && (
                <FieldError>{errors.reserveMb.message}</FieldError>
              )}
            </Field>
            {error && <FieldError>{error}</FieldError>}
          </DialogSection>
        </form>
      </DialogBody>
      <DialogToggles>
        <Controller
          control={control}
          name="isKeepMounted"
          render={({ field }) => (
            <ToggleCard
              id={`${formId}-keep-mounted`}
              icon={<PinIcon />}
              label="Keep disk mounted"
              description="Leave the disk mounted after a backup."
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
          Save
        </Button>
      </DialogFooter>
    </>
  );
};

export const SettingsDialog = ({
  target,
  isPending,
  error,
  onSave,
  onClose,
}: {
  target: SettingsTarget;
  isPending: boolean;
  error: string | null;
  onSave: (
    target: NonNullable<SettingsTarget>,
    draft: SettingsDraft,
  ) => void | Promise<void>;
  onClose: () => void;
}) => (
  <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
    <DialogContent size="md">
      {target && (
        <Form
          key={target.serverId}
          target={target}
          isPending={isPending}
          error={error}
          onSave={onSave}
          onClose={onClose}
        />
      )}
    </DialogContent>
  </Dialog>
);
