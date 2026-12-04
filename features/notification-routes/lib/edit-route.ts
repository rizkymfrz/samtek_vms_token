import { z } from "zod";
import { requiredText } from "@/lib/forms/required-text";
import type { RiskFilter, RouteRecord, RouteScope } from "../types";

export const MAX_TARGETS = 50;
export const MAX_COOLDOWN_SECONDS = 86_400;

export type Draft = {
  name: string;
  scope: RouteScope;
  groupId: string | null;
  serverId: string | null;
  deviceId: string | null;
  analyticId: string | null;
  kind: string | null;
  minRiskLevel: RiskFilter | null;
  cooldownSeconds: string;
  isActive: boolean;
  targetIds: string[];
};

export const SCOPE_LABEL: Record<RouteScope, string> = {
  global: "All edge servers",
  group: "Group",
  server: "Edge server",
  device: "Camera",
};

export const emptyDraft = (): Draft => ({
  name: "",
  scope: "server",
  groupId: null,
  serverId: null,
  deviceId: null,
  analyticId: null,
  kind: null,
  minRiskLevel: null,
  cooldownSeconds: "0",
  isActive: true,
  targetIds: [],
});

export const toDraft = (
  route: RouteRecord,
  deviceServer: (deviceId: string) => string | null,
): Draft => ({
  name: route.name,
  scope: route.scope,
  groupId: route.groupId,
  serverId:
    route.edgeServerId ??
    (route.deviceId ? deviceServer(route.deviceId) : null),
  deviceId: route.deviceId,
  analyticId: route.analyticId,
  kind: route.kind,
  minRiskLevel: route.minRiskLevel,
  cooldownSeconds: String(route.cooldownSeconds),
  isActive: route.isActive,
  targetIds: route.targets.map((target) => target.contactChannelId),
});

export const routeDraftSchema = z
  .object({
    name: requiredText("Route name", 100),
    scope: z.enum(["device", "server", "group", "global"]),
    groupId: z.string().nullable(),
    serverId: z.string().nullable(),
    deviceId: z.string().nullable(),
    analyticId: z.string().nullable(),
    kind: z.string().nullable(),
    minRiskLevel: z.enum(["low", "medium", "high"]).nullable(),
    cooldownSeconds: z
      .string()
      .refine(
        (value) => /^\d+$/.test(value.trim()),
        "Cooldown must be a whole number.",
      )
      .refine(
        (value) => Number(value) <= MAX_COOLDOWN_SECONDS,
        `Cooldown can be at most ${MAX_COOLDOWN_SECONDS} seconds.`,
      ),
    isActive: z.boolean(),
    targetIds: z
      .array(z.string())
      .max(MAX_TARGETS, `A route can have at most ${MAX_TARGETS} recipients.`),
  })
  .superRefine((draft, context) => {
    const missing = (
      path: "groupId" | "serverId" | "deviceId",
      label: string,
    ) =>
      context.addIssue({
        code: "custom",
        path: [path],
        message: `${label} is required.`,
      });
    if (draft.scope === "group" && !draft.groupId) missing("groupId", "Group");
    if (
      (draft.scope === "server" || draft.scope === "device") &&
      !draft.serverId
    ) {
      missing("serverId", "Edge server");
    }
    if (draft.scope === "device" && !draft.deviceId) {
      missing("deviceId", "Camera");
    }
  });

export const isServerFamily = (scope: RouteScope) =>
  scope === "server" || scope === "device";

export const toCreatePayload = (draft: Draft) => ({
  name: draft.name.trim(),
  analyticId: draft.analyticId ?? undefined,
  kind: draft.kind ?? undefined,
  minRiskLevel: draft.minRiskLevel ?? undefined,
  cooldownSeconds: Number(draft.cooldownSeconds),
  isActive: draft.isActive,
  ...(draft.scope === "group" ? { groupId: draft.groupId ?? undefined } : {}),
  ...(draft.scope === "device"
    ? { deviceId: draft.deviceId ?? undefined }
    : {}),
});

export const toUpdatePayload = (draft: Draft, original: RouteRecord) => ({
  name: draft.name.trim() !== original.name ? draft.name.trim() : undefined,
  analyticId:
    draft.analyticId !== original.analyticId ? draft.analyticId : undefined,
  kind: draft.kind !== original.kind ? draft.kind : undefined,
  minRiskLevel:
    draft.minRiskLevel !== original.minRiskLevel
      ? draft.minRiskLevel
      : undefined,
  cooldownSeconds:
    Number(draft.cooldownSeconds) !== original.cooldownSeconds
      ? Number(draft.cooldownSeconds)
      : undefined,
  isActive: draft.isActive !== original.isActive ? draft.isActive : undefined,
});

export const hasChanges = (payload: Record<string, unknown>) =>
  Object.values(payload).some((value) => value !== undefined);

export const sameTargets = (draft: Draft, original: RouteRecord) => {
  const before = new Set(original.targets.map((t) => t.contactChannelId));
  return (
    before.size === draft.targetIds.length &&
    draft.targetIds.every((id) => before.has(id))
  );
};
