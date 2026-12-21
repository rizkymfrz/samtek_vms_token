import {
  CalendarClockIcon,
  CalendarIcon,
  CircleDotIcon,
  CopyIcon,
  FileWarningIcon,
  HardDriveIcon,
  HistoryIcon,
  PieChartIcon,
  ShieldIcon,
} from "lucide-react";
import { DetailField } from "@/components/shared/detail-fields";
import { StatusDot } from "@/components/shared/status-dot";
import { formatBytes } from "@/lib/format-bytes";
import { formatShortDateTime } from "@/lib/format-date";
import { REASON_LABEL, STATE_LABEL, STATE_TONE } from "../lib/disk-status";
import type { StorageServer } from "../types";

const count = (value: number, noun: string) =>
  `${value} ${value === 1 ? noun : `${noun}s`}`;

const NOTICE = {
  off: "Backup is off on this edge server.",
  unreachable: "The edge server does not answer.",
} as const;

export const BackupStatusCard = ({ server }: { server: StorageServer }) => {
  const { report } = server;
  return (
    <section
      aria-label={`Backup of ${server.name}`}
      className="flex flex-col gap-4 rounded border bg-background p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="truncate text-sm font-medium">{server.name}</h2>
        {report && (
          <span
            title={report.reason ? REASON_LABEL[report.reason] : undefined}
            className="flex items-center gap-2 text-xs whitespace-nowrap"
          >
            <StatusDot status={STATE_TONE[report.state]} />
            {STATE_LABEL[report.state]}
          </span>
        )}
      </div>
      {!report ? (
        <p className="text-xs text-muted-foreground">
          {server.edge === "ok"
            ? "The edge server has not reported a backup."
            : NOTICE[server.edge]}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <DetailField
            icon={CircleDotIcon}
            label="Status"
            value={STATE_LABEL[report.state]}
          />
          <DetailField
            icon={HardDriveIcon}
            label="Disk"
            value={report.disk ? report.disk.mount : "None"}
          />
          <DetailField
            icon={PieChartIcon}
            label="Free space"
            value={
              report.disk
                ? `${formatBytes(report.disk.freeBytes)} of ${formatBytes(report.disk.totalBytes)}`
                : "—"
            }
          />
          <DetailField
            icon={CalendarIcon}
            label="Last backup"
            value={
              report.lastSuccessAt
                ? formatShortDateTime(report.lastSuccessAt)
                : "Never"
            }
          />
          <DetailField
            icon={CalendarClockIcon}
            label="Next backup"
            value={
              report.nextRunAt ? formatShortDateTime(report.nextRunAt) : "—"
            }
          />
          <DetailField
            icon={CopyIcon}
            label="Copied"
            value={`${count(report.copiedFiles, "file")}, ${formatBytes(report.copiedBytes)}`}
          />
          <DetailField
            icon={FileWarningIcon}
            label="Skipped"
            value={count(report.skippedCount, "file")}
          />
          {report.settings && (
            <>
              <DetailField
                icon={HistoryIcon}
                label="Retention"
                value={
                  report.settings.retentionDays === 0
                    ? "Keep everything"
                    : count(report.settings.retentionDays, "day")
                }
              />
              <DetailField
                icon={ShieldIcon}
                label="Reserved space"
                value={formatBytes(report.settings.reserveMb * 1024 * 1024)}
              />
            </>
          )}
        </div>
      )}
    </section>
  );
};
