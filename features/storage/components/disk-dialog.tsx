"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { HardDriveIcon, PowerIcon } from "lucide-react";
import { useId, useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { DialogToggles } from "@/components/shared/dialog-toggles";
import { Pick } from "@/components/shared/pick";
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
  original: AllowedDisk | null;
  draft: Draft;
} | null;

type ServerOption = { id: string; name: string };

const NO_SERVER = "none";

const Form = ({
  target,
  servers,
  isPending,
  error,
  onSave,
  onClose,
}: {
  target: NonNullable<DialogTarget>;
  servers: ServerOption[];
  isPending: boolean;
  error: string | null;
  onSave: (draft: Draft, original: AllowedDisk | null) => void | Promise<void>;
  onClose: () => void;
}) => {
  const { original: editing, draft } = target;
  const formId = useId();
  const schema = useMemo(() => diskDraftSchema(!!editing), [editing]);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<Draft>({ resolver: zodResolver(schema), defaultValues: draft });
  const serverItems = [
    { value: NO_SERVER, label: "Select an edge server" },
    ...servers.map((server) => ({ value: server.id, label: server.name })),
  ];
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
          onSubmit={handleSubmit((values) => onSave(values, editing))}
        >
          <DialogSection>
            {!editing && (
              <Field data-invalid={!!errors.serverId}>
                <FieldLabel>Edge server</FieldLabel>
                <Controller
                  control={control}
                  name="serverId"
                  render={({ field }) => (
                    <Pick
                      label="Edge server"
                      items={serverItems}
                      value={field.value ?? NO_SERVER}
                      onChange={(value) =>
                        field.onChange(value === NO_SERVER ? null : value)
                      }
                      className="w-full"
                    />
                  )}
                />
                {errors.serverId && (
                  <FieldError>{errors.serverId.message}</FieldError>
                )}
              </Field>
            )}
            <Field data-invalid={!!errors.uuid}>
              <FieldLabel htmlFor={`${formId}-uuid`}>Disk ID</FieldLabel>
              <Input
                id={`${formId}-uuid`}
                autoComplete="off"
                readOnly={!!editing}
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
  servers,
  isPending,
  error,
  onSave,
  onClose,
}: {
  target: DialogTarget;
  servers: ServerOption[];
  isPending: boolean;
  error: string | null;
  onSave: (draft: Draft, original: AllowedDisk | null) => void | Promise<void>;
  onClose: () => void;
}) => {
  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent size="md">
        {target && (
          <Form
            key={target.original?.id ?? `new-${target.draft.uuid}`}
            target={target}
            servers={servers}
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
