import { sendTestInputSchema } from "@/features/email-settings/schemas/email-settings";
import { CentralError } from "@/lib/api/central-client";
import { callCentral, errorResponse } from "@/lib/api/central-proxy";

const TEST_TIMEOUT_MS = 40_000;

export const POST = async (request: Request) => {
  const body = sendTestInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!body.success) {
    return Response.json(
      { error: "Enter a valid email address" },
      { status: 400 },
    );
  }
  try {
    await callCentral(
      "post",
      "/v1/settings/email/test",
      body.data,
      TEST_TIMEOUT_MS,
    );
    return new Response(null, { status: 204 });
  } catch (error) {
    if (error instanceof CentralError && error.code === "EMAIL_TEST_FAILED") {
      return Response.json(
        { error: error.message, code: error.code },
        { status: 502 },
      );
    }
    return errorResponse(error, "api/settings/email test");
  }
};
