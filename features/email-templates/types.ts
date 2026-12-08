import type { z } from "zod";
import type {
  createTemplateInputSchema,
  previewInputSchema,
  templateSchema,
  updateTemplateInputSchema,
} from "./schemas/template";

export type TemplateRecord = z.output<typeof templateSchema>;
export type CreateTemplateInput = z.input<typeof createTemplateInputSchema>;
export type UpdateTemplateInput = z.input<typeof updateTemplateInputSchema>;
export type PreviewInput = z.input<typeof previewInputSchema>;
export type DefaultTemplate = { subjectTemplate: string; bodyHtml: string };
export type PreviewResult = { subject: string; html: string };
