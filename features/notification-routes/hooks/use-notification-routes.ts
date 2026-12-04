"use client";
import { useQuery } from "@tanstack/react-query";
import { LIVE_STALE_TIME_MS, QUERY_KEYS } from "@/config/query";
import { fetchRoutes } from "../services/fetch-routes";
import type { RoutesData } from "../types";

export const useNotificationRoutes = (initialData: RoutesData) =>
  useQuery({
    queryKey: QUERY_KEYS.notificationRoutes,
    queryFn: fetchRoutes,
    initialData,
    staleTime: LIVE_STALE_TIME_MS,
  });
