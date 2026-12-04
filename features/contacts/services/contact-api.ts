import { http } from "@/lib/axios/browser-client";
import type { toCreatePayload, toUpdatePayload } from "../lib/edit-contact";
import type { ChannelKind } from "../types";

type CreatePayload = ReturnType<typeof toCreatePayload>;
type UpdatePayload = ReturnType<typeof toUpdatePayload>;

export const createContact = async (payload: CreatePayload) =>
  (await http.post<{ id: string }>("/api/contacts", payload)).data.id;

export const updateContact = async (id: string, payload: UpdatePayload) => {
  await http.patch(`/api/contacts/${id}`, payload);
};

export const deleteContact = async (id: string) => {
  await http.delete(`/api/contacts/${id}`);
};

export const createChannel = async (
  contactId: string,
  payload: { channel: ChannelKind; address: string; isActive: boolean },
) => {
  await http.post(`/api/contacts/${contactId}/channels`, payload);
};

export const updateChannel = async (
  contactId: string,
  channelId: string,
  payload: { address?: string; isActive?: boolean },
) => {
  await http.patch(`/api/contacts/${contactId}/channels/${channelId}`, payload);
};

export const deleteChannel = async (contactId: string, channelId: string) => {
  await http.delete(`/api/contacts/${contactId}/channels/${channelId}`);
};
