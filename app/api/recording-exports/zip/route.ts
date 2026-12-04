import { connection } from "next/server";
import { zipChunks } from "@/features/recording-export/lib/zip-stream";
import {
  edgeExportResponseSchema,
  ZIP_MAX_BYTES,
  zipItemsSchema,
} from "@/features/recording-export/schemas/export";
import { getFromEdge, getStreamFromEdge } from "@/lib/api/edge-client";
import { edgeErrorResponse } from "@/lib/api/edge-proxy";
import { findEdgeServer } from "@/lib/api/edge-registry";
import { requireAccessToken } from "@/lib/auth/session";

const parseItems = (raw: string | null) => {
  try {
    return zipItemsSchema.safeParse(JSON.parse(raw ?? ""));
  } catch {
    return null;
  }
};

export const GET = async (request: Request) => {
  await connection();
  const parsed = parseItems(new URL(request.url).searchParams.get("items"));
  if (!parsed?.success) {
    return Response.json({ error: "Invalid export list" }, { status: 400 });
  }
  try {
    const token = await requireAccessToken();
    const edges = new Map<
      string,
      NonNullable<Awaited<ReturnType<typeof findEdgeServer>>>
    >();
    for (const { edgeId } of parsed.data) {
      if (edges.has(edgeId)) continue;
      const edge = await findEdgeServer(token, edgeId);
      if (!edge) {
        return Response.json(
          { error: "Edge server not found" },
          { status: 404 },
        );
      }
      edges.set(edgeId, edge);
    }
    let total = 0;
    for (const item of parsed.data) {
      const edge = edges.get(item.edgeId);
      if (!edge) continue;
      const { status, bytes } = await getFromEdge(
        edge,
        `/v1/recordings/exports/${item.exportId}`,
        edgeExportResponseSchema,
        undefined,
        { isExposed: true },
      );
      if (status !== "ready") {
        return Response.json(
          { error: "A recording is not ready" },
          { status: 409 },
        );
      }
      total += bytes ?? 0;
    }
    if (total > ZIP_MAX_BYTES) {
      return Response.json(
        { error: "The recordings are too large for one zip" },
        { status: 413 },
      );
    }
    const iterator = zipChunks(
      parsed.data.map((item) => ({
        name: item.name,
        open: async () => {
          const edge = edges.get(item.edgeId);
          if (!edge) throw new Error("Edge server not found");
          const { stream } = await getStreamFromEdge(
            edge,
            `/v1/recordings/exports/${item.exportId}/file`,
          );
          return stream;
        },
      })),
    )[Symbol.asyncIterator]();
    const stamp = new Date().toISOString().slice(0, 10);
    return new Response(
      new ReadableStream<Uint8Array>({
        async pull(controller) {
          const { value, done } = await iterator.next();
          if (done) controller.close();
          else controller.enqueue(value);
        },
        async cancel() {
          await iterator.return?.(undefined);
        },
      }),
      {
        headers: {
          "Content-Type": "application/zip",
          "Content-Disposition": `attachment; filename="recordings_${stamp}.zip"`,
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    return edgeErrorResponse(error, "api/recording-exports zip");
  }
};
