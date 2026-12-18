"use client";
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect } from "react";
import { mqttConfig } from "@/config/mqtt";
import { QUERY_KEYS } from "@/config/query";
import { alertWindow, rangeKey } from "@/features/alerts/time-range";
import {
  type EdgeEvent,
  subscribeEdgeEvents,
  subscribeEdgeReconnect,
} from "@/features/edge-status";
import { toRow } from "../lib/event-row";
import { DEFAULT_FILTERS, type Filters } from "../lib/filter-events";
import { addEvent, mergeEvents } from "../lib/merge-events";
import { fetchCameraEvents } from "../services/fetch-camera-events";
import type { CameraEventsData } from "../types";

const POLL_INTERVAL_MS = 15_000;

const applyEvent = (
  previous: CameraEventsData,
  event: EdgeEvent,
  since: number,
) => {
  if (event.kind !== "camera") return previous;
  const row = toRow(
    event.edgeId,
    previous.edges[event.edgeId] ?? event.edgeId,
    event.data,
  );
  return row.at < since ? previous : addEvent(previous, row);
};

export const useCameraEvents = (
  initialData: CameraEventsData | undefined,
  filters: Filters,
) => {
  const key = rangeKey(filters);
  const queryKey = [...QUERY_KEYS.cameraEvents, key];
  const queryClient = useQueryClient();
  const isLive = mqttConfig !== null;
  useEffect(() => {
    if (!isLive) return;
    const queryKey = [...QUERY_KEYS.cameraEvents, key];
    const stopEvents = subscribeEdgeEvents((event) => {
      const window = alertWindow(filters, Date.now());
      if (window.until !== null) return;
      queryClient.setQueryData<CameraEventsData>(queryKey, (previous) =>
        previous ? applyEvent(previous, event, window.since) : previous,
      );
    });
    const stopReconnect = subscribeEdgeReconnect(() => {
      void queryClient.invalidateQueries({ queryKey });
    });
    return () => {
      stopEvents();
      stopReconnect();
    };
  }, [isLive, key, filters, queryClient]);
  return useQuery({
    queryKey,
    queryFn: async ({ client }) => {
      const window = alertWindow(filters, Date.now());
      const previous = client.getQueryData<CameraEventsData>(queryKey);
      const incoming = await fetchCameraEvents(window);
      return previous && window.until === null
        ? mergeEvents(previous, incoming, window.since)
        : incoming;
    },
    initialData: key === rangeKey(DEFAULT_FILTERS) ? initialData : undefined,
    placeholderData: keepPreviousData,
    refetchInterval: () =>
      mqttConfig === null && alertWindow(filters, Date.now()).until === null
        ? POLL_INTERVAL_MS
        : false,
  });
};
