import { CentralError } from "@/lib/api/central-client";
import { callCentral } from "@/lib/api/central-proxy";
import { getCentralServers } from "@/lib/api/edge-registry";
import { requireAccessToken } from "@/lib/auth/session";
import { HISTORY_PAGE_SIZE } from "../lib/constants";
import { historyListSchema } from "../schemas/history";
import type { HistoryData, HistoryPage } from "../types";

export const getHistoryPage = async (
  serverId: string,
  page: number,
): Promise<HistoryPage> => {
  const body = historyListSchema.parse(
    await callCentral(
      "get",
      `/v1/edge-servers/${serverId}/alarm-notifications?page=${page}&pageSize=${HISTORY_PAGE_SIZE}`,
    ),
  );
  return { items: body.data, total: body.meta.total };
};

export const getHistory = async (): Promise<HistoryData> => {
  const servers = (await getCentralServers(await requireAccessToken())).map(
    ({ id, name }) => ({ id, name }),
  );
  const first = servers[0];
  return {
    servers,
    initial: first
      ? { serverId: first.id, page: await getHistoryPage(first.id, 1) }
      : null,
  };
};

export const getHistoryIfAllowed = () =>
  getHistory().catch((error: unknown) => {
    if (error instanceof CentralError && error.status === 403) return null;
    throw error;
  });
