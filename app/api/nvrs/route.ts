import { connection } from "next/server";
import { getNvrs } from "@/features/nvrs/services/get-nvrs";
import { errorResponse } from "@/lib/api/central-proxy";

export const GET = async () => {
  await connection();
  try {
    return Response.json(await getNvrs());
  } catch (error) {
    return errorResponse(error, "api/nvrs");
  }
};
