import { z } from "zod";

export const nvrSchema = z.object({
  id: z.coerce.string(),
  edgeServerId: z.coerce.string(),
  name: z.string(),
  isEnabled: z.boolean(),
  host: z.string(),
  port: z.number().int(),
  username: z.string().nullable(),
  hasPassword: z.boolean(),
  timeZone: z.string().nullable(),
  maxChannels: z.number().int(),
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

const ipv4 = z
  .string()
  .regex(/^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/);

const nvrFields = {
  name: z.string().min(1).max(100),
  host: ipv4,
  port: z.number().int().min(1).max(65535),
  maxChannels: z.number().int().min(1).max(256),
  isEnabled: z.boolean(),
};

export const createNvrInputSchema = z.strictObject({
  ...nvrFields,
  username: z.string().min(1).max(100).optional(),
  password: z.string().min(1).max(255).optional(),
  timeZone: z.string().min(1).max(64).optional(),
});

export const updateNvrInputSchema = z.strictObject({
  name: nvrFields.name.optional(),
  host: nvrFields.host.optional(),
  port: nvrFields.port.optional(),
  maxChannels: nvrFields.maxChannels.optional(),
  isEnabled: nvrFields.isEnabled.optional(),
  username: z.string().min(1).max(100).nullable().optional(),
  password: z.string().min(1).max(255).nullable().optional(),
  timeZone: z.string().min(1).max(64).nullable().optional(),
});

export const nvrResponseSchema = z.object({ data: nvrSchema });
