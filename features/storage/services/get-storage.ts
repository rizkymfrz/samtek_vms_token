import {
  CentralError,
  createCentralClient,
  failureMessage,
} from "@/lib/api/central-client";
import { fetchAllPages } from "@/lib/api/central-pages";
import { EdgeError, getFromEdge } from "@/lib/api/edge-client";
import { type CentralServer, getCentralServers } from "@/lib/api/edge-registry";
import { requireAccessToken } from "@/lib/auth/session";
import {
  allowedDiskSchema,
  backupReportResponseSchema,
  backupSettingsResponseSchema,
  type EdgeDisk,
  edgeDisksResponseSchema,
} from "../schemas/storage";
import type {
  EdgeLink,
  PluggedDisk,
  StorageData,
  StorageFailure,
  StorageServer,
} from "../types";

const toPlugged = (disk: EdgeDisk): PluggedDisk => ({
  device: disk.device ?? null,
  uuid: disk.uuid ?? null,
  label: disk.label ?? null,
  filesystem: disk.filesystem,
  isMounted: disk.mounted,
  mount: disk.mount ?? null,
  isPrepared: disk.prepared ?? false,
  isUsable: disk.usable ?? false,
  problem: disk.problem ?? null,
  totalBytes: disk.total_bytes,
  freeBytes: disk.free_bytes ?? null,
});

const readPlugged = async (
  server: CentralServer,
): Promise<{ plugged: PluggedDisk[]; edge: EdgeLink; failure?: string }> => {
  if (!server.isActive) return { plugged: [], edge: "unreachable" };
  try {
    const { disks } = await getFromEdge(
      server,
      "/v1/storage/backup/disks",
      edgeDisksResponseSchema,
    );
    return { plugged: disks.map(toPlugged), edge: "ok" };
  } catch (error) {
    if (error instanceof EdgeError && error.status === 404) {
      return { plugged: [], edge: "off" };
    }
    console.error(`[storage edge ${server.id}]`, error);
    return {
      plugged: [],
      edge: "unreachable",
      failure: error instanceof EdgeError ? error.message : "Unexpected error",
    };
  }
};

export const getStorage = async (): Promise<StorageData> => {
  const token = await requireAccessToken();
  const client = createCentralClient(token);
  const servers = await getCentralServers(token);
  const settled = await Promise.allSettled(
    servers.map(async (server): Promise<StorageServer & { note?: string }> => {
      const [report, settings, disks, edge] = await Promise.all([
        client
          .get<unknown>(`/v1/edge-servers/${server.id}/backup`)
          .then((response) => backupReportResponseSchema.parse(response.data))
          .then((body) => body.data)
          .catch((error: unknown) => {
            console.error(`[storage report ${server.id}]`, error);
            return null;
          }),
        client
          .get<unknown>(`/v1/edge-servers/${server.id}/backup/settings`)
          .then((response) => backupSettingsResponseSchema.parse(response.data))
          .then((body) => body.data)
          .catch((error: unknown) => {
            console.error(`[storage settings ${server.id}]`, error);
            return null;
          }),
        fetchAllPages(
          client,
          `/v1/edge-servers/${server.id}/backup-disks`,
          allowedDiskSchema,
        ),
        readPlugged(server),
      ]);
      return {
        id: server.id,
        name: server.name,
        report,
        settings,
        disks,
        plugged: edge.plugged,
        edge: edge.edge,
        note: edge.failure,
      };
    }),
  );
  const result: StorageServer[] = [];
  const failures: StorageFailure[] = [];
  let denied = 0;
  settled.forEach((outcome, index) => {
    const { id, name } = servers[index];
    if (outcome.status === "fulfilled") {
      const { note, ...server } = outcome.value;
      result.push(server);
      if (note) failures.push({ source: name, message: note });
      return;
    }
    if (
      outcome.reason instanceof CentralError &&
      outcome.reason.status === 403
    ) {
      denied++;
    }
    console.error(`[storage server ${id}]`, outcome.reason);
    failures.push({ source: name, message: failureMessage(outcome.reason) });
  });
  if (servers.length > 0 && denied === servers.length) {
    throw new CentralError("Forbidden", 403, "FORBIDDEN");
  }
  return { servers: result, failures };
};

export const getStorageIfAllowed = () =>
  getStorage().catch((error: unknown) => {
    if (error instanceof CentralError && error.status === 403) return null;
    throw error;
  });
