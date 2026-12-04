"use client";
import { DownloadIcon, LoaderIcon } from "lucide-react";
import { useState } from "react";
import { DatePicker } from "@/components/shared/date-picker";
import { TimePicker } from "@/components/shared/time-picker";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogSection,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { useRecordingExport } from "../hooks/use-recording-export";
import {
  defaultWindow,
  formatBytes,
  rangeProblem,
  timeOf,
  withTime,
} from "../lib/range";
import type { ExportStream } from "../types";

type ExportTarget = {
  edgeId: string;
  deviceId: string;
  deviceName: string;
  stream: ExportStream;
  day: Date;
  ranges: { from: number; to: number }[];
};

const ExportForm = ({
  edgeId,
  deviceId,
  deviceName,
  stream,
  day,
  ranges,
  onClose,
}: ExportTarget & { onClose: () => void }) => {
  const [initial] = useState(() => defaultWindow(ranges, day));
  const [startDay, setStartDay] = useState<Date | undefined>(initial.start);
  const [startTime, setStartTime] = useState(timeOf(initial.start));
  const [endDay, setEndDay] = useState<Date | undefined>(initial.end);
  const [endTime, setEndTime] = useState(timeOf(initial.end));
  const exporter = useRecordingExport(edgeId);
  const { job } = exporter;
  const since = startDay ? withTime(startDay, startTime) : null;
  const until = endDay ? withTime(endDay, endTime) : null;
  const problem =
    since && until ? rangeProblem(since, until) : "Pick a start and an end.";
  const isPending = job?.status === "pending";
  const requested =
    since && until ? (until.getTime() - since.getTime()) / 1000 : 0;
  return (
    <>
      <DialogHeader icon={DownloadIcon}>
        <DialogTitle>Export recording</DialogTitle>
        <DialogDescription>
          Download a recording for a time range.
        </DialogDescription>
      </DialogHeader>
      <Separator />
      <DialogBody>
        <DialogSection>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Camera</span>
            <span className="truncate text-sm">{deviceName}</span>
            <span className="text-xs text-muted-foreground">
              {stream === "main" ? "Main stream" : "Sub stream"}
            </span>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-xs text-muted-foreground">Start</span>
            <DatePicker
              label="Start date"
              value={startDay}
              onChange={setStartDay}
              disabled={{ after: new Date() }}
            />
            <TimePicker
              label="Start"
              value={startTime}
              onChange={setStartTime}
            />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-xs text-muted-foreground">End</span>
            <DatePicker
              label="End date"
              value={endDay}
              onChange={setEndDay}
              disabled={{ after: new Date() }}
            />
            <TimePicker label="End" value={endTime} onChange={setEndTime} />
          </div>
          {job === null && problem && (
            <span role="alert" className="text-xs text-destructive">
              {problem}
            </span>
          )}
          {isPending && (
            <Progress
              value={Math.min(
                100,
                Math.round(
                  (job.progressSeconds / Math.max(requested, 1)) * 100,
                ),
              )}
            />
          )}
          {isPending && (
            <span className="text-xs text-muted-foreground">
              Preparing the file… About {formatBytes(job.estimatedBytes)}.
            </span>
          )}
          {job?.status === "ready" && (
            <span className="text-xs text-muted-foreground">
              Ready: {formatBytes(job.bytes ?? job.estimatedBytes)}. The file is
              kept for a limited time.
            </span>
          )}
          {job?.status === "failed" && (
            <span role="alert" className="text-xs text-destructive">
              {job.problem ?? "Failed to export the recording."}
            </span>
          )}
          {exporter.error && (
            <span role="alert" className="text-xs text-destructive">
              {exporter.error}
            </span>
          )}
        </DialogSection>
      </DialogBody>
      <Separator />
      <DialogFooter>
        <Button
          variant="secondary"
          onClick={() => {
            if (isPending) exporter.cancel();
            onClose();
          }}
        >
          {isPending ? "Cancel export" : "Close"}
        </Button>
        {job?.status === "ready" && exporter.fileUrl ? (
          <Button
            nativeButton={false}
            render={<a href={exporter.fileUrl} download />}
          >
            <DownloadIcon />
            Download
          </Button>
        ) : job?.status === "failed" ? (
          <Button onClick={exporter.reset}>Try again</Button>
        ) : (
          <Button
            disabled={problem !== null || exporter.isStarting || isPending}
            onClick={() =>
              since &&
              until &&
              exporter.start({ deviceId, stream, since, until })
            }
          >
            {exporter.isStarting || isPending ? (
              <LoaderIcon className="animate-spin" />
            ) : (
              <DownloadIcon />
            )}
            Export
          </Button>
        )}
      </DialogFooter>
    </>
  );
};

export const ExportDialog = ({
  open,
  onOpenChange,
  ...target
}: ExportTarget & { open: boolean; onOpenChange: (open: boolean) => void }) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent size="sm" onDoubleClick={(event) => event.stopPropagation()}>
      <ExportForm {...target} onClose={() => onOpenChange(false)} />
    </DialogContent>
  </Dialog>
);
