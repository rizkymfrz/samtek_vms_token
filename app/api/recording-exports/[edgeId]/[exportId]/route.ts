import { connection } from "next/server";
import {
  edgeExportResponseSchema,
  EXPORT_ID,
} from "@/features/recording-export/schemas/export";
import { deleteFromEdge, getFromEdge } from "@/lib/api/edge-client";
import { edgeErrorResponse } from "@/lib/api/edge-proxy";
import { findEdgeServer } from "@/lib/api/edge-registry";
import { requireAccessToken } from "@/lib/auth/session";

type Params = { params: Promise<{ edgeId: string; exportId: string }> };

export const GET = async (_request: Request, { params }: Params) => {
  await connection();
  const { edgeId, exportId } = await params;
  if (!EXPORT_ID.test(exportId)) return new Response(null, { status: 400 });
  try {
    const edge = await findEdgeServer(await requireAccessToken(), edgeId);
    if (!edge) {
      return Response.json({ error: "Edge server not found" }, { status: 404 });
    }
    return Response.json(
      await getFromEdge(
        edge,
        `/v1/recordings/exports/${exportId}`,
        edgeExportResponseSchema,
        undefined,
        { isExposed: true },
      ),
    );
  } catch (error) {
    return edgeErrorResponse(error, "api/recording-exports status");
  }
};

export const DELETE = async (_request: Request, { params }: Params) => {
  const { edgeId, exportId } = await params;
  if (!EXPORT_ID.test(exportId)) return new Response(null, { status: 400 });
  try {
    const edge = await findEdgeServer(await requireAccessToken(), edgeId);
    if (!edge) {
      return Response.json({ error: "Edge server not found" }, { status: 404 });
    }
    await deleteFromEdge(edge, `/v1/recordings/exports/${exportId}`);
    return new Response(null, { status: 204 });
  } catch (error) {
    return edgeErrorResponse(error, "api/recording-exports delete");
  }
};
