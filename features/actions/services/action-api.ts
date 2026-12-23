import { http } from "@/lib/axios/browser-client";
import type { CreatePayload, UpdatePayload } from "../lib/edit-action";
import type { ActionCallsData, ActionTestCall } from "../types";

const path = (serverId: string, id?: string) =>
  `/api/edge-servers/${serverId}/actions${id ? `/${id}` : ""}`;

export const createAction = async (
  serverId: string,
  payload: CreatePayload,
) => {
  await http.post(path(serverId), payload);
};

export const updateAction = async (
  serverId: string,
  id: string,
  payload: UpdatePayload,
) => {
  await http.patch(path(serverId, id), payload);
};

export const deleteAction = async (serverId: string, id: string) => {
  await http.delete(path(serverId, id));
};

export const testAction = async (serverId: string, id: string) =>
  (
    await http.post<{ calls: ActionTestCall[] }>(
      `${path(serverId, id)}/test-calls`,
      undefined,
      { timeout: 70_000 },
    )
  ).data.calls;

export const releaseAction = async (serverId: string, id: string) =>
  (
    await http.post<{ calls: ActionTestCall[] }>(
      `${path(serverId, id)}/release-calls`,
      undefined,
      { timeout: 70_000 },
    )
  ).data.calls;

export const fetchActionCalls = async () =>
  (await http.get<ActionCallsData>("/api/action-calls")).data;
