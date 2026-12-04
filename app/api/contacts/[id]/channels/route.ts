import {
  channelResponseSchema,
  createChannelInputSchema,
} from "@/features/contacts/schemas/contact";
import {
  callCentral,
  errorResponse,
  isValidIds,
} from "@/lib/api/central-proxy";

export const POST = async (
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) => {
  const { id } = await params;
  if (!isValidIds(id)) return new Response(null, { status: 404 });
  const body = createChannelInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!body.success) {
    return Response.json({ error: "Invalid channel data" }, { status: 400 });
  }
  try {
    const data = await callCentral(
      "post",
      `/v1/contacts/${id}/channels`,
      body.data,
    );
    return Response.json(channelResponseSchema.parse(data).data, {
      status: 201,
    });
  } catch (error) {
    return errorResponse(error, "api/contacts channel create");
  }
};
