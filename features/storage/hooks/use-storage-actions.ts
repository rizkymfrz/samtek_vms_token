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
import { type SettingsDraft, toSettingsPayload } from "../lib/edit-settings";
import {
  createDisk,
  deleteDisk,
  prepareDisk,
  runBackup,
  updateDisk,
  updateSettings,
} from "../services/storage-api";
import type { AllowedDisk, BackupSettings } from "../types";

const FOLLOW_UP_MS = [3000, 8000, 15000, 30000];

export const useStorageActions = () => {
  const queryClient = useQueryClient();
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.storage });
  const refreshUntilApplied = () => {
    for (const delay of FOLLOW_UP_MS) setTimeout(refresh, delay);
    return refresh();
  };
  const save = useMutation({
    mutationFn: async ({
      serverId,
      draft,
      original,
    }: {
      serverId: string;
      draft: Draft;
      original: AllowedDisk | null;
    }) => {
      if (!original) return createDisk(serverId, toCreatePayload(draft));
      const patch = toUpdatePayload(draft, original);
      if (hasChanges(patch)) {
        await updateDisk(original.edgeServerId, original.id, patch);
      }
    },
    onSettled: refreshUntilApplied,
  });
  const remove = useMutation({
    mutationFn: (disk: AllowedDisk) => deleteDisk(disk.edgeServerId, disk.id),
    onSettled: refreshUntilApplied,
  });
  const run = useMutation({
    mutationFn: (serverId: string) => runBackup(serverId),
    onSettled: refreshUntilApplied,
  });
  const prepare = useMutation({
    mutationFn: ({ serverId, mount }: { serverId: string; mount: string }) =>
      prepareDisk(serverId, mount),
    onSettled: refresh,
  });
  const saveSettings = useMutation({
    mutationFn: async ({
      serverId,
      draft,
      original,
    }: {
      serverId: string;
      draft: SettingsDraft;
      original: BackupSettings;
    }) => {
      const patch = toSettingsPayload(draft, original);
      if (hasChanges(patch)) await updateSettings(serverId, patch);
    },
    onSettled: refreshUntilApplied,
  });
  return {
    save,
    saveSettings,
    settingsError: saveSettings.error ? messageOf(saveSettings.error) : null,
    remove,
    run,
    prepare,
    saveError: save.error ? messageOf(save.error) : null,
    removeError: remove.error ? messageOf(remove.error) : null,
    runError: run.error ? messageOf(run.error) : null,
    prepareError: prepare.error ? messageOf(prepare.error) : null,
  };
};
