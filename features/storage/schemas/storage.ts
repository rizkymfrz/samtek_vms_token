import { z } from "zod";

const bytes = z.number().int().nonnegative();

export const allowedDiskSchema = z.object({
  id: z.coerce.string(),
  edgeServerId: z.coerce.string(),
  uuid: z.string(),
  name: z.string().nullable(),
  isEnabled: z.boolean(),
  applyStatus: z.enum(["applied", "rejected"]).nullable().catch(null),
  applyError: z
    .object({
      code: z.string(),
      field: z.string().nullable(),
      message: z.string(),
    })
    .nullable()
    .catch(null),
  createdAt: z.iso.datetime(),
});

export const SCHEDULE_PATTERN = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
export const RETENTION_DAYS_MAX = 3650;
export const RESERVE_MB_MAX = 10_485_760;

export const backupSettingsSchema = z.object({
  schedule: z.string().regex(SCHEDULE_PATTERN),
  isKeepMounted: z.boolean(),
  retentionDays: z.number().int().min(0).max(RETENTION_DAYS_MAX),
  reserveMb: z.number().int().min(0).max(RESERVE_MB_MAX),
});

export const backupSettingsResponseSchema = z.object({
  data: backupSettingsSchema,
});

export const updateSettingsInputSchema = z.strictObject({
  schedule: z.string().regex(SCHEDULE_PATTERN).optional(),
  isKeepMounted: z.boolean().optional(),
  retentionDays: z.number().int().min(0).max(RETENTION_DAYS_MAX).optional(),
  reserveMb: z.number().int().min(0).max(RESERVE_MB_MAX).optional(),
});

export const backupReportSchema = z.object({
  state: z.enum([
    "disabled",
    "idle",
    "waiting_for_disk",
    "running",
    "disk_full",
    "failed",
  ]),
  reason: z.string().nullable(),
  disk: z
    .object({
      mount: z.string(),
      filesystem: z.string(),
      freeBytes: bytes,
      totalBytes: bytes,
    })
    .nullable(),
  lastSuccessAt: z.iso.datetime().nullable(),
  nextRunAt: z.iso.datetime().nullable(),
  copiedFiles: bytes,
  copiedBytes: bytes,
  presentFiles: bytes.nullish().transform((value) => value ?? null),
  presentBytes: bytes.nullish().transform((value) => value ?? null),
  skippedCount: bytes,
  settings: backupSettingsSchema.nullable().catch(null),
  reportedAt: z.iso.datetime(),
});

export const backupReportResponseSchema = z.object({
  data: backupReportSchema.nullable(),
});

const edgeDiskSchema = z.object({
  device: z.string().optional(),
  uuid: z.string().optional(),
  label: z.string().optional(),
  filesystem: z.string(),
  mounted: z.boolean(),
  mount: z.string().optional(),
  prepared: z.boolean().optional(),
  usable: z.boolean().optional(),
  problem: z.string().optional(),
  total_bytes: bytes,
  free_bytes: bytes.optional(),
});

export const edgeDisksResponseSchema = z.object({
  disks: z.array(edgeDiskSchema),
});

export type EdgeDisk = z.output<typeof edgeDiskSchema>;

const uuid = z.string().regex(/^[A-Za-z0-9-]{1,64}$/);
const name = z.string().min(1).max(64);

export const createDiskInputSchema = z.strictObject({
  uuid,
  name: name.optional(),
  isEnabled: z.boolean().optional(),
});

export const updateDiskInputSchema = z.strictObject({
  name: name.nullable().optional(),
  isEnabled: z.boolean().optional(),
});

export const diskResponseSchema = z.object({ data: allowedDiskSchema });

export const prepareInputSchema = z.strictObject({
  mount: z.string().min(1).max(512),
});
