import { isServerOnline } from "@/config/server-status";
import { listCentralDevices } from "@/lib/api/central-devices";
import { getCentralServers } from "@/lib/api/edge-registry";
import { isRecordingOn } from "@/lib/api/recording-remote";
import { requireAccessToken } from "@/lib/auth/session";
import type { CameraData } from "../types";

export const getCameras = async (): Promise<CameraData> => {
  const token = await requireAccessToken();
  const now = Date.now();
  const servers = await getCentralServers(token);
  const { devices, failures } = await listCentralDevices(token, servers);
  return {
    servers: servers.map((server) => ({
      id: server.id,
      name: server.name,
      isActive: server.isActive,
      online: isServerOnline(server, now),
      hostAddress: server.localHostAddress || server.hostAddress,
    })),
    cameras: devices.map((device) => ({
      ...device,
      isRecordingEnabled: isRecordingOn(
        device.isRecordingEnabled,
        device.recordingRemote,
      ),
    })),
    failures,
  };
};
