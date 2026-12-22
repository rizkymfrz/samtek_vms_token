"use client";
import { format } from "date-fns";
import {
  ClockIcon,
  DownloadIcon,
  LoaderIcon,
  SignalIcon,
  VideoIcon,
} from "lucide-react";
import { useState } from "react";
import { DatePicker } from "@/components/shared/date-picker";
import { MultiSelect } from "@/components/shared/multi-select";
import { Pick } from "@/components/shared/pick";
import { TimePicker } from "@/components/shared/time-picker";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogDivider,
  DialogFooter,
  DialogHeader,
  DialogSection,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { useFailureToast } from "@/hooks/use-failure-toast";
import { formatBytes } from "@/lib/format-bytes";
import {
  type ExportItem,
  itemKey,
  useRecordingExports,
} from "../hooks/use-recording-exports";
import { defaultWindow, rangeProblem, timeOf, withTime } from "../lib/range";
import { MAX_EXPORT_CAMERAS, ZIP_MAX_BYTES } from "../schemas/export";
import { exportFileUrl, exportZipUrl } from "../services/export-api";
import type { ExportCamera, ExportStream } from "../types";

type ExportTarget = {
  cameras: ExportCamera[];
  day: Date;
  ranges: { from: number; to: number }[];
  selection?: { start: number; end: number } | null;
};

const STREAM_ITEMS = [
  { value: "sub", label: "Sub stream" },
  { value: "main", label: "Main stream" },
];

const ItemRow = ({
  item,
  requested,
  isListed,
}: {
  item: ExportItem;
  requested: number;
  isListed: boolean;
}) => {
  const { job, status, camera } = item;
  const detail = (
    <>
      {status === "waiting" && (
        <span className="text-xs text-muted-foreground">Waiting…</span>
      )}
      {status === "pending" && (
        <>
          <Progress
            variant="segmented"
            value={Math.min(
              100,
              Math.round(((job?.progressSeconds ?? 0) / requested) * 100),
            )}
          />
          <span className="text-xs text-muted-foreground">
            Preparing the file…
            {job && job.estimatedBytes > 0
              ? ` About ${formatBytes(job.estimatedBytes)}.`
              : ""}
          </span>
        </>
      )}
      {status === "ready" && job && (
        <span className="text-xs text-muted-foreground">
          Ready · {formatBytes(job.bytes ?? job.estimatedBytes)}
        </span>
      )}
      {status === "failed" && (
        <span className="text-xs text-muted-foreground">
          Failed to export the recording.
        </span>
      )}
    </>
  );
  if (!isListed) return <div className="flex flex-col gap-1">{detail}</div>;
  return (
    <div className="flex items-center gap-4 rounded border bg-card p-2">
      <span className="flex size-8 shrink-0 items-center justify-center rounded bg-muted text-muted-foreground">
        <VideoIcon className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-sm font-medium">
          {camera.deviceName}
        </span>
        {detail}
      </div>
      {status === "waiting" && (
        <ClockIcon className="size-4 shrink-0 text-muted-foreground" />
      )}
      {status === "pending" && (
        <LoaderIcon className="size-4 shrink-0 animate-spin text-muted-foreground" />
      )}
      {status === "failed" && (
        <Button
          size="icon"
          disabled
          aria-label={`Download ${camera.deviceName}`}
          aria-description={item.error ?? undefined}
          title={`Download ${camera.deviceName}`}
        >
          <DownloadIcon />
        </Button>
      )}
      {status === "ready" && job && (
        <Button
          size="icon"
          aria-label={`Download ${camera.deviceName}`}
          title={`Download ${camera.deviceName}`}
          nativeButton={false}
          render={<a href={exportFileUrl(camera.edgeId, job.id)} download />}
        >
          <DownloadIcon />
        </Button>
      )}
    </div>
  );
};

