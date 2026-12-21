import {
  IMAGE_HEADERS,
  RESOURCE_ID_PATTERN,
  serveEdgeBinary,
} from "@/lib/api/edge-binary";

export const GET = async (
  _request: Request,
  { params }: { params: Promise<{ edgeId: string; id: string }> },
) => {
  const { edgeId, id } = await params;
  if (!RESOURCE_ID_PATTERN.test(id)) return new Response(null, { status: 400 });
  return serveEdgeBinary({
    edgeId,
    path: `/v1/search/${id}/crop`,
    headers: IMAGE_HEADERS,
    scope: "api/edge search crop",
  });
};
