"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { ContactIcon, PlusIcon, PowerIcon, Trash2Icon } from "lucide-react";
import { useId } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { DialogToggles } from "@/components/shared/dialog-toggles";
import { Pick } from "@/components/shared/pick";
import { ToggleCard } from "@/components/shared/toggle-card";
import { Badge } from "@/components/ui/badge";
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
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  ADDRESS_HINT,
  CHANNEL_LABEL,
  contactDraftSchema,
  type Draft,
  emptyChannel,
  emptyDraft,
  MAX_CHANNELS,
  toDraft,
} from "../lib/edit-contact";
import type { ChannelKind, ContactRecord, UserOption } from "../types";

export type DialogTarget = "new" | ContactRecord | null;

const NO_USER = "none";

const CHANNEL_ITEMS = (Object.keys(CHANNEL_LABEL) as ChannelKind[]).map(
  (value) => ({ value, label: CHANNEL_LABEL[value] }),
);

const Form = ({
  target,
  users,
  takenUserIds,
  isPending,
  error,
  onSave,
  onClose,
}: {
  target: "new" | ContactRecord;
  users: UserOption[];
  takenUserIds: Set<string>;
  isPending: boolean;
  error: string | null;
  onSave: (
    draft: Draft,
    original: ContactRecord | null,
  ) => void | Promise<void>;
  onClose: () => void;
}) => {
  const editing = target === "new" ? null : target;
  const formId = useId();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<Draft>({
    resolver: zodResolver(contactDraftSchema),
    defaultValues: editing ? toDraft(editing) : emptyDraft(),
  });
  const { fields, append, remove } = useFieldArray({
    control,
    name: "channels",
    keyName: "rowKey",
  });
  const channels = useWatch({ control, name: "channels" });
  const userItems = [
    { value: NO_USER, label: "No user" },
    ...users
      .filter(
        (user) => !takenUserIds.has(user.id) || user.id === editing?.userId,
      )
      .map((user) => ({ value: user.id, label: user.name })),
  ];
  return (
    <>
      <DialogHeader icon={ContactIcon}>
        <DialogTitle>{editing ? "Edit contact" : "Add contact"}</DialogTitle>
        <DialogDescription>
          {editing
            ? "Change the details of this contact."
            : "Add a person or a post that receives alarm notifications."}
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
              <FieldLabel htmlFor={`${formId}-name`}>Contact name</FieldLabel>
              <Input
                id={`${formId}-name`}
                autoComplete="off"
                placeholder="e.g. Security post"
                {...register("name")}
                aria-invalid={!!errors.name}
              />
              {errors.name && <FieldError>{errors.name.message}</FieldError>}
            </Field>
            <Field>
              <FieldLabel>User (optional)</FieldLabel>
              <Controller
                control={control}
                name="userId"
                render={({ field }) => (
                  <Pick
                    label="User"
                    items={userItems}
                    value={field.value ?? NO_USER}
                    onChange={(value) =>
                      field.onChange(value === NO_USER ? null : value)
                    }
                    className="w-full"
                  />
                )}
              />
            </Field>
          </DialogSection>
          <DialogDivider />
          <DialogSection>
            <div className="flex items-center justify-between gap-2">
              <FieldLabel>Channels</FieldLabel>
              <Button
                type="button"
                size="icon"
                aria-label="Add channel"
                title="Add channel"
                disabled={fields.length >= MAX_CHANNELS}
                onClick={() => append(emptyChannel())}
              >
                <PlusIcon />
              </Button>
            </div>
            {fields.length === 0 && (
              <p className="text-xs text-muted-foreground">
                Add a channel to send notifications to this contact.
              </p>
            )}
            {fields.map((row, index) => {
              const rowError = errors.channels?.[index]?.address;
              return (
                <Field key={row.rowKey} data-invalid={!!rowError}>
                  <div className="flex items-center gap-2">
                    {row.id ? (
                      <Badge
                        variant="secondary"
                        className="w-24 justify-center"
                      >
                        {CHANNEL_LABEL[row.channel]}
                      </Badge>
                    ) : (
                      <Controller
                        control={control}
                        name={`channels.${index}.channel`}
                        render={({ field }) => (
                          <Pick
                            label="Channel"
                            items={CHANNEL_ITEMS}
                            value={field.value}
                            onChange={field.onChange}
                            className="w-32 shrink-0"
                          />
                        )}
                      />
                    )}
                    <Input
                      aria-label="Address"
                      autoComplete="off"
                      placeholder={
                        ADDRESS_HINT[channels[index]?.channel ?? row.channel]
                      }
                      {...register(`channels.${index}.address`)}
                      aria-invalid={!!rowError}
                    />
                    <Controller
                      control={control}
                      name={`channels.${index}.isActive`}
                      render={({ field }) => (
                        <Switch
                          checked={field.value}
                          aria-label="Channel active"
                          onCheckedChange={field.onChange}
                        />
                      )}
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      aria-label="Remove channel"
                      title="Remove channel"
                      onClick={() => remove(index)}
                    >
                      <Trash2Icon />
                    </Button>
                  </div>
                  {rowError && <FieldError>{rowError.message}</FieldError>}
                </Field>
              );
            })}
            {errors.channels?.root && (
              <FieldError>{errors.channels.root.message}</FieldError>
            )}
            {error && <FieldError>{error}</FieldError>}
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
              description="An inactive contact receives no notifications."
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
          {editing ? "Save" : "Add contact"}
        </Button>
      </DialogFooter>
    </>
  );
};

export const ContactDialog = ({
  target,
  users,
  takenUserIds,
  isPending,
  error,
  onSave,
  onClose,
}: {
  target: DialogTarget;
  users: UserOption[];
  takenUserIds: Set<string>;
  isPending: boolean;
  error: string | null;
  onSave: (
    draft: Draft,
    original: ContactRecord | null,
  ) => void | Promise<void>;
  onClose: () => void;
}) => {
  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent size="lg">
        {target && (
          <Form
            key={target === "new" ? "new" : target.id}
            target={target}
            users={users}
            takenUserIds={takenUserIds}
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
