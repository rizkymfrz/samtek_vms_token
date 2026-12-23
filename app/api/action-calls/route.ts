import { connection } from "next/server";
import { getActionCalls } from "@/features/actions/services/get-action-calls";
import { edgeErrorResponse } from "@/lib/api/edge-proxy";

export const GET = async (request: Request) => {
  await connection();
  const edgeId = new URL(request.url).searchParams.get("edgeId");
  try {
    return Response.json(await getActionCalls(edgeId));
  } catch (error) {
    return edgeErrorResponse(error, "api/action-calls");
  }
};
