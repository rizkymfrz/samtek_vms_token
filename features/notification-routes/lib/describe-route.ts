import { SCOPE_LABEL } from "./edit-route";
import type { RouteRecord, RoutesData } from "../types";

export const scopeTarget = (
  route: RouteRecord,
  data: Pick<RoutesData, "servers" | "groups" | "devices">,
) => {
  const name = (items: { id: string; name: string }[], id: string | null) =>
    items.find((item) => item.id === id)?.name ?? "Unknown";
  if (route.scope === "global") return null;
  if (route.scope === "group") return name(data.groups, route.groupId);
  if (route.scope === "server") return name(data.servers, route.edgeServerId);
  return name(data.devices, route.deviceId);
};

export const scopeLabel = (route: RouteRecord) => SCOPE_LABEL[route.scope];

export const cooldownLabel = (seconds: number) => {
  if (seconds === 0) return "None";
  if (seconds % 3600 === 0) return `${seconds / 3600}h`;
  if (seconds % 60 === 0) return `${seconds / 60}m`;
  return `${seconds}s`;
};
