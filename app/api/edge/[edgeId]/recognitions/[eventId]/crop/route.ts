import {
  IMAGE_HEADERS,
  RESOURCE_ID_PATTERN,
  serveEdgeBinary,
} from "@/lib/api/edge-binary";

export const GET = async (
  _request: Request,
  { params }: { params: Promise<{ edgeId: string; eventId: string }> },
) => {
  const { edgeId, eventId } = await params;
  if (!RESOURCE_ID_PATTERN.test(eventId))
    return new Response(null, { status: 400 });
  return serveEdgeBinary({
    edgeId,
    path: `/v1/recognitions/${eventId}/crop`,
    headers: IMAGE_HEADERS,
    scope: "api/edge recognition crop",
  });
};
