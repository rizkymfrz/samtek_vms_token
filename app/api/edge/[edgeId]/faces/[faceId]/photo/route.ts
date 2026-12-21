import { IMAGE_HEADERS, serveEdgeBinary } from "@/lib/api/edge-binary";

const FACE_ID = /^[A-Za-z0-9._-]+$/;

export const GET = async (
  _request: Request,
  { params }: { params: Promise<{ edgeId: string; faceId: string }> },
) => {
  const { edgeId, faceId } = await params;
  if (!FACE_ID.test(faceId)) return new Response(null, { status: 400 });
  return serveEdgeBinary({
    edgeId,
    path: `/v1/faces/${faceId}/photo`,
    headers: IMAGE_HEADERS,
    scope: "api/edge face photo",
  });
};
