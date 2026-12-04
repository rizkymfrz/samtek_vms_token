"use client";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { LIVE_STALE_TIME_MS, QUERY_KEYS } from "@/config/query";
import { fetchHistory } from "../services/fetch-history";
import type { HistoryData } from "../types";

export const useAlarmHistory = (
  serverId: string | null,
  page: number,
  initial: HistoryData["initial"],
) =>
  useQuery({
    queryKey: [...QUERY_KEYS.alarmNotifications, serverId, page],
    queryFn: () => fetchHistory(serverId as string, page + 1),
    enabled: serverId !== null,
    initialData:
      initial && initial.serverId === serverId && page === 0
        ? initial.page
        : undefined,
    placeholderData: keepPreviousData,
    staleTime: LIVE_STALE_TIME_MS,
  });
