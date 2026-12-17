"use client";
import { useQuery } from "@tanstack/react-query";
import { LIVE_STALE_TIME_MS, QUERY_KEYS } from "@/config/query";
import { fetchLicenseServers } from "../services/fetch-license-servers";

export const useLicenseServers = () =>
  useQuery({
    queryKey: [...QUERY_KEYS.license, "servers"],
    queryFn: fetchLicenseServers,
    staleTime: LIVE_STALE_TIME_MS,
  });
