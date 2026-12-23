import {
  actionResponseSchema,
  createActionInputSchema,
} from "@/features/actions/schemas/action";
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
  const body = createActionInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!body.success) {
    return Response.json({ error: "Invalid action data" }, { status: 400 });
  }
  try {
    const data = await callCentral(
      "post",
      `/v1/edge-servers/${serverId}/actions`,
      body.data,
    );
    return Response.json(actionResponseSchema.parse(data).data, {
      status: 201,
    });
  } catch (error) {
    return errorResponse(error, "api/actions create");
  }
};
