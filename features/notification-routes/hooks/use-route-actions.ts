"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/config/query";
import { messageOf } from "@/lib/axios/browser-client";
import {
  type Draft,
  hasChanges,
  sameTargets,
  toCreatePayload,
  toUpdatePayload,
} from "../lib/edit-route";
import {
  createRoute,
  deleteRoute,
  replaceTargets,
  serverOfRoute,
  updateRoute,
} from "../services/route-api";
import type { RouteRecord, RoutesData } from "../types";

export const useRouteActions = (devices: RoutesData["devices"]) => {
  const queryClient = useQueryClient();
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.notificationRoutes });
  const deviceServer = (deviceId: string) =>
    devices.find((device) => device.id === deviceId)?.serverId ?? null;
  const save = useMutation({
    mutationFn: async ({
      draft,
      original,
    }: {
      draft: Draft;
      original: RouteRecord | null;
    }): Promise<{ warning: string | null }> => {
      if (original) {
        const serverId = serverOfRoute(original, deviceServer);
        const patch = toUpdatePayload(draft, original);
        if (hasChanges(patch)) {
          await updateRoute(original.scope, serverId, original.id, patch);
        }
        if (!sameTargets(draft, original)) {
          await replaceTargets(
            original.scope,
            serverId,
            original.id,
            draft.targetIds,
          );
        }
        return { warning: null };
      }
      const id = await createRoute(
        draft.scope,
        draft.serverId,
        toCreatePayload(draft),
      );
      if (draft.targetIds.length === 0) return { warning: null };
      try {
        await replaceTargets(draft.scope, draft.serverId, id, draft.targetIds);
      } catch (error) {
        return {
          warning: `Route added, but the recipients were not saved: ${messageOf(error)}`,
        };
      }
      return { warning: null };
    },
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: (route: RouteRecord) =>
      deleteRoute(route.scope, serverOfRoute(route, deviceServer), route.id),
    onSuccess: refresh,
  });
  const toggle = useMutation({
    mutationFn: (route: RouteRecord) =>
      updateRoute(route.scope, serverOfRoute(route, deviceServer), route.id, {
        isActive: !route.isActive,
      }),
    onSettled: refresh,
  });
  return {
    save,
    remove,
    toggle,
    saveError: save.error ? messageOf(save.error) : null,
    removeError: remove.error ? messageOf(remove.error) : null,
    toggleError: toggle.error ? messageOf(toggle.error) : null,
  };
};
