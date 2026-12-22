export type BackupState =
  "disabled" | "idle" | "waiting_for_disk" | "running" | "disk_full" | "failed";

export type BackupSettings = {
  schedule: string;
  isKeepMounted: boolean;
  retentionDays: number;
  reserveMb: number;
};

export type BackupProgress = {
  plannedFiles: number;
  plannedBytes: number;
  bytesPerSecond: number;
  etaSeconds: number | null;
};

export type BackupReport = {
  state: BackupState;
  reason: string | null;
  disk: {
    mount: string;
    filesystem: string;
    freeBytes: number;
    totalBytes: number;
  } | null;
  lastSuccessAt: string | null;
  nextRunAt: string | null;
  copiedFiles: number;
  copiedBytes: number;
  presentFiles: number | null;
  presentBytes: number | null;
  skippedCount: number;
  settings: BackupSettings | null;
  progress?: BackupProgress | null;
  reportedAt: string;
};

export type DiskApplyError = {
  code: string;
  field: string | null;
  message: string;
};

export type AllowedDisk = {
  id: string;
  edgeServerId: string;
  uuid: string;
  name: string | null;
  isEnabled: boolean;
  applyStatus: "applied" | "rejected" | null;
  applyError: DiskApplyError | null;
  createdAt: string;
};

export type PluggedDisk = {
  device: string | null;
  uuid: string | null;
  label: string | null;
  filesystem: string;
  isMounted: boolean;
  mount: string | null;
  isPrepared: boolean;
  isUsable: boolean;
  problem: string | null;
  totalBytes: number;
  freeBytes: number | null;
};

export type EdgeLink = "ok" | "off" | "unreachable";

export type StorageServer = {
  id: string;
  name: string;
  report: BackupReport | null;
  settings: BackupSettings | null;
  disks: AllowedDisk[];
  plugged: PluggedDisk[];
  edge: EdgeLink;
};

export type StorageFailure = { source: string; message: string };

export type StorageData = {
  servers: StorageServer[];
  failures: StorageFailure[];
};

export type DiskRow = {
  key: string;
  serverId: string;
  serverName: string;
  uuid: string | null;
  name: string;
  device: string | null;
  filesystem: string | null;
  totalBytes: number | null;
  freeBytes: number | null;
  allowed: AllowedDisk | null;
  plugged: PluggedDisk | null;
};
