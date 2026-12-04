import { http } from "@/lib/axios/browser-client";
import type { ExportJob, ExportStream } from "../types";

export const createExport = async (input: {
  edgeId: string;
  deviceId: string;
  stream: ExportStream;
  since: Date;
  until: Date;
}) =>
  (
    await http.post<ExportJob>("/api/recording-exports", {
      ...input,
      since: input.since.toISOString(),
      until: input.until.toISOString(),
    })
  ).data;

export const fetchExport = async (edgeId: string, exportId: string) =>
  (await http.get<ExportJob>(`/api/recording-exports/${edgeId}/${exportId}`))
    .data;

export const cancelExport = async (edgeId: string, exportId: string) => {
  await http.delete(`/api/recording-exports/${edgeId}/${exportId}`);
};

export const exportFileUrl = (edgeId: string, exportId: string) =>
  `/api/recording-exports/${edgeId}/${exportId}/file`;

export const exportZipUrl = (
  items: { edgeId: string; exportId: string; name: string }[],
) =>
  `/api/recording-exports/zip?items=${encodeURIComponent(JSON.stringify(items))}`;
