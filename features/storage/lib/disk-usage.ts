import type { DiskRow } from "../types";

export type DiskUsage = {
  key: string;
  name: string;
  place: string;
  totalBytes: number | null;
  freeBytes: number | null;
  usedBytes: number | null;
  percent: number | null;
};

const percentOf = (used: number, total: number) =>
  total === 0 ? 0 : Math.round((used / total) * 100);

export const diskUsage = (row: DiskRow): DiskUsage => {
  const { totalBytes, freeBytes } = row;
  const hasSpace = totalBytes !== null && totalBytes > 0 && freeBytes !== null;
  const usedBytes = hasSpace ? Math.max(0, totalBytes - freeBytes) : null;
  return {
    key: row.key,
    name: row.name,
    place: row.plugged?.mount ?? row.device ?? "",
    totalBytes: hasSpace ? totalBytes : null,
    freeBytes: hasSpace ? freeBytes : null,
    usedBytes,
    percent:
      usedBytes === null || totalBytes === null
        ? null
        : percentOf(usedBytes, totalBytes),
  };
};

export const serverDisks = (rows: DiskRow[], serverId: string) =>
  rows.filter((row) => row.serverId === serverId).map(diskUsage);

export const diskTotals = (disks: DiskUsage[]) => {
  const connected = disks.filter((disk) => disk.usedBytes !== null);
  const used = connected.reduce((sum, disk) => sum + (disk.usedBytes ?? 0), 0);
  const total = connected.reduce(
    (sum, disk) => sum + (disk.totalBytes ?? 0),
    0,
  );
  return {
    connected: connected.length,
    used,
    total,
    percent: percentOf(used, total),
  };
};
