import { http } from "@/lib/axios/browser-client";
import {
  isServerFamily,
  type toCreatePayload,
  type toUpdatePayload,
} from "../lib/edit-route";
import type { RouteRecord, RouteScope } from "../types";

type CreatePayload = ReturnType<typeof toCreatePayload>;
type UpdatePayload = Partial<ReturnType<typeof toUpdatePayload>>;

const base = (scope: RouteScope, serverId: string | null) =>
  isServerFamily(scope)
    ? `/api/edge-servers/${serverId}/notification-routes`
    : "/api/notification-routes";

export const serverOfRoute = (
  route: RouteRecord,
  deviceServer: (deviceId: string) => string | null,
) =>
  route.edgeServerId ?? (route.deviceId ? deviceServer(route.deviceId) : null);

export const createRoute = async (
  scope: RouteScope,
  serverId: string | null,
  payload: CreatePayload,
) => (await http.post<{ id: string }>(base(scope, serverId), payload)).data.id;

export const updateRoute = async (
  scope: RouteScope,
  serverId: string | null,
  id: string,
  payload: UpdatePayload,
) => {
  await http.patch(`${base(scope, serverId)}/${id}`, payload);
};

export const replaceTargets = async (
  scope: RouteScope,
  serverId: string | null,
  id: string,
  contactChannelIds: string[],
) => {
  await http.put(`${base(scope, serverId)}/${id}/targets`, {
    contactChannelIds,
  });
};

export const deleteRoute = async (
  scope: RouteScope,
  serverId: string | null,
  id: string,
) => {
  await http.delete(`${base(scope, serverId)}/${id}`);
};
