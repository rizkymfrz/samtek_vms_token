import { connection } from "next/server";
import {
  contactResponseSchema,
  createContactInputSchema,
} from "@/features/contacts/schemas/contact";
import { getContacts } from "@/features/contacts/services/get-contacts";
import { callCentral, errorResponse } from "@/lib/api/central-proxy";

export const GET = async () => {
  await connection();
  try {
    return Response.json(await getContacts());
  } catch (error) {
    return errorResponse(error, "api/contacts");
  }
};

export const POST = async (request: Request) => {
  const body = createContactInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!body.success) {
    return Response.json({ error: "Invalid contact data" }, { status: 400 });
  }
  try {
    const data = await callCentral("post", "/v1/contacts", body.data);
    return Response.json(contactResponseSchema.parse(data).data, {
      status: 201,
    });
  } catch (error) {
    return errorResponse(error, "api/contacts create");
  }
};
