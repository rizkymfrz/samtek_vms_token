import {
  createNvrInputSchema,
  nvrResponseSchema,
} from "@/features/nvrs/schemas/nvr";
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
  const body = createNvrInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!body.success) {
    return Response.json({ error: "Invalid NVR data" }, { status: 400 });
  }
  try {
    const data = await callCentral(
      "post",
      `/v1/edge-servers/${serverId}/nvrs`,
      body.data,
    );
    return Response.json(nvrResponseSchema.parse(data).data, {
      status: 201,
    });
  } catch (error) {
    return errorResponse(error, "api/nvrs create");
  }
};