const ExportForm = ({
  isOpen,
  cameras,
  day,
  ranges,
  selection = null,
  onClose,
}: ExportTarget & { isOpen: boolean; onClose: () => void }) => {
  const [selectedKeys, setSelectedKeys] = useState(() =>
    cameras.slice(0, MAX_EXPORT_CAMERAS).map(itemKey),
  );
  const [preferred, setPreferred] = useState<ExportStream | null>(null);
  const [initial] = useState(() =>
    selection
      ? { start: new Date(selection.start), end: new Date(selection.end) }
      : defaultWindow(ranges, day),
  );
  const [startDay, setStartDay] = useState<Date | undefined>(initial.start);
  const [startTime, setStartTime] = useState(timeOf(initial.start));
  const [endDay, setEndDay] = useState<Date | undefined>(initial.end);
  const [endTime, setEndTime] = useState(timeOf(initial.end));
  const exporter = useRecordingExports();
  const { items } = exporter;
  const isLocked = items !== null;
  useFailureToast(
    "Failed to export the recording",
    isOpen
      ? (items ?? [])
          .filter((item) => item.status === "failed" && item.error)
          .map((item) =>
            cameras.length > 1
              ? `${item.camera.deviceName}: ${item.error}`
              : item.error,
          )
      : [],
  );
  const chosen = cameras.filter((camera) =>
    selectedKeys.includes(itemKey(camera)),
  );
  const hasAnySub = chosen.some((camera) => camera.hasSubStream);
  const streamOf = (camera: ExportCamera): ExportStream =>
    camera.hasSubStream ? (preferred ?? camera.stream) : "main";
  const stream = chosen[0] ? streamOf(chosen[0]) : "main";
  const since = startDay ? withTime(startDay, startTime) : null;
  const until = endDay ? withTime(endDay, endTime) : null;
  const problem =
    chosen.length === 0
      ? "Choose at least one camera."
      : since && until
        ? rangeProblem(since, until)
        : "Pick a start and an end.";
  const requested =
    since && until
      ? Math.max((until.getTime() - since.getTime()) / 1000, 1)
      : 1;
  const ready = items?.filter((item) => item.status === "ready") ?? [];
  const readyBytes = ready.reduce(
    (sum, item) => sum + (item.job?.bytes ?? 0),
    0,
  );
  const isTooLarge = readyBytes > ZIP_MAX_BYTES;
  const isSettled = items !== null && !exporter.isRunning;
  const nameOf = (item: ExportItem) =>
    `${item.camera.deviceName}_${item.camera.stream}_${format(since ?? new Date(), "yyyyMMdd-HHmmss")}`;
  const first = ready[0];
  return (
    <DialogContent
      size={isLocked && cameras.length > 1 ? "md" : "sm"}
      onDoubleClick={(event) => event.stopPropagation()}
    >
      <DialogHeader icon={DownloadIcon}>
        <DialogTitle>Export recording</DialogTitle>
        <DialogDescription>
          Download a recording for a time range.
        </DialogDescription>
      </DialogHeader>
      <Separator />
      <DialogBody>
        <DialogSection>
          {cameras.length > 1 && !isLocked && (
            <div className="flex flex-col gap-2">
              <span className="text-xs text-muted-foreground">Cameras</span>
              <MultiSelect
                options={cameras.map(itemKey)}
                value={selectedKeys}
                onChange={(next) =>
                  setSelectedKeys(next.slice(0, MAX_EXPORT_CAMERAS))
                }
                format={(key) =>
                  cameras.find((camera) => itemKey(camera) === key)
                    ?.deviceName ?? key
                }
                placeholder="Add camera…"
              />
            </div>
          )}
          <div className="flex flex-col gap-2">
            <span className="text-xs text-muted-foreground">Stream</span>
            <Pick
              label="Stream quality"
              icon={SignalIcon}
              items={
                hasAnySub
                  ? STREAM_ITEMS
                  : STREAM_ITEMS.filter((item) => item.value === "main")
              }
              value={stream}
              onChange={(next) => setPreferred(next as ExportStream)}
              isDisabled={isLocked || !hasAnySub}
              className="w-full"
            />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-xs text-muted-foreground">Start</span>
            <DatePicker
              label="Start date"
              isDisabled={isLocked}
              value={startDay}
              onChange={setStartDay}
              disabled={{ after: new Date() }}
            />
            <TimePicker
              label="Start"
              isDisabled={isLocked}
              value={startTime}
              onChange={setStartTime}
            />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-xs text-muted-foreground">End</span>
            <DatePicker
              label="End date"
              isDisabled={isLocked}
              value={endDay}
              onChange={setEndDay}
              disabled={{ after: new Date() }}
            />
            <TimePicker
              label="End"
              isDisabled={isLocked}
              value={endTime}
              onChange={setEndTime}
            />
          </div>
          {!isLocked && problem && (
            <span role="alert" className="text-xs text-destructive">
              {problem}
            </span>
          )}
          {isLocked && cameras.length === 1 && items[0] && (
            <ItemRow item={items[0]} requested={requested} isListed={false} />
          )}
        </DialogSection>
        {cameras.length > 1 && items && (
          <>
            <DialogDivider />
            <DialogSection>
              <div className="flex flex-col gap-4">
                {items.map((item) => (
                  <ItemRow
                    key={itemKey(item.camera)}
                    item={item}
                    requested={requested}
                    isListed
                  />
                ))}
              </div>
              {isSettled && ready.length > 1 && (
                <span className="text-xs text-muted-foreground">
                  {isTooLarge
                    ? "The recordings are too large for one zip. Download each recording."
                    : `${ready.length} recordings ready. The files are kept for a limited time.`}
                </span>
              )}
            </DialogSection>
          </>
        )}
      </DialogBody>
      <Separator />
      <DialogFooter>
        <Button
          variant="secondary"
          onClick={() => {
            exporter.cancel();
            onClose();
          }}
        >
          {exporter.isRunning ? "Cancel export" : "Close"}
        </Button>
        {isSettled && ready.length === 0 ? (
          <Button onClick={exporter.cancel}>Try again</Button>
        ) : isSettled && ready.length === 1 && first?.job ? (
          <Button
            nativeButton={false}
            render={
              <a
                href={exportFileUrl(first.camera.edgeId, first.job.id)}
                download
              />
            }
          >
            <DownloadIcon />
            Download
          </Button>
        ) : isSettled && !isTooLarge ? (
          <Button
            nativeButton={false}
            render={
              <a
                href={exportZipUrl(
                  ready.flatMap((item) =>
                    item.job
                      ? [
                          {
                            edgeId: item.camera.edgeId,
                            exportId: item.job.id,
                            name: nameOf(item),
                          },
                        ]
                      : [],
                  ),
                )}
                download
              />
            }
          >
            <DownloadIcon />
            Download zip
          </Button>
        ) : (
          <Button
            disabled={problem !== null || exporter.isRunning || isSettled}
            onClick={() =>
              since &&
              until &&
              exporter.start(
                chosen.map((camera) => ({
                  ...camera,
                  stream: streamOf(camera),
                })),
                since,
                until,
              )
            }
          >
            {exporter.isRunning ? (
              <LoaderIcon className="animate-spin" />
            ) : (
              <DownloadIcon />
            )}
            Export
          </Button>
        )}
      </DialogFooter>
    </DialogContent>
  );
};

export const ExportDialog = ({
  open,
  onOpenChange,
  ...target
}: ExportTarget & { open: boolean; onOpenChange: (open: boolean) => void }) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <ExportForm {...target} isOpen={open} onClose={() => onOpenChange(false)} />
  </Dialog>
);
