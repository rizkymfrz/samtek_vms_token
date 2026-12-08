"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { FileTextIcon, MailIcon, PowerIcon } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { DialogToggles } from "@/components/shared/dialog-toggles";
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
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { ALARM_KIND_LABEL, alarmKindLabel } from "@/config/display-labels";
import {
  analyticItems,
  analyticLabel,
  useAnalyticDirectory,
} from "@/features/analytic-catalog";
import { useAlarmEvents } from "@/features/edge-status";
import { PlaceholderPicker } from "./placeholder-picker";
import { TemplatePreview } from "./template-preview";
import { useDefaultTemplate } from "../hooks/use-default-template";
import { useTemplatePreview } from "../hooks/use-template-preview";
import {
  type Draft,
  emptyDraft,
  splitTemplateError,
  templateDraftSchema,
  toDraft,
} from "../lib/edit-template";
import {
  announcedKinds,
  detailFieldsFor,
  insertAt,
  type PlaceholderItem,
  previewDetail,
} from "../lib/placeholders";
import type { PreviewResult, TemplateRecord } from "../types";

export type DialogTarget = "new" | TemplateRecord | null;

const NONE = "none";
const PREVIEW_DELAY_MS = 600;

type FormField = "subjectTemplate" | "bodyHtml";

