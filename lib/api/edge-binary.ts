import { requireAccessToken, UnauthorizedError } from "@/lib/auth/session";
import { EdgeError, getBinaryFromEdge } from "./edge-client";
import { findEdgeServer } from "./edge-registry";

export const RESOURCE_ID_PATTERN = /^[A-Za-z0-9-]+$/;

export const IMAGE_HEADERS = {
  "Content-Type": "image/jpeg",
  "Cache-Control": "private, max-age=86400",
  "X-Content-Type-Options": "nosniff",
};

export const serveEdgeBinary = async ({
  edgeId,
  path,
  headers,
  scope,
  passStatuses = [],
}: {
  edgeId: string;
  path: string;
  headers: Record<string, string>;
  scope: string;
  passStatuses?: number[];
}) => {
  try {
    const edge = await findEdgeServer(await requireAccessToken(), edgeId);
    if (!edge) return new Response(null, { status: 404 });
    return new Response(await getBinaryFromEdge(edge, path), { headers });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return new Response(null, { status: 401 });
    }
    if (
      error instanceof EdgeError &&
      error.status !== undefined &&
      [404, ...passStatuses].includes(error.status)
    ) {
      return new Response(null, { status: error.status });
    }
    console.error(`[${scope}]`, error);
    return new Response(null, { status: 502 });
  }
};
