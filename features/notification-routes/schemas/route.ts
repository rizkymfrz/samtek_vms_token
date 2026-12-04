import { z } from "zod";

const riskSchema = z.enum(["low", "medium", "high"]);

export const targetSchema = z.object({
  contactChannelId: z.coerce.string(),
  contactId: z.coerce.string(),
  contactName: z.string(),
  channel: z.string(),
  address: z.string(),
  isActive: z.boolean(),
});

export const routeSchema = z.object({
  id: z.coerce.string(),
  name: z.string(),
  scope: z.enum(["device", "server", "group", "global"]),
  groupId: z.coerce.string().nullable(),
  edgeServerId: z.coerce.string().nullable(),
  deviceId: z.coerce.string().nullable(),
  analyticId: z.string().nullable(),
  kind: z.string().nullable(),
  minRiskLevel: riskSchema.nullable(),
  cooldownSeconds: z.number().int(),
  isActive: z.boolean(),
  targets: z.array(targetSchema),
  createdAt: z.iso.datetime(),
});

export const groupOptionSchema = z.object({
  id: z.coerce.string(),
  name: z.string(),
});

export const routeResponseSchema = z.object({ data: routeSchema });

const filters = {
  name: z.string().min(1).max(100),
  analyticId: z.string().min(1).max(100).optional(),
  kind: z.string().min(1).max(100).optional(),
  minRiskLevel: riskSchema.optional(),
  cooldownSeconds: z.number().int().min(0).max(86_400).optional(),
  isActive: z.boolean().optional(),
};

export const createPlatformRouteInputSchema = z.strictObject({
  ...filters,
  groupId: z.string().optional(),
});

export const createServerRouteInputSchema = z.strictObject({
  ...filters,
  deviceId: z.string().optional(),
});

export const updateRouteInputSchema = z.strictObject({
  name: filters.name.optional(),
  analyticId: z.string().min(1).max(100).nullable().optional(),
  kind: z.string().min(1).max(100).nullable().optional(),
  minRiskLevel: riskSchema.nullable().optional(),
  cooldownSeconds: filters.cooldownSeconds,
  isActive: filters.isActive,
});

export const replaceTargetsInputSchema = z.strictObject({
  contactChannelIds: z.array(z.string()).max(50),
});
