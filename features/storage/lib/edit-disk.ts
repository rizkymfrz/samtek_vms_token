import { z } from "zod";
import { requiredText } from "@/lib/forms/required-text";
import type { AllowedDisk } from "../types";

export type Draft = {
  serverId: string | null;
  uuid: string;
  name: string;
  isEnabled: boolean;
};

export const emptyDraft = (serverId: string | null = null): Draft => ({
  serverId,
  uuid: "",
  name: "",
  isEnabled: true,
});

export const toDraft = (disk: AllowedDisk): Draft => ({
  serverId: disk.edgeServerId,
  uuid: disk.uuid,
  name: disk.name ?? "",
  isEnabled: disk.isEnabled,
});

export const diskDraftSchema = (editing: boolean) =>
  z.object({
    serverId: z
      .string()
      .nullable()
      .refine((value) => editing || value !== null, "Edge server is required."),
    uuid: requiredText("Disk ID", 64).refine(
      (value) => /^[A-Za-z0-9-]*$/.test(value.trim()),
      "Disk ID can only have letters, digits and hyphens.",
    ),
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
