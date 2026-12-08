import { z } from "zod";

export const SUBJECT_MAX = 255;
export const BODY_MAX = 60_000;

const slug = z
  .string()
  .regex(/^[a-z0-9][a-z0-9_.-]{0,63}$/, "Use lowercase letters and digits");

export const templateSchema = z.object({
  id: z.coerce.string(),
  analyticId: z.string(),
  kind: z.string().nullable(),
  subjectTemplate: z.string(),
  bodyHtml: z.string(),
  isActive: z.boolean(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime().nullable(),
});

export const templateResponseSchema = z.object({ data: templateSchema });

export const defaultResponseSchema = z.object({
  data: z.object({ subjectTemplate: z.string(), bodyHtml: z.string() }),
});

export const previewResponseSchema = z.object({
  data: z.object({ subject: z.string(), html: z.string() }),
});

const subjectTemplate = z.string().min(1).max(SUBJECT_MAX);
const bodyHtml = z.string().min(1).max(BODY_MAX);

export const createTemplateInputSchema = z.strictObject({
  analyticId: slug,
  kind: slug.optional(),
  subjectTemplate,
  bodyHtml,
  isActive: z.boolean().optional(),
});

export const updateTemplateInputSchema = z
  .strictObject({
    subjectTemplate: subjectTemplate.optional(),
    bodyHtml: bodyHtml.optional(),
    isActive: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0);

export const previewInputSchema = z.strictObject({
  subjectTemplate: z.string().max(SUBJECT_MAX),
  bodyHtml: z.string().max(BODY_MAX),
  analyticId: slug.optional(),
  kind: slug.optional(),
  detail: z
    .record(z.string(), z.union([z.string(), z.number(), z.boolean()]))
    .optional(),
});
