import { RESOURCE_ID_PATTERN, serveEdgeBinary } from "@/lib/api/edge-binary";

export const GET = async (
  _request: Request,
  { params }: { params: Promise<{ edgeId: string; eventId: string }> },
) => {
  const { edgeId, eventId } = await params;
  if (!RESOURCE_ID_PATTERN.test(eventId))
    return new Response(null, { status: 400 });
  return serveEdgeBinary({
    edgeId,
    path: `/v1/alarms/${eventId}/clip`,
    headers: {
      "Content-Type": "video/mp4",
      "Content-Disposition": `attachment; filename="${eventId}.mp4"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
    scope: "api/edge clip",
    passStatuses: [409],
  });
};
