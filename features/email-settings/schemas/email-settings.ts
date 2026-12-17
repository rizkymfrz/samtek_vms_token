import { z } from "zod";

export const HOST_MAX = 255;
export const CREDENTIAL_MAX = 255;
export const FROM_MIN = 3;
export const FROM_MAX = 255;

export const emailSettingsSchema = z.object({
  isConfigured: z.boolean(),
  host: z.string().nullable(),
  port: z.number(),
  isSecure: z.boolean(),
  username: z.string().nullable(),
  hasPassword: z.boolean(),
  from: z.string().nullable(),
  isActive: z.boolean(),
  updatedAt: z.iso.datetime().nullable(),
});

export const emailSettingsResponseSchema = z.object({
  data: emailSettingsSchema,
});

export const updateEmailSettingsInputSchema = z
  .strictObject({
    host: z
      .string()
      .max(HOST_MAX)
      .regex(/^[A-Za-z0-9:.-]+$/)
      .optional(),
    port: z.number().int().min(1).max(65535).optional(),
    isSecure: z.boolean().optional(),
    username: z.string().min(1).max(CREDENTIAL_MAX).nullable().optional(),
    password: z.string().min(1).max(CREDENTIAL_MAX).nullable().optional(),
    from: z
      .string()
      .min(FROM_MIN)
      .max(FROM_MAX)
      .regex(/^[^\r\n]+$/)
      .optional(),
    isActive: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0);

export const sendTestInputSchema = z.strictObject({
  to: z.email().max(FROM_MAX),
});
