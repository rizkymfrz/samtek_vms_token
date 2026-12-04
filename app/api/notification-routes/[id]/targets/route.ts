import { replaceTargetsInputSchema } from "@/features/notification-routes/schemas/route";
import {
  callCentral,
  errorResponse,
  isValidIds,
} from "@/lib/api/central-proxy";

export const PUT = async (
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) => {
  const { id } = await params;
  if (!isValidIds(id)) return new Response(null, { status: 404 });
  const body = replaceTargetsInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!body.success || !isValidIds(...body.data.contactChannelIds)) {
    return Response.json({ error: "Invalid recipients" }, { status: 400 });
  }
  try {
    await callCentral(
      "put",
      `/v1/notification-routes/${id}/targets`,
      body.data,
    );
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error, "api/notification-routes targets");
  }
};
