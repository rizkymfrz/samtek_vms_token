import {
  ActivityIcon,
  CalendarIcon,
  CircleCheckIcon,
  EllipsisIcon,
  FileTextIcon,
  HardDriveIcon,
  PieChartIcon,
  ServerIcon,
  ShieldCheckIcon,
  Trash2Icon,
} from "lucide-react";
import { StatusDot } from "@/components/shared/status-dot";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatBytes } from "@/lib/format-bytes";
import { formatDate } from "@/lib/format-date";
import { accessLabel, canPrepare, diskStatus } from "../lib/disk-status";
import type { DiskRow } from "../types";

const APPLY_LABEL = {
  applied: "Applied",
  rejected: "Rejected",
  pending: "Pending",
} as const;

const APPLY_DOT = {
  applied: "live",
  rejected: "danger",
  pending: "caution",
} as const;

const size = (row: DiskRow) =>
  row.totalBytes === null
    ? "—"
    : row.freeBytes === null
      ? formatBytes(row.totalBytes)
      : `${formatBytes(row.freeBytes)} free of ${formatBytes(row.totalBytes)}`;

export const DiskTable = ({
  rows,
  isPreparing,
  onSelect,
  onPrepare,
  onRemove,
}: {
  rows: DiskRow[];
  isPreparing: boolean;
  onSelect: (row: DiskRow) => void;
  onPrepare: (row: DiskRow) => void;
  onRemove: (row: DiskRow) => void;
}) => {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead icon={HardDriveIcon}>Disk</TableHead>
          <TableHead icon={ServerIcon}>Edge server</TableHead>
          <TableHead icon={FileTextIcon}>Filesystem</TableHead>
          <TableHead icon={PieChartIcon}>Space</TableHead>
          <TableHead icon={ShieldCheckIcon}>Access</TableHead>
          <TableHead icon={ActivityIcon}>Status</TableHead>
          <TableHead icon={CircleCheckIcon}>Configuration</TableHead>
          <TableHead icon={CalendarIcon}>Created</TableHead>
          <TableHead icon={EllipsisIcon} className="text-right">
            Actions
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => {
          const status = diskStatus(row);
          const apply = row.allowed
            ? (row.allowed.applyStatus ?? "pending")
            : null;
          return (
            <TableRow
              key={row.key}
              tabIndex={0}
              onClick={() => onSelect(row)}
              onKeyDown={(event) =>
                event.target === event.currentTarget &&
                event.key === "Enter" &&
                onSelect(row)
              }
              className="cursor-pointer outline-none focus-visible:bg-muted"
            >
              <TableCell>
                <div className="flex flex-col">
                  <span className="font-medium">{row.name}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {row.device ?? row.uuid}
                  </span>
                </div>
              </TableCell>
              <TableCell>{row.serverName}</TableCell>
              <TableCell className="text-muted-foreground">
                {row.filesystem ?? "—"}
              </TableCell>
              <TableCell className="text-muted-foreground tabular-nums">
                {size(row)}
              </TableCell>
              <TableCell>
                <Badge
                  variant={row.allowed?.isEnabled ? "default" : "secondary"}
                >
                  {accessLabel(row)}
                </Badge>
              </TableCell>
              <TableCell>
                <span className="flex items-center gap-2 whitespace-nowrap">
                  <StatusDot status={status.tone} />
                  {status.label}
                </span>
              </TableCell>
              <TableCell>
                {apply ? (
                  <span
                    title={row.allowed?.applyError?.message}
                    className="flex items-center gap-2 whitespace-nowrap"
                  >
                    <StatusDot status={APPLY_DOT[apply]} />
                    {APPLY_LABEL[apply]}
                  </span>
                ) : (
                  "—"
                )}
              </TableCell>
              <TableCell className="text-muted-foreground tabular-nums">
                {row.allowed ? formatDate(row.allowed.createdAt) : "—"}
              </TableCell>
              <TableCell onClick={(event) => event.stopPropagation()}>
                <div className="flex items-center justify-end gap-2">
                  {canPrepare(row) && (
                    <Button
                      variant="secondary"
                      disabled={isPreparing}
                      onClick={() => onPrepare(row)}
                    >
                      Prepare disk
                    </Button>
                  )}
                  {row.allowed && (
                    <Button
                      variant="destructive"
                      size="icon"
                      aria-label={`Remove ${row.name}`}
                      title={`Remove ${row.name}`}
                      onClick={() => onRemove(row)}
                    >
                      <Trash2Icon />
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
};
