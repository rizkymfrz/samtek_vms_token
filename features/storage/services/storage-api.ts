import { http } from "@/lib/axios/browser-client";
import type { toCreatePayload, toUpdatePayload } from "../lib/edit-disk";
import type { toSettingsPayload } from "../lib/edit-settings";

type CreatePayload = ReturnType<typeof toCreatePayload>;
type UpdatePayload = ReturnType<typeof toUpdatePayload>;

const diskPath = (serverId: string, id?: string) =>
  `/api/edge-servers/${serverId}/backup-disks${id ? `/${id}` : ""}`;

export const createDisk = async (serverId: string, payload: CreatePayload) => {
  await http.post(diskPath(serverId), payload);
};

export const updateDisk = async (
  serverId: string,
  id: string,
  payload: UpdatePayload,
) => {
  await http.patch(diskPath(serverId, id), payload);
};

export const deleteDisk = async (serverId: string, id: string) => {
  await http.delete(diskPath(serverId, id));
};

export const runBackup = async (serverId: string) => {
  await http.post(`/api/storage/${serverId}/run`);
};

export const prepareDisk = async (serverId: string, mount: string) => {
  await http.post(`/api/storage/${serverId}/prepare`, { mount });
};

export const updateSettings = async (
  serverId: string,
  payload: ReturnType<typeof toSettingsPayload>,
) => {
  await http.patch(`/api/edge-servers/${serverId}/backup/settings`, payload);
};
