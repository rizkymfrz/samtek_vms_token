import { Readable } from "node:stream";
import { connection } from "next/server";
import { EXPORT_ID } from "@/features/recording-export/schemas/export";
import { getStreamFromEdge } from "@/lib/api/edge-client";
import { edgeErrorResponse } from "@/lib/api/edge-proxy";
import { findEdgeServer } from "@/lib/api/edge-registry";
import { requireAccessToken } from "@/lib/auth/session";

export const GET = async (
  _request: Request,
  { params }: { params: Promise<{ edgeId: string; exportId: string }> },
) => {
  await connection();
  const { edgeId, exportId } = await params;
  if (!EXPORT_ID.test(exportId)) return new Response(null, { status: 400 });
  try {
    const edge = await findEdgeServer(await requireAccessToken(), edgeId);
    if (!edge) {
      return Response.json({ error: "Edge server not found" }, { status: 404 });
    }
    const { stream, headers } = await getStreamFromEdge(
      edge,
      `/v1/recordings/exports/${exportId}/file`,
    );
    const forwarded = new Headers({
      "Content-Type": "video/mp4",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    });
    for (const name of ["content-length", "content-disposition"]) {
      const value = headers[name];
      if (typeof value === "string") forwarded.set(name, value);
    }
    return new Response(Readable.toWeb(stream) as ReadableStream, {
      headers: forwarded,
    });
  } catch (error) {
    return edgeErrorResponse(error, "api/recording-exports file");
  }
};
