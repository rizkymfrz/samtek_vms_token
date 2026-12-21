import type {
  AllowedDisk,
  DiskRow,
  PluggedDisk,
  StorageServer,
} from "../types";

const SAME_DISK = "same_disk_as_data";
const key = (uuid: string | null) => uuid?.toLowerCase() ?? null;

const pluggedRow = (
  server: StorageServer,
  disk: PluggedDisk,
  allowed: AllowedDisk | null,
): DiskRow => ({
  key: `${server.id}-${key(disk.uuid) ?? disk.device ?? "disk"}`,
  serverId: server.id,
  serverName: server.name,
  uuid: disk.uuid,
  name: allowed?.name ?? disk.label ?? disk.device ?? "Disk",
  device: disk.device,
  filesystem: disk.filesystem,
  totalBytes: disk.totalBytes,
  freeBytes: disk.freeBytes,
  allowed,
  plugged: disk,
});

const missingRow = (server: StorageServer, allowed: AllowedDisk): DiskRow => ({
  key: `${server.id}-${key(allowed.uuid)}`,
  serverId: server.id,
  serverName: server.name,
  uuid: allowed.uuid,
  name: allowed.name ?? allowed.uuid,
  device: null,
  filesystem: null,
  totalBytes: null,
  freeBytes: null,
  allowed,
  plugged: null,
});

export const buildRows = (servers: StorageServer[]): DiskRow[] =>
  servers.flatMap((server) => {
    const allowedByUuid = new Map(
      server.disks.map((disk) => [key(disk.uuid), disk]),
    );
    const seen = new Set<string>();
    const rows: DiskRow[] = [];
    for (const disk of server.plugged) {
      const allowed = allowedByUuid.get(key(disk.uuid)) ?? null;
      if (!allowed && disk.problem === SAME_DISK) continue;
      const id = key(disk.uuid);
      if (id) seen.add(id);
      rows.push(pluggedRow(server, disk, allowed));
    }
    for (const disk of server.disks) {
      if (!seen.has(disk.uuid.toLowerCase())) {
        rows.push(missingRow(server, disk));
      }
    }
    return rows;
  });
