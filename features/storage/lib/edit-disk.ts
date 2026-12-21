import { z } from "zod";
import type { AllowedDisk } from "../types";

export type Draft = {
  uuid: string;
  name: string;
  isEnabled: boolean;
};

export const newDraft = (uuid: string, label: string | null): Draft => ({
  uuid,
  name: label?.trim().slice(0, 64) ?? "",
  isEnabled: true,
});

export const toDraft = (disk: AllowedDisk): Draft => ({
  uuid: disk.uuid,
  name: disk.name ?? "",
  isEnabled: disk.isEnabled,
});

export const diskDraftSchema = z.object({
  uuid: z.string(),
  name: z
    .string()
    .refine(
      (value) => value.trim().length <= 64,
      "Disk name can be at most 64 characters.",
    ),
  isEnabled: z.boolean(),
});

export const toCreatePayload = (draft: Draft) => ({
  uuid: draft.uuid.trim(),
  name: draft.name.trim() || undefined,
  isEnabled: draft.isEnabled,
});

export const toUpdatePayload = (draft: Draft, original: AllowedDisk) => {
  const name = draft.name.trim() || null;
  return {
    name: name !== original.name ? name : undefined,
    isEnabled:
      draft.isEnabled !== original.isEnabled ? draft.isEnabled : undefined,
  };
};

export const hasChanges = (payload: Record<string, unknown>) =>
  Object.values(payload).some((value) => value !== undefined);
