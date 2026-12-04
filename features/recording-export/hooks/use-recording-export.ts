"use client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { messageOf } from "@/lib/axios/browser-client";
import {
  cancelExport,
  createExport,
  exportFileUrl,
  fetchExport,
} from "../services/export-api";
import type { ExportStream } from "../types";

const POLL_MS = 1000;

export const useRecordingExport = (edgeId: string) => {
  const create = useMutation({
    mutationFn: (input: {
      deviceId: string;
      stream: ExportStream;
      since: Date;
      until: Date;
    }) => createExport({ edgeId, ...input }),
  });
  const exportId = create.data?.id ?? null;
  const status = useQuery({
    queryKey: ["recording-export", edgeId, exportId],
    queryFn: () => fetchExport(edgeId, exportId as string),
    enabled: exportId !== null,
    initialData: create.data,
    refetchInterval: (query) =>
      query.state.data?.status === "pending" ? POLL_MS : false,
    retry: false,
  });
  const cancel = useMutation({
    mutationFn: () => cancelExport(edgeId, exportId as string),
    onSuccess: () => create.reset(),
  });
  const job = exportId === null ? null : (status.data ?? null);
  return {
    job,
    isStarting: create.isPending,
    error: create.error
      ? messageOf(create.error)
      : status.error
        ? messageOf(status.error)
        : null,
    start: create.mutate,
    cancel: cancel.mutate,
    reset: create.reset,
    fileUrl: exportId === null ? null : exportFileUrl(edgeId, exportId),
  };
};
