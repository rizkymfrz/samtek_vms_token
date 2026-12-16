import { z } from "zod";

export const ALERT_EXPORT_PDF_PART_ROWS = 500;
export const NOTE_MAX_LENGTH = 500;
export const ALERT_EXPORT_EXCEL_IMAGE_MAX_ROWS = 3000;
const time = z.coerce.number().int().positive();

export const alertExportQuerySchema = z
  .object({
    format: z.enum(["xlsx", "pdf"]).default("xlsx"),
    since: time,
    until: time.nullable().default(null),
    note: z.string().max(NOTE_MAX_LENGTH).default(""),
    risk: z.string().max(16).default("all"),
    title: z.string().max(255).default("all"),
    camera: z.string().max(255).default("all"),
    query: z.string().max(255).default(""),
  })
  .refine(({ since, until }) => until === null || since < until);

export type AlertExportQuery = z.output<typeof alertExportQuerySchema>;
export type AlertExportFilters = Omit<AlertExportQuery, "format" | "note">;
export type AlertExportFormat = AlertExportQuery["format"];
