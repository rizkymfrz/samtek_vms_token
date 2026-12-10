import { z } from "zod";
import { requiredText } from "@/lib/forms/required-text";
import type { NvrRecord } from "../types";

export type Draft = {
  serverId: string | null;
  name: string;
  host: string;
  port: string;
  username: string;
  password: string;
  timeZone: string;
  maxChannels: string;
  isEnabled: boolean;
};

export const emptyDraft = (): Draft => ({
  serverId: null,
  name: "",
  host: "",
  port: "80",
  username: "",
  password: "",
  timeZone: "",
  maxChannels: "64",
  isEnabled: true,
});

export const toDraft = (nvr: NvrRecord): Draft => ({
  serverId: nvr.edgeServerId,
  name: nvr.name,
  host: nvr.host,
  port: String(nvr.port),
  username: nvr.username ?? "",
  password: "",
  timeZone: nvr.timeZone ?? "",
  maxChannels: String(nvr.maxChannels),
  isEnabled: nvr.isEnabled,
});

const IPV4 =
  /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/;

const whole = (label: string, min: number, max: number) =>
  z
    .string()
    .refine(
      (value) => /^\d+$/.test(value.trim()),
      `${label} must be a whole number.`,
    )
    .refine(
      (value) => Number(value) >= min && Number(value) <= max,
      `${label} must be between ${min} and ${max}.`,
    );

export const nvrDraftSchema = (editing: boolean) =>
  z.object({
    serverId: z
      .string()
      .nullable()
      .refine((value) => editing || value !== null, "Edge server is required."),
    name: requiredText("NVR name", 100),
    host: z
      .string()
      .refine((value) => value.trim() !== "", "Address is required.")
      .refine(
        (value) => IPV4.test(value.trim()),
        "Enter an IPv4 address, e.g. 192.168.77.6.",
      ),
    port: whole("Port", 1, 65535),
    username: z
      .string()
      .refine(
        (value) => value.trim().length <= 100,
        "Username can be at most 100 characters.",
      ),
    password: z
      .string()
      .refine(
        (value) => value.length <= 255,
        "Password can be at most 255 characters.",
      ),
    timeZone: z
      .string()
      .refine(
        (value) => value.trim().length <= 64,
        "Time zone can be at most 64 characters.",
      ),
    maxChannels: whole("Channels", 1, 256),
    isEnabled: z.boolean(),
  });

export const toCreatePayload = (draft: Draft) => ({
  name: draft.name.trim(),
  host: draft.host.trim(),
  port: Number(draft.port),
  username: draft.username.trim() || undefined,
  password: draft.password || undefined,
  timeZone: draft.timeZone.trim() || undefined,
  maxChannels: Number(draft.maxChannels),
  isEnabled: draft.isEnabled,
});

export const toUpdatePayload = (draft: Draft, original: NvrRecord) => {
  const username = draft.username.trim() || null;
  const timeZone = draft.timeZone.trim() || null;
  return {
    name: draft.name.trim() !== original.name ? draft.name.trim() : undefined,
    host: draft.host.trim() !== original.host ? draft.host.trim() : undefined,
    port: Number(draft.port) !== original.port ? Number(draft.port) : undefined,
    username: username !== original.username ? username : undefined,
    password: draft.password ? draft.password : undefined,
    timeZone: timeZone !== original.timeZone ? timeZone : undefined,
    maxChannels:
      Number(draft.maxChannels) !== original.maxChannels
        ? Number(draft.maxChannels)
        : undefined,
    isEnabled:
      draft.isEnabled !== original.isEnabled ? draft.isEnabled : undefined,
  };
};

export const hasChanges = (payload: Record<string, unknown>) =>
  Object.values(payload).some((value) => value !== undefined);
