import { z } from "zod";
import { requiredText } from "@/lib/forms/required-text";
import { CREDENTIAL_MAX, FROM_MAX, HOST_MAX } from "../schemas/email-settings";
import type { EmailSettings, UpdateEmailSettingsInput } from "../types";

export type Draft = {
  host: string;
  port: string;
  isSecure: boolean;
  username: string;
  password: string;
  from: string;
  isActive: boolean;
};

export const DEFAULT_PORT = 587;

export const toDraft = (settings: EmailSettings): Draft => ({
  host: settings.host ?? "",
  port: String(settings.port),
  isSecure: settings.isSecure,
  username: settings.username ?? "",
  password: "",
  from: settings.from ?? "",
  isActive: settings.isConfigured ? settings.isActive : true,
});

export const draftSchema = (hasPassword: boolean) =>
  z
    .object({
      host: requiredText("Host", HOST_MAX).refine(
        (value) => /^[A-Za-z0-9:.-]+$/.test(value.trim()),
        "Host must be a host name or an IP address.",
      ),
      port: z
        .string()
        .refine(
          (value) =>
            /^\d+$/.test(value.trim()) &&
            Number(value) >= 1 &&
            Number(value) <= 65535,
          "Port must be between 1 and 65535.",
        ),
      isSecure: z.boolean(),
      username: z
        .string()
        .refine(
          (value) => value.trim().length <= CREDENTIAL_MAX,
          `Username can be at most ${CREDENTIAL_MAX} characters.`,
        ),
      password: z
        .string()
        .refine(
          (value) => value.length <= CREDENTIAL_MAX,
          `Password can be at most ${CREDENTIAL_MAX} characters.`,
        ),
      from: requiredText("Sender", FROM_MAX).refine(
        (value) => value.trim().length >= 3,
        "Sender is required.",
      ),
      isActive: z.boolean(),
    })
    .refine(
      (draft) =>
        draft.username.trim() === "" || draft.password !== "" || hasPassword,
      { path: ["password"], message: "Password is required with a username." },
    );

export const toPayload = (
  draft: Draft,
  original: EmailSettings,
): UpdateEmailSettingsInput => {
  const username = draft.username.trim();
  const payload: UpdateEmailSettingsInput = {};
  const host = draft.host.trim();
  const port = Number(draft.port);
  const from = draft.from.trim();
  if (host !== original.host) payload.host = host;
  if (port !== original.port) payload.port = port;
  if (draft.isSecure !== original.isSecure) payload.isSecure = draft.isSecure;
  if (username !== (original.username ?? "")) {
    payload.username = username === "" ? null : username;
  }
  if (draft.password !== "" && username !== "")
    payload.password = draft.password;
  if (from !== original.from) payload.from = from;
  if (draft.isActive !== original.isActive) payload.isActive = draft.isActive;
  return payload;
};
