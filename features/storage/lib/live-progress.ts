import type { EdgeBackupLive } from "@/features/edge-status";
import type { StorageServer } from "../types";

export type LiveProgress = Record<string, EdgeBackupLive>;

export const nextLive = (
  current: LiveProgress,
  edgeId: string,
  live: EdgeBackupLive | null,
): LiveProgress => {
  if (live?.state === "running") return { ...current, [edgeId]: live };
  if (!(edgeId in current)) return current;
  return Object.fromEntries(
    Object.entries(current).filter(([id]) => id !== edgeId),
  );
};

export const withLive = (
  servers: StorageServer[],
  live: LiveProgress,
): StorageServer[] =>
  servers.map((server) => {
    const entry = live[server.id];
    if (!server.report || !entry) return server;
    return {
      ...server,
      report: {
        ...server.report,
        state: "running",
        copiedFiles: entry.copiedFiles,
        copiedBytes: entry.copiedBytes,
        progress: {
          plannedFiles: entry.plannedFiles,
          plannedBytes: entry.plannedBytes,
          bytesPerSecond: entry.bytesPerSecond,
          etaSeconds: entry.etaSeconds,
        },
      },
    };
  });
