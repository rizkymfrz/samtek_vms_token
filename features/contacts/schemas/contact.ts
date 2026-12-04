import { z } from "zod";

export const CHANNEL_KINDS = ["whatsapp", "telegram", "email"] as const;

export const channelSchema = z.object({
  id: z.coerce.string(),
  contactId: z.coerce.string(),
  channel: z.enum(CHANNEL_KINDS),
  address: z.string(),
  isActive: z.boolean(),
  verifiedAt: z.iso.datetime().nullable(),
});

export const contactSchema = z.object({
  id: z.coerce.string(),
  name: z.string(),
  userId: z.coerce.string().nullable(),
  isActive: z.boolean(),
  channels: z.array(channelSchema),
  createdAt: z.iso.datetime(),
});

export const userOptionSchema = z.object({
  id: z.coerce.string(),
  username: z.string(),
});

export const contactResponseSchema = z.object({ data: contactSchema });
export const channelResponseSchema = z.object({ data: channelSchema });

export const createContactInputSchema = z.strictObject({
  name: z.string().min(1).max(100),
  userId: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const updateContactInputSchema = z.strictObject({
  name: z.string().min(1).max(100).optional(),
  userId: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
});

export const createChannelInputSchema = z.strictObject({
  channel: z.enum(CHANNEL_KINDS),
  address: z.string().min(1).max(255),
  isActive: z.boolean().optional(),
});

export const updateChannelInputSchema = z.strictObject({
  address: z.string().min(1).max(255).optional(),
  isActive: z.boolean().optional(),
});
