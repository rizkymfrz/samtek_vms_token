"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/config/query";
import { messageOf } from "@/lib/axios/browser-client";
import {
  type Draft,
  hasChanges,
  toCreatePayload,
  toUpdatePayload,
} from "../lib/edit-disk";
import {
  createDisk,
  deleteDisk,
  prepareDisk,
  runBackup,
  updateDisk,
} from "../services/storage-api";
import type { AllowedDisk } from "../types";

export const useStorageActions = () => {
  const queryClient = useQueryClient();
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.storage });
  const save = useMutation({
    mutationFn: async ({
      draft,
      original,
    }: {
      draft: Draft;
      original: AllowedDisk | null;
    }) => {
      if (!original) {
        if (!draft.serverId) return;
        return createDisk(draft.serverId, toCreatePayload(draft));
      }
      const patch = toUpdatePayload(draft, original);
      if (hasChanges(patch)) {
        await updateDisk(original.edgeServerId, original.id, patch);
      }
    },
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: (disk: AllowedDisk) => deleteDisk(disk.edgeServerId, disk.id),
    onSettled: refresh,
  });
  const run = useMutation({
    mutationFn: (serverId: string) => runBackup(serverId),
    onSettled: refresh,
  });
  const prepare = useMutation({
    mutationFn: ({ serverId, mount }: { serverId: string; mount: string }) =>
      prepareDisk(serverId, mount),
    onSettled: refresh,
  });
  return {
    save,
    remove,
    run,
    prepare,
    saveError: save.error ? messageOf(save.error) : null,
    removeError: remove.error ? messageOf(remove.error) : null,
    runError: run.error ? messageOf(run.error) : null,
    prepareError: prepare.error ? messageOf(prepare.error) : null,
  };
};
