import { http } from "@/lib/axios/browser-client";
import type {
  AlertExportFilters,
  AlertExportFormat,
} from "../schemas/export-query";

export const downloadAlertsExport = async (
  query: AlertExportFilters,
  format: AlertExportFormat,
  note: string,
) => {
  const response = await http.get<Blob>("/api/alerts/export", {
    params: {
      format,
      ...(note.trim() && { note: note.trim() }),
      since: query.since,
      ...(query.until !== null && { until: query.until }),
      risk: query.risk,
      title: query.title,
      camera: query.camera,
      query: query.query,
    },
    responseType: "blob",
  });
  const name =
    /filename="([^"]+)"/.exec(
      String(response.headers["content-disposition"] ?? ""),
    )?.[1] ?? `alarms.${format}`;
  const url = URL.createObjectURL(response.data);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
};
