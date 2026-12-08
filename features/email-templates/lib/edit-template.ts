import { z } from "zod";
import { requiredText } from "@/lib/forms/required-text";
import { BODY_MAX, SUBJECT_MAX } from "../schemas/template";
import type { TemplateRecord } from "../types";

export type Draft = {
  analyticId: string | null;
  kind: string | null;
  subjectTemplate: string;
  bodyHtml: string;
  isActive: boolean;
};

export const emptyDraft = (): Draft => ({
  analyticId: null,
  kind: null,
  subjectTemplate: "",
  bodyHtml: "",
  isActive: true,
});

export const toDraft = (template: TemplateRecord): Draft => ({
  analyticId: template.analyticId,
  kind: template.kind,
  subjectTemplate: template.subjectTemplate,
  bodyHtml: template.bodyHtml,
  isActive: template.isActive,
});

export const templateDraftSchema = z.object({
  analyticId: z.string().nullable().refine(Boolean, "Analytic is required."),
  kind: z.string().nullable(),
  subjectTemplate: requiredText("Subject", SUBJECT_MAX),
  bodyHtml: requiredText("Body", BODY_MAX),
  isActive: z.boolean(),
});

export const toCreatePayload = (draft: Draft) => ({
  analyticId: draft.analyticId ?? "",
  kind: draft.kind ?? undefined,
  subjectTemplate: draft.subjectTemplate.trim(),
  bodyHtml: draft.bodyHtml,
  isActive: draft.isActive,
});

export const toUpdatePayload = (draft: Draft, original: TemplateRecord) => ({
  subjectTemplate:
    draft.subjectTemplate.trim() !== original.subjectTemplate
      ? draft.subjectTemplate.trim()
      : undefined,
  bodyHtml: draft.bodyHtml !== original.bodyHtml ? draft.bodyHtml : undefined,
  isActive: draft.isActive !== original.isActive ? draft.isActive : undefined,
});

export const hasChanges = (patch: Record<string, unknown>) =>
  Object.values(patch).some((value) => value !== undefined);

export type TemplateErrorField = "subject" | "body";

export const splitTemplateError = (
  message: string,
): { field: TemplateErrorField | null; text: string } => {
  const match = /^(Subject|Body):\s*([\s\S]*)$/.exec(message);
  if (!match) return { field: null, text: message };
  return {
    field: match[1] === "Subject" ? "subject" : "body",
    text: match[2] || message,
  };
};
