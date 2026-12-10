"use client";
import { useQuery } from "@tanstack/react-query";
import { LIVE_STALE_TIME_MS, QUERY_KEYS } from "@/config/query";
import { fetchNvrs } from "../services/fetch-nvrs";

export const useEdgeNvrs = (edgeServerId: string) =>
  useQuery({
    queryKey: QUERY_KEYS.nvrs,
    queryFn: fetchNvrs,
    staleTime: LIVE_STALE_TIME_MS,
    select: (data) =>
      data.nvrs.filter((nvr) => nvr.edgeServerId === edgeServerId),
  });
