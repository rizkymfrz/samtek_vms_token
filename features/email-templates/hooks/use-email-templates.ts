"use client";
import { useQuery } from "@tanstack/react-query";
import { LIVE_STALE_TIME_MS, QUERY_KEYS } from "@/config/query";
import { fetchTemplates } from "../services/fetch-templates";
import type { TemplateRecord } from "../types";

export const useEmailTemplates = (initialData: TemplateRecord[]) =>
  useQuery({
    queryKey: QUERY_KEYS.emailTemplates,
    queryFn: fetchTemplates,
    initialData,
    staleTime: LIVE_STALE_TIME_MS,
  });
