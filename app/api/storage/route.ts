import { connection } from "next/server";
import { getStorage } from "@/features/storage/services/get-storage";
import { errorResponse } from "@/lib/api/central-proxy";

export const GET = async () => {
  await connection();
  try {
    return Response.json(await getStorage());
  } catch (error) {
    return errorResponse(error, "api/storage");
  }
};
