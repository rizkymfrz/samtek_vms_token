"use client";
import { useMutation } from "@tanstack/react-query";
import { useFailureToast } from "@/hooks/use-failure-toast";
import type {
  AlertExportFilters,
  AlertExportFormat,
} from "../schemas/export-query";
import { downloadAlertsExport } from "../services/export-alerts";

export const useExportAlerts = (onDone: () => void) => {
  const mutation = useMutation({
    mutationFn: (input: {
      query: AlertExportFilters;
      format: AlertExportFormat;
      note: string;
    }) => downloadAlertsExport(input.query, input.format, input.note),
    onSuccess: onDone,
  });
  useFailureToast("Failed to export alarms", [
    mutation.isError ? "The alarms could not be exported." : null,
  ]);
  return mutation;
};
