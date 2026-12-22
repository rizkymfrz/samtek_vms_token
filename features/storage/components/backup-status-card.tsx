import {
  CalendarClockIcon,
  CalendarIcon,
  HardDriveIcon,
  HistoryIcon,
  ShieldIcon,
  TriangleAlertIcon,
} from "lucide-react";
import type { ComponentProps } from "react";
import { DetailField } from "@/components/shared/detail-fields";
import { StatusDot } from "@/components/shared/status-dot";
import { Progress } from "@/components/ui/progress";
import { percentLevel } from "@/features/servers/lib/metric-level";
import { formatBytes } from "@/lib/format-bytes";
import { formatShortDateTime } from "@/lib/format-date";
import { cn } from "@/lib/utils";
import { REASON_LABEL, STATE_LABEL, STATE_TONE } from "../lib/disk-status";
import { progressPercent, speedText } from "../lib/progress-text";
import type { BackupReport, StorageServer } from "../types";

const count = (value: number, noun: string) =>
  `${value} ${value === 1 ? noun : `${noun}s`}`;

const NOTICE = {
  off: "Backup is off on this edge server.",
  unreachable: "The edge server does not answer.",
} as const;

const problem = ({ state, reason }: BackupReport) => {
  if (state === "disk_full") {
    return "The disk has no space left for the next backup.";
  }
  if (state !== "failed") return null;
  return (reason && REASON_LABEL[reason]) ?? "The backup failed.";
};

const Zone = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    className={cn("flex flex-col gap-4 border-t p-4", className)}
    {...props}
  />
);

const RunFigure = ({
  label,
  value,
  unit,
}: {
  label: string;
  value: number;
  unit: string;
}) => (
  <div className="flex min-w-0 flex-col gap-0.5 p-4">
    <span className="text-[11px] text-muted-foreground">{label}</span>
    <span className="text-xl font-semibold tabular-nums">
      {value}
      <span className="ml-1 text-xs font-normal text-muted-foreground">
        {unit}
      </span>
    </span>
  </div>
);

const Chip = ({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof HistoryIcon;
  label: string;
  value: string;
}) => (
  <span className="flex items-center gap-2 rounded border bg-background px-2 py-1 text-xs">
    <Icon className="size-3 shrink-0 text-muted-foreground" />
    <span className="text-muted-foreground">{label}</span>
    {value}
  </span>
);

const DiskZone = ({ report }: { report: BackupReport }) => {
  const { disk, state } = report;
  if (!disk) {
    return (
      <Zone className="bg-muted">
        <span className="flex items-center gap-2 text-xs font-medium">
          <HardDriveIcon className="size-3.5 shrink-0 text-muted-foreground" />
          No disk connected
        </span>
        <span className="text-xs text-muted-foreground">
          Connect an allowed disk to the edge server.
        </span>
      </Zone>
    );
  }
  const used = Math.max(0, disk.totalBytes - disk.freeBytes);
  const percent =
    disk.totalBytes === 0 ? 0 : Math.round((used / disk.totalBytes) * 100);
  const isCritical =
    state === "disk_full" || percentLevel(percent) === "critical";
  return (
    <Zone className="bg-muted">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex min-w-0 items-center gap-2">
          <HardDriveIcon className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate font-mono">{disk.mount}</span>
        </span>
        <span className="text-muted-foreground">{disk.filesystem}</span>
      </div>
      <div
        className="flex h-2.5 gap-0.5"
        role="img"
        aria-label={`${percent}% of the disk is used`}
      >
        <div
          className={isCritical ? "bg-destructive" : "bg-chart-3"}
          style={{ width: `${percent}%` }}
        />
        <div className="flex-1 border bg-background" />
      </div>
      <div className="flex flex-wrap justify-between gap-x-4 text-xs text-muted-foreground tabular-nums">
        <span>{formatBytes(disk.freeBytes)} free</span>
        <span>
          {formatBytes(used)} used of {formatBytes(disk.totalBytes)}
        </span>
      </div>
    </Zone>
  );
};

