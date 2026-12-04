"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/config/query";
import { messageOf } from "@/lib/axios/browser-client";
import {
  channelPlan,
  type Draft,
  hasChanges,
  normalizeAddress,
  toCreatePayload,
  toUpdatePayload,
} from "../lib/edit-contact";
import {
  createChannel,
  createContact,
  deleteChannel,
  deleteContact,
  updateChannel,
  updateContact,
} from "../services/contact-api";
import type { ContactRecord } from "../types";

const applyChannels = async (
  contactId: string,
  plan: ReturnType<typeof channelPlan>,
) => {
  for (const channel of plan.remove) {
    await deleteChannel(contactId, channel.id);
  }
  for (const { id, patch } of plan.change) {
    await updateChannel(contactId, id, patch);
  }
  for (const row of plan.add) {
    await createChannel(contactId, {
      channel: row.channel,
      address: normalizeAddress(row.channel, row.address) ?? row.address,
      isActive: row.isActive,
    });
  }
};

export const useContactActions = () => {
  const queryClient = useQueryClient();
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.contacts }),
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.notificationRoutes,
      }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.users }),
    ]);
  const save = useMutation({
    mutationFn: async ({
      draft,
      original,
    }: {
      draft: Draft;
      original: ContactRecord | null;
    }): Promise<{ warning: string | null }> => {
      const plan = channelPlan(draft, original);
      if (original) {
        const patch = toUpdatePayload(draft, original);
        if (hasChanges(patch)) await updateContact(original.id, patch);
        await applyChannels(original.id, plan);
        return { warning: null };
      }
      const contactId = await createContact(toCreatePayload(draft));
      try {
        await applyChannels(contactId, plan);
      } catch (error) {
        return {
          warning: `Contact added, but the channels were not all saved: ${messageOf(error)}`,
        };
      }
      return { warning: null };
    },
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: (contact: ContactRecord) => deleteContact(contact.id),
    onSuccess: refresh,
  });
  return {
    save,
    remove,
    saveError: save.error ? messageOf(save.error) : null,
    removeError: remove.error ? messageOf(remove.error) : null,
  };
};
