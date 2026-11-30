"use client";
import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/config/query";
import { EMPTY_CATALOG } from "../lib/catalog";
import { fetchAnalyticCatalog } from "../services/fetch-catalog";

export const useAnalyticDirectory = () =>
  useQuery({
    queryKey: QUERY_KEYS.analyticCatalog,
    queryFn: fetchAnalyticCatalog,
    staleTime: 300_000,
  }).data ?? EMPTY_CATALOG;
