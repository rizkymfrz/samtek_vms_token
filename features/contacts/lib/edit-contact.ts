import { z } from "zod";
import { requiredText } from "@/lib/forms/required-text";
import type { ChannelKind, ContactChannel, ContactRecord } from "../types";

export const MAX_CHANNELS = 10;

export type ChannelDraft = {
  id: string | null;
  channel: ChannelKind;
  address: string;
  isActive: boolean;
};

export type Draft = {
  name: string;
  userId: string | null;
  isActive: boolean;
  channels: ChannelDraft[];
};

export const CHANNEL_LABEL: Record<ChannelKind, string> = {
  whatsapp: "WhatsApp",
  telegram: "Telegram",
  email: "Email",
};

export const ADDRESS_HINT: Record<ChannelKind, string> = {
  whatsapp: "e.g. +628123456789",
  telegram: "e.g. -1001234567890",
  email: "e.g. pos@company.com",
};

const ADDRESS_ERROR: Record<ChannelKind, string> = {
  whatsapp: "Enter a number with a country code, 8 to 15 digits.",
  telegram: "Enter the numeric chat ID, not a username.",
  email: "Enter a valid email address.",
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const normalizeAddress = (channel: ChannelKind, raw: string) => {
  const value = raw.trim();
  if (channel === "email") {
    const email = value.toLowerCase();
    return email.length <= 254 && EMAIL.test(email) ? email : null;
  }
  if (channel === "telegram") return /^-?\d{1,20}$/.test(value) ? value : null;
  const digits = value.replace(/[\s\-()]/g, "").replace(/^\+/, "");
  const full = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return /^\d{8,15}$/.test(full) ? full : null;
};

export const emptyChannel = (): ChannelDraft => ({
  id: null,
  channel: "whatsapp",
  address: "",
  isActive: true,
});

export const emptyDraft = (): Draft => ({
  name: "",
  userId: null,
  isActive: true,
  channels: [],
});

const toChannelDraft = (channel: ContactChannel): ChannelDraft => ({
  id: channel.id,
  channel: channel.channel,
  address: channel.address,
  isActive: channel.isActive,
});

export const toDraft = (contact: ContactRecord): Draft => ({
  name: contact.name,
  userId: contact.userId,
  isActive: contact.isActive,
  channels: contact.channels.map(toChannelDraft),
});

export const contactDraftSchema = z
  .object({
    name: requiredText("Contact name", 100),
    userId: z.string().nullable(),
    isActive: z.boolean(),
    channels: z
      .array(
        z.object({
          id: z.string().nullable(),
          channel: z.enum(["whatsapp", "telegram", "email"]),
          address: z.string(),
          isActive: z.boolean(),
        }),
      )
      .max(
        MAX_CHANNELS,
        `A contact can have at most ${MAX_CHANNELS} channels.`,
      ),
  })
  .superRefine((draft, context) => {
    const seen = new Set<string>();
    draft.channels.forEach((row, index) => {
      const address = normalizeAddress(row.channel, row.address);
      const path = ["channels", index, "address"];
      if (row.address.trim() === "") {
        context.addIssue({
          code: "custom",
          path,
          message: "Address is required.",
        });
        return;
      }
      if (address === null) {
        context.addIssue({
          code: "custom",
          path,
          message: ADDRESS_ERROR[row.channel],
        });
        return;
      }
      const key = `${row.channel}:${address}`;
      if (seen.has(key)) {
        context.addIssue({
          code: "custom",
          path,
          message: "This address is already listed.",
        });
      }
      seen.add(key);
    });
  });

export const toCreatePayload = (draft: Draft) => ({
  name: draft.name.trim(),
  userId: draft.userId ?? undefined,
  isActive: draft.isActive,
});

export const toUpdatePayload = (draft: Draft, original: ContactRecord) => ({
  name: draft.name.trim() !== original.name ? draft.name.trim() : undefined,
  userId: draft.userId !== original.userId ? draft.userId : undefined,
  isActive: draft.isActive !== original.isActive ? draft.isActive : undefined,
});

export const hasChanges = (payload: Record<string, unknown>) =>
  Object.values(payload).some((value) => value !== undefined);

export const channelPlan = (draft: Draft, original: ContactRecord | null) => {
  const kept = new Map(
    draft.channels.filter((row) => row.id).map((row) => [row.id, row]),
  );
  const before = original?.channels ?? [];
  return {
    remove: before.filter((channel) => !kept.has(channel.id)),
    change: before.flatMap((channel) => {
      const row = kept.get(channel.id);
      if (!row) return [];
      const address = normalizeAddress(row.channel, row.address);
      const patch = {
        address:
          address !== null && address !== channel.address ? address : undefined,
        isActive: row.isActive !== channel.isActive ? row.isActive : undefined,
      };
      return hasChanges(patch) ? [{ id: channel.id, patch }] : [];
    }),
    add: draft.channels.filter((row) => row.id === null),
  };
};
