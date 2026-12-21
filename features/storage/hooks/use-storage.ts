"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { mqttConfig } from "@/config/mqtt";
import { LIVE_STALE_TIME_MS, QUERY_KEYS } from "@/config/query";
import {
  subscribeEdgeEvents,
  subscribeEdgeReconnect,
} from "@/features/edge-status";
import { fetchStorage } from "../services/fetch-storage";
import type { StorageData } from "../types";

const POLL_INTERVAL_MS = 15_000;

export const useStorage = (initialData: StorageData) => {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!mqttConfig) return;
    const refresh = () =>
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.storage });
    const stopEvents = subscribeEdgeEvents((event) => {
      if (event.kind === "backup") refresh();
    });
    const stopReconnect = subscribeEdgeReconnect(refresh);
    return () => {
      stopEvents();
      stopReconnect();
    };
  }, [queryClient]);
  return useQuery({
    queryKey: QUERY_KEYS.storage,
    queryFn: fetchStorage,
    initialData,
    staleTime: LIVE_STALE_TIME_MS,
    refetchInterval: mqttConfig === null ? POLL_INTERVAL_MS : false,
  });
};
