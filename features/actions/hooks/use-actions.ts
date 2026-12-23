"use client";
import { useQuery } from "@tanstack/react-query";
import { LIVE_STALE_TIME_MS, QUERY_KEYS } from "@/config/query";
import { fetchActions } from "../services/fetch-actions";
import type { ActionsData } from "../types";

export const useActions = (initialData: ActionsData) =>
  useQuery({
    queryKey: QUERY_KEYS.actions,
    queryFn: fetchActions,
    initialData,
    staleTime: LIVE_STALE_TIME_MS,
  });
