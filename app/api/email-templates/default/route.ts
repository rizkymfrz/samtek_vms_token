import { connection } from "next/server";
import { defaultResponseSchema } from "@/features/email-templates/schemas/template";
import { callCentral, errorResponse } from "@/lib/api/central-proxy";

export const GET = async () => {
  await connection();
  try {
    const data = await callCentral("get", "/v1/email-templates/default");
    return Response.json(defaultResponseSchema.parse(data).data);
  } catch (error) {
    return errorResponse(error, "api/email-templates default");
  }
};
