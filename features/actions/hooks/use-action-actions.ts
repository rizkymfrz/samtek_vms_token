"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/config/query";
import { messageOf } from "@/lib/axios/browser-client";
import {
  type Draft,
  hasChanges,
  toCreatePayload,
  toUpdatePayload,
} from "../lib/edit-action";
import {
  createAction,
  deleteAction,
  releaseAction,
  testAction,
  updateAction,
} from "../services/action-api";
import type { ActionRecord } from "../types";

export const useActionActions = () => {
  const queryClient = useQueryClient();
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.actions });
  const save = useMutation({
    mutationFn: async ({
      draft,
      original,
    }: {
      draft: Draft;
      original: ActionRecord | null;
    }) => {
      if (!original) {
        if (!draft.serverId) return;
        return createAction(draft.serverId, toCreatePayload(draft));
      }
      const patch = toUpdatePayload(draft, original);
      if (hasChanges(patch)) {
        await updateAction(original.edgeServerId, original.id, patch);
      }
    },
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: (action: ActionRecord) =>
      deleteAction(action.edgeServerId, action.id),
    onSettled: refresh,
  });
  const test = useMutation({
    mutationFn: (action: ActionRecord) =>
      testAction(action.edgeServerId, action.id),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.actionCalls }),
  });
  const release = useMutation({
    mutationFn: (action: ActionRecord) =>
      releaseAction(action.edgeServerId, action.id),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.actionCalls }),
  });
  return {
    save,
    remove,
    test,
    release,
    saveError: save.error ? messageOf(save.error) : null,
    removeError: remove.error ? messageOf(remove.error) : null,
    testError: test.error ? messageOf(test.error) : null,
    releaseError: release.error ? messageOf(release.error) : null,
  };
};
