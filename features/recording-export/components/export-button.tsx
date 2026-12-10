"use client";
import { DownloadIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ExportDialog } from "./export-dialog";
import type { useExportSelection } from "../hooks/use-export-selection";
import type { ExportCamera } from "../types";

export const ExportButton = ({
  cameras,
  day,
  ranges,
  picker,
  isDisabled = false,
  unsupportedReason,
}: {
  cameras: ExportCamera[];
  day: Date;
  ranges: { from: number; to: number }[];
  picker: ReturnType<typeof useExportSelection>;
  isDisabled?: boolean;
  unsupportedReason?: string;
}) => {
  const { isSelecting, selection } = picker;
  return (
    <>
      <Button
        variant={isSelecting ? "default" : "secondary"}
        size="icon"
        aria-label="Export recording"
        aria-pressed={isSelecting}
        title={unsupportedReason ?? "Export recording"}
        disabled={isDisabled || cameras.length === 0}
        aria-description={
          unsupportedReason ??
          (isDisabled || cameras.length === 0
            ? "Recordings cannot be exported while the camera is offline."
            : undefined)
        }
        onClick={isSelecting ? picker.stop : picker.start}
      >
        <DownloadIcon />
      </Button>
      {picker.isOpen && (
        <ExportDialog
          open
          onOpenChange={(next) => {
            if (!next) picker.stop();
          }}
          cameras={cameras}
          day={day}
          ranges={ranges}
          selection={selection}
        />
      )}
    </>
  );
};
