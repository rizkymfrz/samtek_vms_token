import { connection } from "next/server";
import {
  createPlatformRouteInputSchema,
  routeResponseSchema,
} from "@/features/notification-routes/schemas/route";
import { getRoutes } from "@/features/notification-routes/services/get-routes";
import { callCentral, errorResponse } from "@/lib/api/central-proxy";

export const GET = async () => {
  await connection();
  try {
    return Response.json(await getRoutes());
  } catch (error) {
    return errorResponse(error, "api/notification-routes");
  }
};

export const POST = async (request: Request) => {
  const body = createPlatformRouteInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!body.success) {
    return Response.json({ error: "Invalid route data" }, { status: 400 });
  }
  try {
    const data = await callCentral(
      "post",
      "/v1/notification-routes",
      body.data,
    );
    return Response.json(routeResponseSchema.parse(data).data, { status: 201 });
  } catch (error) {
    return errorResponse(error, "api/notification-routes create");
  }
};
