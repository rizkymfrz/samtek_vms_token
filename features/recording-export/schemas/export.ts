import { z } from "zod";

export const EXPORT_ID = /^[A-Za-z0-9-]+$/;
export const EXPORT_MAX_MS = 31 * 24 * 60 * 60 * 1000;
export const MAX_EXPORT_CAMERAS = 9;
export const ZIP_MAX_BYTES = 4_000_000_000;

export const zipItemsSchema = z
  .array(
    z.object({
      edgeId: z.string().min(1),
      exportId: z.string().regex(EXPORT_ID),
      name: z.string().min(1).max(120),
    }),
  )
  .min(1)
  .max(MAX_EXPORT_CAMERAS);

export const exportRequestSchema = z.object({
  edgeId: z.string().min(1),
  deviceId: z.string().min(1),
  stream: z.enum(["main", "sub", "third"]),
  since: z.iso.datetime(),
  until: z.iso.datetime(),
});

const edgeExportSchema = z.object({
  export_id: z.string(),
  status: z.enum(["pending", "ready", "failed"]),
  duration_seconds: z.number().nonnegative().optional(),
  estimated_bytes: z.number().int().nonnegative(),
  bytes: z.number().int().nonnegative().optional(),
  progress_seconds: z.number().nonnegative(),
  problem: z.string().optional(),
});

export const edgeExportResponseSchema = z
  .object({ export: edgeExportSchema })
  .transform(({ export: job }) => ({
    id: job.export_id,
    status: job.status,
    durationSeconds: job.duration_seconds ?? null,
    estimatedBytes: job.estimated_bytes,
    bytes: job.bytes ?? null,
    progressSeconds: job.progress_seconds,
    problem: job.problem ?? null,
  }));
