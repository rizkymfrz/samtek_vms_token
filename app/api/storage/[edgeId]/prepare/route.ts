import { z } from "zod";
import { prepareInputSchema } from "@/features/storage/schemas/storage";
import { findBackupEdge } from "@/features/storage/services/find-backup-edge";
import { isValidIds } from "@/lib/api/central-proxy";
import { postJsonToEdge } from "@/lib/api/edge-client";
import { edgeErrorResponse } from "@/lib/api/edge-proxy";

export const POST = async (
  request: Request,
  { params }: { params: Promise<{ edgeId: string }> },
) => {
  const { edgeId } = await params;
  if (!isValidIds(edgeId)) return new Response(null, { status: 404 });
  const body = prepareInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!body.success) {
    return Response.json({ error: "Invalid disk data" }, { status: 400 });
  }
  try {
    const edge = await await findBackupEdge(edgeId);
    if (!edge) return new Response(null, { status: 404 });
    await postJsonToEdge(
      edge,
      "/v1/storage/backup/prepare",
      body.data,
      z.unknown(),
    );
    return new Response(null, { status: 204 });
  } catch (error) {
    return edgeErrorResponse(error, "api/storage prepare");
  }
};
