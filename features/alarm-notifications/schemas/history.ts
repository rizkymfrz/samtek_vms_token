import { z } from "zod";

export const deliverySchema = z.object({
  id: z.coerce.string(),
  contactChannelId: z.coerce.string(),
  channel: z.string(),
  address: z.string(),
  status: z.enum(["pending", "sent", "skipped", "failed", "expired"]),
  attempts: z.number().int(),
  lastError: z.string().nullable(),
  sentAt: z.iso.datetime().nullable(),
  expiresAt: z.iso.datetime(),
});

export const alarmNotificationSchema = z.object({
  id: z.coerce.string(),
  eventId: z.string(),
  deviceId: z.coerce.string(),
  analyticId: z.string(),
  kind: z.string(),
  perimeterName: z.string().nullable(),
  title: z.string(),
  riskLevel: z.enum(["low", "medium", "high"]),
  objectLabel: z.string(),
  occurredAt: z.iso.datetime(),
  deliveries: z.array(deliverySchema),
});

export const historyListSchema = z.object({
  data: z.array(alarmNotificationSchema),
  meta: z.object({ total: z.number().int().nonnegative() }),
});
