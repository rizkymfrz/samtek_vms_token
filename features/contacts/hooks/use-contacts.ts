"use client";
import { useQuery } from "@tanstack/react-query";
import { LIVE_STALE_TIME_MS, QUERY_KEYS } from "@/config/query";
import { fetchContacts } from "../services/fetch-contacts";
import type { ContactsData } from "../types";

export const useContacts = (initialData: ContactsData) =>
  useQuery({
    queryKey: QUERY_KEYS.contacts,
    queryFn: fetchContacts,
    initialData,
    staleTime: LIVE_STALE_TIME_MS,
  });
