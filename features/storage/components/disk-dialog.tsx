"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { HardDriveIcon, PowerIcon } from "lucide-react";
import { useId } from "react";
import { Controller, useForm } from "react-hook-form";
import { DialogToggles } from "@/components/shared/dialog-toggles";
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
import { diskDraftSchema, type Draft } from "../lib/edit-disk";
import type { AllowedDisk } from "../types";

export type DialogTarget = {
  serverId: string;
  original: AllowedDisk | null;
  draft: Draft;
} | null;

const Form = ({
  target,
  isPending,
  error,
  onSave,
  onClose,
}: {
  target: NonNullable<DialogTarget>;
  isPending: boolean;
  error: string | null;
  onSave: (
    target: NonNullable<DialogTarget>,
    draft: Draft,
  ) => void | Promise<void>;
  onClose: () => void;
}) => {
  const { original: editing, draft } = target;
  const formId = useId();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<Draft>({
    resolver: zodResolver(diskDraftSchema),
    defaultValues: draft,
  });
  return (
    <>
      <DialogHeader icon={HardDriveIcon}>
        <DialogTitle>{editing ? "Edit disk" : "Allow disk"}</DialogTitle>
        <DialogDescription>
          {editing
            ? "Change the details of this disk."
            : "Allow an edge server to use a disk for backup."}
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
            <Field data-invalid={!!errors.uuid}>
              <FieldLabel htmlFor={`${formId}-uuid`}>Disk ID</FieldLabel>
              <Input
                id={`${formId}-uuid`}
                autoComplete="off"
                readOnly
                placeholder="e.g. 401c12db1c12cc32"
                {...register("uuid")}
                aria-invalid={!!errors.uuid}
              />
              {errors.uuid && <FieldError>{errors.uuid.message}</FieldError>}
            </Field>
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor={`${formId}-name`}>
                Disk name (optional)
              </FieldLabel>
              <Input
                id={`${formId}-name`}
                autoComplete="off"
                placeholder="e.g. Backup disk"
                {...register("name")}
                aria-invalid={!!errors.name}
              />
              {errors.name && <FieldError>{errors.name.message}</FieldError>}
            </Field>
            {error && <FieldError>{error}</FieldError>}
          </DialogSection>
        </form>
      </DialogBody>
      <DialogToggles>
        <Controller
          control={control}
          name="isEnabled"
          render={({ field }) => (
            <ToggleCard
              id={`${formId}-enabled`}
              icon={<PowerIcon />}
              label="Enabled"
              description="A disabled disk is not used for backup."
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
          {editing ? "Save" : "Allow disk"}
        </Button>
      </DialogFooter>
    </>
  );
};

export const DiskDialog = ({
  target,
  isPending,
  error,
  onSave,
  onClose,
}: {
  target: DialogTarget;
  isPending: boolean;
  error: string | null;
  onSave: (
    target: NonNullable<DialogTarget>,
    draft: Draft,
  ) => void | Promise<void>;
  onClose: () => void;
}) => {
  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent size="md">
        {target && (
          <Form
            key={target.original?.id ?? `new-${target.draft.uuid}`}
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
};
