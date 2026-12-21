import { z } from "zod";
import {
  RESERVE_MB_MAX,
  RETENTION_DAYS_MAX,
  SCHEDULE_PATTERN,
} from "../schemas/storage";
import type { BackupSettings } from "../types";

export type SettingsDraft = {
  schedule: string;
  isKeepMounted: boolean;
  retentionDays: string;
  reserveMb: string;
};

export const DEFAULT_SETTINGS: BackupSettings = {
  schedule: "02:00",
  isKeepMounted: false,
  retentionDays: 0,
  reserveMb: 1024,
};

export const toSettingsDraft = (settings: BackupSettings): SettingsDraft => ({
  schedule: settings.schedule,
  isKeepMounted: settings.isKeepMounted,
  retentionDays: String(settings.retentionDays),
  reserveMb: String(settings.reserveMb),
});

const whole = (label: string, max: number) =>
  z
    .string()
    .refine(
      (value) => /^\d+$/.test(value.trim()),
      `${label} must be a whole number.`,
    )
    .refine(
      (value) => Number(value) <= max,
      `${label} must be between 0 and ${max}.`,
    );

export const settingsDraftSchema = z.object({
  schedule: z
    .string()
    .refine(
      (value) => SCHEDULE_PATTERN.test(value),
      "Backup time is required.",
    ),
  isKeepMounted: z.boolean(),
  retentionDays: whole("Retention", RETENTION_DAYS_MAX),
  reserveMb: whole("Reserved space", RESERVE_MB_MAX),
});

export const toSettingsPayload = (
  draft: SettingsDraft,
  original: BackupSettings,
) => {
  const retentionDays = Number(draft.retentionDays);
  const reserveMb = Number(draft.reserveMb);
  return {
    schedule: draft.schedule !== original.schedule ? draft.schedule : undefined,
    isKeepMounted:
      draft.isKeepMounted !== original.isKeepMounted
        ? draft.isKeepMounted
        : undefined,
    retentionDays:
      retentionDays !== original.retentionDays ? retentionDays : undefined,
    reserveMb: reserveMb !== original.reserveMb ? reserveMb : undefined,
  };
};
