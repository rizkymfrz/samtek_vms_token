import {
  backupSettingsResponseSchema,
  updateSettingsInputSchema,
} from "@/features/storage/schemas/storage";
import {
  callCentral,
  errorResponse,
  isValidIds,
} from "@/lib/api/central-proxy";

export const PATCH = async (
  request: Request,
  { params }: { params: Promise<{ serverId: string }> },
) => {
  const { serverId } = await params;
  if (!isValidIds(serverId)) return new Response(null, { status: 404 });
  const body = updateSettingsInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!body.success) {
    return Response.json({ error: "Invalid backup settings" }, { status: 400 });
  }
  try {
    const data = await callCentral(
      "patch",
      `/v1/edge-servers/${serverId}/backup/settings`,
      body.data,
    );
    return Response.json(backupSettingsResponseSchema.parse(data).data);
  } catch (error) {
    return errorResponse(error, "api/backup-settings update");
  }
};
