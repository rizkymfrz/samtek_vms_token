import { http } from "@/lib/axios/browser-client";
import type { CreatePayload, UpdatePayload } from "../lib/edit-action";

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
