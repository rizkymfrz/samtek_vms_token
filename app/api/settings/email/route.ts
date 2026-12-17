import { connection } from "next/server";
import {
  emailSettingsResponseSchema,
  updateEmailSettingsInputSchema,
} from "@/features/email-settings/schemas/email-settings";
import { callCentral, errorResponse } from "@/lib/api/central-proxy";

const PATH = "/v1/settings/email";

export const GET = async () => {
  await connection();
  try {
    const data = await callCentral("get", PATH);
    return Response.json(emailSettingsResponseSchema.parse(data).data);
  } catch (error) {
    return errorResponse(error, "api/settings/email");
  }
};

export const PATCH = async (request: Request) => {
  const body = updateEmailSettingsInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!body.success) {
    return Response.json({ error: "Invalid email settings" }, { status: 400 });
  }
  try {
    const data = await callCentral("patch", PATH, body.data);
    return Response.json(emailSettingsResponseSchema.parse(data).data);
  } catch (error) {
    return errorResponse(error, "api/settings/email update");
  }
};

export const DELETE = async () => {
  try {
    await callCentral("delete", PATH);
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error, "api/settings/email delete");
  }
};
