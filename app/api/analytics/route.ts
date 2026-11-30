import { connection } from "next/server";
import { getAnalyticCatalog } from "@/features/analytic-catalog/services/get-catalog";
import { errorResponse } from "@/lib/api/central-proxy";

export const GET = async () => {
  await connection();
  try {
    return Response.json(await getAnalyticCatalog());
  } catch (error) {
    return errorResponse(error, "api/analytics");
  }
};
