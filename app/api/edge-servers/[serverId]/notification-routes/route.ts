import {
  createServerRouteInputSchema,
  routeResponseSchema,
} from "@/features/notification-routes/schemas/route";
import {
  callCentral,
  errorResponse,
  isValidIds,
} from "@/lib/api/central-proxy";

export const POST = async (
  request: Request,
  { params }: { params: Promise<{ serverId: string }> },
) => {
  const { serverId } = await params;
  if (!isValidIds(serverId)) return new Response(null, { status: 404 });
  const body = createServerRouteInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!body.success) {
    return Response.json({ error: "Invalid route data" }, { status: 400 });
  }
  try {
    const data = await callCentral(
      "post",
      `/v1/edge-servers/${serverId}/notification-routes`,
      body.data,
    );
    return Response.json(routeResponseSchema.parse(data).data, { status: 201 });
  } catch (error) {
    return errorResponse(error, "api/server-notification-routes create");
  }
};
