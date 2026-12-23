import { connection } from "next/server";
import { getActions } from "@/features/actions/services/get-actions";
import { errorResponse } from "@/lib/api/central-proxy";

export const GET = async () => {
  await connection();
  try {
    return Response.json(await getActions());
  } catch (error) {
    return errorResponse(error, "api/actions");
  }
};
