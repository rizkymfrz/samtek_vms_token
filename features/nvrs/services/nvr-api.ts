import { http } from "@/lib/axios/browser-client";
import type { toCreatePayload, toUpdatePayload } from "../lib/edit-nvr";

type CreatePayload = ReturnType<typeof toCreatePayload>;
type UpdatePayload = ReturnType<typeof toUpdatePayload>;

const path = (serverId: string, id?: string) =>
  `/api/edge-servers/${serverId}/nvrs${id ? `/${id}` : ""}`;

export const createNvr = async (serverId: string, payload: CreatePayload) => {
  await http.post(path(serverId), payload);
};

export const updateNvr = async (
  serverId: string,
  id: string,
  payload: UpdatePayload,
) => {
  await http.patch(path(serverId, id), payload);
};

export const deleteNvr = async (serverId: string, id: string) => {
  await http.delete(path(serverId, id));
};
