import { createCentralClient, toCentralError } from "@/lib/api/central-client";
import { findEdgeServer } from "@/lib/api/edge-registry";
import { requireAccessToken } from "@/lib/auth/session";

export const findBackupEdge = async (edgeId: string) => {
  const token = await requireAccessToken();
  try {
    await createCentralClient(token).get(
      `/v1/edge-servers/${edgeId}/backup-disks`,
      { params: { page: 1, pageSize: 1 } },
    );
  } catch (error) {
    throw toCentralError(error);
  }
  return findEdgeServer(token, edgeId);
};
