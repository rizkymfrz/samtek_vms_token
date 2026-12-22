"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { mqttConfig } from "@/config/mqtt";
import { LIVE_STALE_TIME_MS, QUERY_KEYS } from "@/config/query";
import {
  subscribeEdgeEvents,
  subscribeEdgeReconnect,
} from "@/features/edge-status";
import { type LiveProgress, nextLive, withLive } from "../lib/live-progress";
import { fetchStorage } from "../services/fetch-storage";
import type { StorageData } from "../types";

const POLL_INTERVAL_MS = 15_000;
const RUNNING_POLL_INTERVAL_MS = 5_000;

export const useStorage = (initialData: StorageData) => {
  const queryClient = useQueryClient();
  const [live, setLive] = useState<LiveProgress>({});
  const liveRef = useRef<LiveProgress>({});
  useEffect(() => {
    if (!mqttConfig) return;
    const refresh = () =>
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.storage });
    const stopEvents = subscribeEdgeEvents((event) => {
      if (event.kind !== "backup") return;
      const wasLive = event.edgeId in liveRef.current;
      liveRef.current = nextLive(liveRef.current, event.edgeId, event.live);
      setLive(liveRef.current);
      if (event.live?.state === "running" && wasLive) return;
      refresh();
    });
    const stopReconnect = subscribeEdgeReconnect(refresh);
    return () => {
      stopEvents();
      stopReconnect();
    };
  }, [queryClient]);
  const query = useQuery({
    queryKey: QUERY_KEYS.storage,
    queryFn: fetchStorage,
    initialData,
    staleTime: LIVE_STALE_TIME_MS,
    refetchInterval: (query) => {
      if (mqttConfig === null) return POLL_INTERVAL_MS;
      const isRunning = query.state.data?.servers.some(
        (server) =>
          server.report?.state === "running" && !(server.id in liveRef.current),
      );
      return isRunning ? RUNNING_POLL_INTERVAL_MS : false;
    },
  });
  const data = useMemo(
    () => ({ ...query.data, servers: withLive(query.data.servers, live) }),
    [query.data, live],
  );
  return { ...query, data };
};
