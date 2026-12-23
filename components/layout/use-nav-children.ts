"use client";
import { useQuery } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import type { NavChildren } from "@/config/navigation";
import { LIVE_STALE_TIME_MS, QUERY_KEYS } from "@/config/query";
import { fetchActions } from "@/features/actions/services/fetch-actions";
import { CAMERAS_QUERY_KEY } from "@/features/cameras/hooks/use-cameras";
import { fetchCameras } from "@/features/cameras/services/fetch-cameras";
import { FLOORPLAN_QUERY_KEY } from "@/features/floorplan/hooks/use-floorplan";
import { fetchFloorplan } from "@/features/floorplan/services/floorplan-api";
import { fetchNvrs } from "@/features/nvrs/services/fetch-nvrs";
import { SERVERS_QUERY_KEY } from "@/features/servers/hooks/use-servers";
import { fetchServers } from "@/features/servers/services/fetch-servers";
import { fetchSpeakers } from "@/features/speakers/services/fetch-speakers";
import { buildRows } from "@/features/storage/lib/disk-rows";
import { fetchStorage } from "@/features/storage/services/fetch-storage";

const subscribe = () => () => {};

type NavChild = { id: string; title: string; href: string };

export const useNavChildren = () => {
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const servers = useQuery({
    queryKey: SERVERS_QUERY_KEY,
    queryFn: fetchServers,
    staleTime: LIVE_STALE_TIME_MS,
  });
  const cameras = useQuery({
    queryKey: CAMERAS_QUERY_KEY,
    queryFn: fetchCameras,
    staleTime: LIVE_STALE_TIME_MS,
  });
  const floorplan = useQuery({
    queryKey: FLOORPLAN_QUERY_KEY,
    queryFn: fetchFloorplan,
    staleTime: LIVE_STALE_TIME_MS,
  });
  const speakers = useQuery({
    queryKey: QUERY_KEYS.speakers,
    queryFn: fetchSpeakers,
    staleTime: LIVE_STALE_TIME_MS,
  });
  const nvrs = useQuery({
    queryKey: QUERY_KEYS.nvrs,
    queryFn: fetchNvrs,
    staleTime: LIVE_STALE_TIME_MS,
  });
  const actions = useQuery({
    queryKey: QUERY_KEYS.actions,
    queryFn: fetchActions,
    staleTime: LIVE_STALE_TIME_MS,
  });
  const storage = useQuery({
    queryKey: QUERY_KEYS.storage,
    queryFn: fetchStorage,
    staleTime: LIVE_STALE_TIME_MS,
  });
  return {
    servers: (hydrated ? (servers.data?.servers ?? []) : []).map(
      ({ id, name }) => ({
        id,
        title: name,
        href: `/servers?id=${id}`,
      }),
    ),
    cameras: (hydrated ? (cameras.data?.cameras ?? []) : []).map(
      ({ id, name }) => ({
        id,
        title: name,
        href: `/cameras/${id}`,
      }),
    ),
    speakers: (hydrated ? (speakers.data?.speakers ?? []) : []).map(
      ({ id, edgeServerId, name }) => ({
        id: `${edgeServerId}-${id}`,
        title: name,
        href: `/speakers?id=${edgeServerId}-${id}`,
      }),
    ),
    nvrs: (hydrated ? (nvrs.data?.nvrs ?? []) : []).map(
      ({ id, edgeServerId, name }) => ({
        id: `${edgeServerId}-${id}`,
        title: name,
        href: `/nvrs?id=${edgeServerId}-${id}`,
      }),
    ),
    actions: (hydrated ? (actions.data?.actions ?? []) : []).map(
      ({ id, edgeServerId, name }) => ({
        id: `${edgeServerId}-${id}`,
        title: name,
        href: `/actions?id=${edgeServerId}-${id}`,
      }),
    ),
    storage: (hydrated ? buildRows(storage.data?.servers ?? []) : []).map(
      ({ key, name }) => ({
        id: key,
        title: name,
        href: `/storage?id=${key}`,
      }),
    ),
    floorplan: (hydrated ? (floorplan.data?.plans ?? []) : []).map(
      ({ id, name }) => ({
        id,
        title: name,
        href: `/floorplan?id=${id}`,
      }),
    ),
  } satisfies Record<NavChildren, NavChild[]>;
};
