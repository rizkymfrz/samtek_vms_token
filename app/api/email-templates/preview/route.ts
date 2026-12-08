import {
  previewInputSchema,
  previewResponseSchema,
} from "@/features/email-templates/schemas/template";
import { callCentral, errorResponse } from "@/lib/api/central-proxy";

export const POST = async (request: Request) => {
  const body = previewInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!body.success) {
    return Response.json({ error: "Invalid template data" }, { status: 400 });
  }
  try {
    const data = await callCentral(
      "post",
      "/v1/email-templates/preview",
      body.data,
    );
    return Response.json(previewResponseSchema.parse(data).data);
  } catch (error) {
    return errorResponse(error, "api/email-templates preview");
  }
};
