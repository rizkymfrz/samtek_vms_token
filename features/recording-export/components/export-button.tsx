"use client";
import { DownloadIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ExportDialog } from "./export-dialog";
import type { ExportStream } from "../types";

export const ExportButton = ({
  edgeId,
  deviceId,
  deviceName,
  stream,
  day,
  ranges,
  isDisabled = false,
  size = "icon",
}: {
  edgeId: string;
  deviceId: string;
  deviceName: string;
  stream: ExportStream;
  day: Date;
  ranges: { from: number; to: number }[];
  isDisabled?: boolean;
  size?: "icon" | "icon-sm";
}) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button
        variant="secondary"
        size={size}
        aria-label="Export recording"
        title="Export recording"
        disabled={isDisabled}
        onClick={() => setIsOpen(true)}
      >
        <DownloadIcon />
      </Button>
      <ExportDialog
        open={isOpen}
        onOpenChange={setIsOpen}
        edgeId={edgeId}
        deviceId={deviceId}
        deviceName={deviceName}
        stream={stream}
        day={day}
        ranges={ranges}
      />
    </>
  );
};
