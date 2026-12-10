"use client";
import { useQuery } from "@tanstack/react-query";
import { LIVE_STALE_TIME_MS, QUERY_KEYS } from "@/config/query";
import { fetchNvrs } from "../services/fetch-nvrs";
import type { NvrsData } from "../types";

export const useNvrs = (initialData: NvrsData) =>
  useQuery({
    queryKey: QUERY_KEYS.nvrs,
    queryFn: fetchNvrs,
    initialData,
    staleTime: LIVE_STALE_TIME_MS,
  });
