import { formatBytes } from "@/lib/format-bytes";
import type { BackupProgress } from "../types";

export const formatEta = (seconds: number) => {
  if (seconds < 60) return `${Math.max(1, Math.ceil(seconds))}s`;
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
};

export const progressPercent = (copiedBytes: number, plannedBytes: number) =>
  plannedBytes <= 0
    ? 0
    : Math.min(100, Math.floor((copiedBytes / plannedBytes) * 100));

export const speedText = ({ bytesPerSecond, etaSeconds }: BackupProgress) => {
  const parts: string[] = [];
  if (bytesPerSecond > 0) parts.push(`${formatBytes(bytesPerSecond)}/s`);
  if (etaSeconds !== null) parts.push(`${formatEta(etaSeconds)} left`);
  return parts.join(" · ");
};
