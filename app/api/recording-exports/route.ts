import {
  edgeExportResponseSchema,
  exportRequestSchema,
} from "@/features/recording-export/schemas/export";
import { postJsonToEdge } from "@/lib/api/edge-client";
import { edgeErrorResponse } from "@/lib/api/edge-proxy";
import { findEdgeServer } from "@/lib/api/edge-registry";
import { requireAccessToken } from "@/lib/auth/session";

export const POST = async (request: Request) => {
  const body = exportRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!body.success) {
    return Response.json({ error: "Invalid export range" }, { status: 400 });
  }
  const { edgeId, deviceId, stream, since, until } = body.data;
  try {
    const edge = await findEdgeServer(await requireAccessToken(), edgeId);
    if (!edge) {
      return Response.json({ error: "Edge server not found" }, { status: 404 });
    }
    const job = await postJsonToEdge(
      edge,
      "/v1/recordings/exports",
      { device_id: deviceId, stream, since, until },
      edgeExportResponseSchema,
    );
    return Response.json(job, { status: 202 });
  } catch (error) {
    return edgeErrorResponse(error, "api/recording-exports create");
  }
};