const RunProgress = ({ report }: { report: BackupReport }) => {
  const { progress } = report;
  if (report.state !== "running" || !progress) return null;
  const percent = progressPercent(report.copiedBytes, progress.plannedBytes);
  const speed = speedText(progress);
  return (
    <Zone>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium tabular-nums">{percent}%</span>
        <span className="text-muted-foreground tabular-nums">
          {formatBytes(report.copiedBytes)} of{" "}
          {formatBytes(progress.plannedBytes)}
        </span>
      </div>
      <Progress
        variant="segmented"
        value={percent}
        aria-label={`Backup progress of ${percent}%`}
      />
      <div className="flex flex-wrap justify-between gap-x-4 text-xs text-muted-foreground tabular-nums">
        <span>
          {report.copiedFiles} of {progress.plannedFiles}{" "}
          {progress.plannedFiles === 1 ? "file" : "files"}
        </span>
        {speed && <span>{speed}</span>}
      </div>
    </Zone>
  );
};

export const BackupStatusCard = ({ server }: { server: StorageServer }) => {
  const { report } = server;
  const warning = report ? problem(report) : null;
  return (
    <section
      aria-label={`Backup of ${server.name}`}
      className="flex flex-col rounded border bg-background"
    >
      <div className="flex flex-col gap-4 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="truncate text-sm font-medium">{server.name}</h2>
          {report && (
            <span className="flex items-center gap-2 rounded-full border px-2 py-0.5 text-xs whitespace-nowrap">
              <StatusDot
                status={STATE_TONE[report.state]}
                className={
                  report.state === "running"
                    ? "animate-pulse motion-reduce:animate-none"
                    : undefined
                }
              />
              {STATE_LABEL[report.state]}
            </span>
          )}
        </div>
        {warning && (
          <p
            role="alert"
            className="flex items-center gap-2 rounded border border-destructive p-2 text-xs text-destructive"
          >
            <TriangleAlertIcon className="size-3.5 shrink-0" />
            {warning}
          </p>
        )}
        {!report ? (
          <p className="text-xs text-muted-foreground">
            {server.edge === "ok"
              ? "The edge server has not reported a backup."
              : NOTICE[server.edge]}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <DetailField
              icon={CalendarClockIcon}
              label="Last backup"
              value={
                report.lastSuccessAt
                  ? formatShortDateTime(report.lastSuccessAt)
                  : "Never"
              }
            />
            <DetailField
              icon={CalendarIcon}
              label="Next backup"
              value={
                report.nextRunAt ? formatShortDateTime(report.nextRunAt) : "—"
              }
            />
          </div>
        )}
      </div>
      {report && (
        <>
          <DiskZone report={report} />
          <RunProgress report={report} />
          <Zone>
            <div className="grid grid-cols-1 divide-y rounded border sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              {report.presentFiles === null ? (
                <RunFigure
                  label="Copied"
                  value={report.copiedFiles}
                  unit={`${report.copiedFiles === 1 ? "file" : "files"}, ${formatBytes(report.copiedBytes)}`}
                />
              ) : (
                <RunFigure
                  label="Already on disk"
                  value={report.presentFiles}
                  unit={`${report.presentFiles === 1 ? "file" : "files"}, ${formatBytes(report.presentBytes ?? 0)}`}
                />
              )}
              <RunFigure
                label="Skipped"
                value={report.skippedCount}
                unit={report.skippedCount === 1 ? "file" : "files"}
              />
            </div>
          </Zone>
          {report.settings && (
            <Zone className="flex-row flex-wrap">
              <Chip
                icon={HistoryIcon}
                label="Retention"
                value={
                  report.settings.retentionDays === 0
                    ? "Keep everything"
                    : count(report.settings.retentionDays, "day")
                }
              />
              <Chip
                icon={ShieldIcon}
                label="Reserved space"
                value={formatBytes(report.settings.reserveMb * 1024 * 1024)}
              />
            </Zone>
          )}
        </>
      )}
    </section>
  );
};
