"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/config/query";
import { messageOf } from "@/lib/axios/browser-client";
import {
  type Draft,
  hasChanges,
  toCreatePayload,
  toUpdatePayload,
} from "../lib/edit-nvr";
import { createNvr, deleteNvr, updateNvr } from "../services/nvr-api";
import type { NvrRecord } from "../types";

export const useNvrActions = () => {
  const queryClient = useQueryClient();
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.nvrs });
  const save = useMutation({
    mutationFn: async ({
      draft,
      original,
    }: {
      draft: Draft;
      original: NvrRecord | null;
    }) => {
      if (!original) {
        if (!draft.serverId) return;
        return createNvr(draft.serverId, toCreatePayload(draft));
      }
      const patch = toUpdatePayload(draft, original);
      if (hasChanges(patch)) {
        await updateNvr(original.edgeServerId, original.id, patch);
      }
    },
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: (nvr: NvrRecord) => deleteNvr(nvr.edgeServerId, nvr.id),
    onSettled: refresh,
  });
  return {
    save,
    remove,
    saveError: save.error ? messageOf(save.error) : null,
    removeError: remove.error ? messageOf(remove.error) : null,
  };
};
