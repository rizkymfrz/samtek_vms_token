"use client";
import { useQuery } from "@tanstack/react-query";
import { LIVE_STALE_TIME_MS, QUERY_KEYS } from "@/config/query";
import { fetchActionCalls } from "../services/action-api";

export const useActionCalls = () =>
  useQuery({
    queryKey: QUERY_KEYS.actionCalls,
    queryFn: fetchActionCalls,
    staleTime: LIVE_STALE_TIME_MS,
  });