const Form = ({
  target,
  isPending,
  error,
  onSave,
  onClose,
}: {
  target: "new" | TemplateRecord;
  isPending: boolean;
  error: string | null;
  onSave: (
    draft: Draft,
    original: TemplateRecord | null,
  ) => void | Promise<void>;
  onClose: () => void;
}) => {
  const editing = target === "new" ? null : target;
  const formId = useId();
  const catalog = useAnalyticDirectory();
  const {
    register,
    control,
    setValue,
    getValues,
    handleSubmit,
    formState: { errors },
  } = useForm<Draft>({
    resolver: zodResolver(templateDraftSchema),
    defaultValues: editing ? toDraft(editing) : emptyDraft(),
  });
  const [analyticId, kind, subject, body] = useWatch({
    control,
    name: ["analyticId", "kind", "subjectTemplate", "bodyHtml"],
  });
  const refs = useRef<
    Record<FormField, HTMLInputElement | HTMLTextAreaElement | null>
  >({
    subjectTemplate: null,
    bodyHtml: null,
  });
  const subjectField = register("subjectTemplate");
  const bodyField = register("bodyHtml");
  const analytics = useMemo<PickItem[]>(() => {
    const items = analyticItems(catalog);
    if (analyticId && !items.some((item) => item.value === analyticId)) {
      items.push({
        value: analyticId,
        label: analyticLabel(catalog, analyticId),
      });
    }
    return [{ value: NONE, label: "Select an analytic" }, ...items];
  }, [catalog, analyticId]);
  const alarmEvents = useAlarmEvents();
  const announced = useMemo(
    () => (analyticId ? (alarmEvents.get(analyticId) ?? []) : []),
    [alarmEvents, analyticId],
  );
  const detailFields = useMemo(
    () => detailFieldsFor(announced, kind),
    [announced, kind],
  );
  const kinds = useMemo<PickItem[]>(() => {
    const values = new Set([
      ...Object.keys(ALARM_KIND_LABEL),
      ...announcedKinds(announced),
    ]);
    if (kind) values.add(kind);
    return [
      { value: NONE, label: "All alarm types" },
      ...[...values].map((value) => ({ value, label: alarmKindLabel(value) })),
    ];
  }, [kind, announced]);
  const { preview, previewError } = useTemplatePreview();
  const { load, loadError } = useDefaultTemplate();
  const [result, setResult] = useState<PreviewResult | null>(null);
  const sequence = useRef(0);
  const { mutate } = preview;
  useEffect(() => {
    if (!subject.trim() || !body.trim()) return;
    const timer = setTimeout(() => {
      const id = ++sequence.current;
      mutate(
        {
          subjectTemplate: subject,
          bodyHtml: body,
          analyticId: analyticId ?? undefined,
          kind: kind ?? undefined,
          detail: previewDetail(detailFields, subject, body),
        },
        {
          onSuccess: (data) => {
            if (id === sequence.current) setResult(data);
          },
        },
      );
    }, PREVIEW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [subject, body, analyticId, kind, detailFields, mutate]);
  const insert = (
    field: FormField,
    { snippet, cursorBack }: PlaceholderItem,
  ) => {
    const element = refs.current[field];
    const text = getValues(field);
    const start = element?.selectionStart ?? text.length;
    const end = element?.selectionEnd ?? text.length;
    const next = insertAt(text, snippet, start, end, cursorBack);
    setValue(field, next.text, { shouldDirty: true, shouldValidate: true });
    requestAnimationFrame(() => {
      element?.focus();
      element?.setSelectionRange(next.cursor, next.cursor);
    });
  };
  const startFromDefault = () =>
    load.mutate(undefined, {
      onSuccess: (template) => {
        const options = { shouldDirty: true, shouldValidate: true };
        setValue("subjectTemplate", template.subjectTemplate, options);
        setValue("bodyHtml", template.bodyHtml, options);
      },
    });
  const issue = error ?? previewError ?? loadError;
  const apiError = issue ? splitTemplateError(issue) : null;
  return (
    <>
      <DialogHeader icon={MailIcon}>
        <DialogTitle>{editing ? "Edit template" : "Add template"}</DialogTitle>
        <DialogDescription>
          {editing
            ? "Change the email of this template."
            : "Write the email sent for the alarms of one analytic."}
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
            <Field data-invalid={!!errors.analyticId}>
              <FieldLabel>Analytic</FieldLabel>
              <Controller
                control={control}
                name="analyticId"
                render={({ field }) => (
                  <Pick
                    label="Analytic"
                    items={analytics}
                    value={field.value ?? NONE}
                    isDisabled={editing !== null}
                    onChange={(value) =>
                      field.onChange(value === NONE ? null : value)
                    }
                    className="w-full"
                  />
                )}
              />
              {errors.analyticId && (
                <FieldError>{errors.analyticId.message}</FieldError>
              )}
            </Field>
            <Field>
              <FieldLabel>Alarm type</FieldLabel>
              <Controller
                control={control}
                name="kind"
                render={({ field }) => (
                  <Pick
                    label="Alarm type"
                    items={kinds}
                    value={field.value ?? NONE}
                    isDisabled={editing !== null}
                    onChange={(value) =>
                      field.onChange(value === NONE ? null : value)
                    }
                    className="w-full"
                  />
                )}
              />
            </Field>
            <Field
              data-invalid={
                !!errors.subjectTemplate || apiError?.field === "subject"
              }
            >
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor={`${formId}-subject`}>Subject</FieldLabel>
                <PlaceholderPicker
                  detailNames={detailFields.map((field) => field.name)}
                  hasBlocks={false}
                  onInsert={(item) => insert("subjectTemplate", item)}
                />
              </div>
              <Input
                id={`${formId}-subject`}
                autoComplete="off"
                placeholder="e.g. Alarm: {{title}}"
                {...subjectField}
                ref={(element) => {
                  subjectField.ref(element);
                  refs.current.subjectTemplate = element;
                }}
                aria-invalid={
                  !!errors.subjectTemplate || apiError?.field === "subject"
                }
              />
              {errors.subjectTemplate && (
                <FieldError>{errors.subjectTemplate.message}</FieldError>
              )}
              {apiError?.field === "subject" && (
                <FieldError>{apiError.text}</FieldError>
              )}
            </Field>
            <Field
              data-invalid={!!errors.bodyHtml || apiError?.field === "body"}
            >
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor={`${formId}-body`}>Body (HTML)</FieldLabel>
                <div className="flex items-center gap-2">
                  {!editing && !subject.trim() && !body.trim() && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      aria-label="Start from default"
                      title="Start from default"
                      disabled={load.isPending}
                      onClick={startFromDefault}
                    >
                      <FileTextIcon />
                    </Button>
                  )}
                  <PlaceholderPicker
                    detailNames={detailFields.map((field) => field.name)}
                    hasBlocks
                    onInsert={(item) => insert("bodyHtml", item)}
                  />
                </div>
              </div>
              <Textarea
                id={`${formId}-body`}
                spellCheck={false}
                rows={12}
                className="max-h-96 font-mono"
                {...bodyField}
                ref={(element) => {
                  bodyField.ref(element);
                  refs.current.bodyHtml = element;
                }}
                aria-invalid={!!errors.bodyHtml || apiError?.field === "body"}
              />
              {errors.bodyHtml && (
                <FieldError>{errors.bodyHtml.message}</FieldError>
              )}
              {apiError?.field === "body" && (
                <FieldError>{apiError.text}</FieldError>
              )}
            </Field>
            {apiError && apiError.field === null && (
              <FieldError>{apiError.text}</FieldError>
            )}
          </DialogSection>
          <DialogDivider />
          <DialogSection>
            <TemplatePreview result={result} isLoading={preview.isPending} />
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
              description="An inactive template is ignored and the default email is sent."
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
          {editing ? "Save" : "Add template"}
        </Button>
      </DialogFooter>
    </>
  );
};

export const TemplateDialog = ({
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
    draft: Draft,
    original: TemplateRecord | null,
  ) => void | Promise<void>;
  onClose: () => void;
}) => {
  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent size="xl">
        {target && (
          <Form
            key={target === "new" ? "new" : target.id}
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
