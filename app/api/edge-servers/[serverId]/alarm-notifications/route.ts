import { connection } from "next/server";
import { getHistoryPage } from "@/features/alarm-notifications/services/get-history";
import { errorResponse, isValidIds } from "@/lib/api/central-proxy";

export const GET = async (
  request: Request,
  { params }: { params: Promise<{ serverId: string }> },
) => {
  await connection();
  const { serverId } = await params;
  const page = Number(new URL(request.url).searchParams.get("page") ?? "1");
  if (!isValidIds(serverId) || !Number.isInteger(page) || page < 1) {
    return new Response(null, { status: 404 });
  }
  try {
    return Response.json(await getHistoryPage(serverId, page));
  } catch (error) {
    return errorResponse(error, "api/alarm-notifications");
  }
};
