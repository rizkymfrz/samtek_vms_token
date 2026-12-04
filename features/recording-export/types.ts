import type { z } from "zod";
import type { edgeExportResponseSchema } from "./schemas/export";

export type ExportJob = z.output<typeof edgeExportResponseSchema>;
export type ExportStream = "main" | "sub" | "third";
