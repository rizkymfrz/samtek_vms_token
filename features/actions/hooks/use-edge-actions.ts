"use client";
import { useQuery } from "@tanstack/react-query";
import { LIVE_STALE_TIME_MS, QUERY_KEYS } from "@/config/query";
import { fetchActions } from "../services/fetch-actions";

export const useEdgeActions = (edgeServerId: string) =>
  useQuery({
    queryKey: QUERY_KEYS.actions,
    queryFn: fetchActions,
    staleTime: LIVE_STALE_TIME_MS,
    select: (data) =>
      data.actions.filter((action) => action.edgeServerId === edgeServerId),
  });
