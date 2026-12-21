import type { BackupState, DiskRow } from "../types";

export type Tone = "live" | "caution" | "danger" | "offline";

export const PROBLEM_LABEL: Record<string, string> = {
  same_disk_as_data: "Same disk as the data",
  unsupported_filesystem: "Unsupported filesystem",
  not_writable: "Not writable",
};

export const diskStatus = (row: DiskRow): { label: string; tone: Tone } => {
  const { plugged } = row;
  if (!plugged) return { label: "Not connected", tone: "offline" };
  if (!plugged.isMounted) return { label: "Not mounted", tone: "offline" };
  if (plugged.problem) {
    return {
      label: PROBLEM_LABEL[plugged.problem] ?? "Unavailable",
      tone: "danger",
    };
  }
  if (!plugged.isUsable) return { label: "Unavailable", tone: "danger" };
  if (!plugged.isPrepared) return { label: "Not prepared", tone: "caution" };
  return { label: "Ready", tone: "live" };
};

export const accessLabel = (row: DiskRow) => {
  if (!row.allowed) return "Not allowed";
  return row.allowed.isEnabled ? "Allowed" : "Disabled";
};

export const canPrepare = (row: DiskRow) =>
  !!row.plugged?.mount &&
  row.plugged.isMounted &&
  row.plugged.isUsable &&
  !row.plugged.isPrepared;

export const STATE_LABEL: Record<BackupState, string> = {
  disabled: "Off",
  idle: "Scheduled",
  waiting_for_disk: "Waiting for a disk",
  running: "Backing up",
  disk_full: "Disk full",
  failed: "Failed",
};

export const STATE_TONE: Record<BackupState, Tone> = {
  disabled: "offline",
  idle: "live",
  waiting_for_disk: "caution",
  running: "live",
  disk_full: "danger",
  failed: "danger",
};

export const REASON_LABEL: Record<string, string> = {
  ...PROBLEM_LABEL,
  snapshot_failed: "The analytics snapshot failed.",
  io_error: "The disk could not be read or written.",
  mount_failed: "The disk could not be mounted.",
};
