import { connection } from "next/server";
import {
  createTemplateInputSchema,
  templateResponseSchema,
} from "@/features/email-templates/schemas/template";
import { getTemplates } from "@/features/email-templates/services/get-templates";
import { callCentral, errorResponse } from "@/lib/api/central-proxy";

export const GET = async () => {
  await connection();
  try {
    return Response.json(await getTemplates());
  } catch (error) {
    return errorResponse(error, "api/email-templates");
  }
};

export const POST = async (request: Request) => {
  const body = createTemplateInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!body.success) {
    return Response.json({ error: "Invalid template data" }, { status: 400 });
  }
  try {
    const data = await callCentral("post", "/v1/email-templates", body.data);
    return Response.json(templateResponseSchema.parse(data).data, {
      status: 201,
    });
  } catch (error) {
    return errorResponse(error, "api/email-templates create");
  }
};
