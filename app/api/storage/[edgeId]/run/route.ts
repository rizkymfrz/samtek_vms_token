import { z } from "zod";
import { findBackupEdge } from "@/features/storage/services/find-backup-edge";
import { isValidIds } from "@/lib/api/central-proxy";
import { postJsonToEdge } from "@/lib/api/edge-client";
import { edgeErrorResponse } from "@/lib/api/edge-proxy";

export const POST = async (
  _request: Request,
  { params }: { params: Promise<{ edgeId: string }> },
) => {
  const { edgeId } = await params;
  if (!isValidIds(edgeId)) return new Response(null, { status: 404 });
  try {
    const edge = await await findBackupEdge(edgeId);
    if (!edge) return new Response(null, { status: 404 });
    await postJsonToEdge(
      edge,
      "/v1/storage/backup/run",
      undefined,
      z.unknown(),
    );
    return new Response(null, { status: 202 });
  } catch (error) {
    return edgeErrorResponse(error, "api/storage run");
  }
};
