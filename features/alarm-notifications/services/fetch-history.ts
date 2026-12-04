import { http } from "@/lib/axios/browser-client";
import type { HistoryPage } from "../types";

export const fetchHistory = async (serverId: string, page: number) =>
  (
    await http.get<HistoryPage>(
      `/api/edge-servers/${serverId}/alarm-notifications`,
      { params: { page } },
    )
  ).data;
