import {
  ActivityIcon,
  CalendarIcon,
  CircleCheckIcon,
  EllipsisIcon,
  HardDriveIcon,
  NetworkIcon,
  PowerIcon,
  ServerIcon,
  Trash2Icon,
  VideoIcon,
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
import { formatDate } from "@/lib/format-date";
import { NvrStatus } from "./nvr-status";
import { applyState } from "../lib/apply-state";
import type { NvrRecord, NvrServerOption } from "../types";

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

export const NvrTable = ({
  nvrs,
  servers,
  onSelect,
  onDelete,
}: {
  nvrs: NvrRecord[];
  servers: NvrServerOption[];
  onSelect: (nvr: NvrRecord) => void;
  onDelete: (nvr: NvrRecord) => void;
}) => {
  const serverName = new Map(servers.map((server) => [server.id, server.name]));
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead icon={HardDriveIcon}>NVR</TableHead>
          <TableHead icon={ServerIcon}>Edge server</TableHead>
          <TableHead icon={NetworkIcon}>Address</TableHead>
          <TableHead icon={VideoIcon}>Channels</TableHead>
          <TableHead icon={PowerIcon}>Status</TableHead>
          <TableHead icon={ActivityIcon}>Connection</TableHead>
          <TableHead icon={CircleCheckIcon}>Configuration</TableHead>
          <TableHead icon={CalendarIcon}>Created</TableHead>
          <TableHead icon={EllipsisIcon} className="text-right">
            Actions
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {nvrs.map((nvr) => {
          const state = applyState(nvr);
          return (
            <TableRow
              key={`${nvr.edgeServerId}-${nvr.id}`}
              tabIndex={0}
              onClick={() => onSelect(nvr)}
              onKeyDown={(event) =>
                event.target === event.currentTarget &&
                event.key === "Enter" &&
                onSelect(nvr)
              }
              className="cursor-pointer outline-none focus-visible:bg-muted"
            >
              <TableCell>
                <span className="font-medium">{nvr.name}</span>
              </TableCell>
              <TableCell>
                {serverName.get(nvr.edgeServerId) ?? "Unknown"}
              </TableCell>
              <TableCell className="text-muted-foreground tabular-nums">
                {nvr.host}:{nvr.port}
              </TableCell>
              <TableCell className="text-muted-foreground tabular-nums">
                {nvr.maxChannels}
              </TableCell>
              <TableCell>
                <Badge variant={nvr.isEnabled ? "default" : "secondary"}>
                  {nvr.isEnabled ? "Enabled" : "Disabled"}
                </Badge>
              </TableCell>
              <TableCell>
                <NvrStatus edgeServerId={nvr.edgeServerId} nvrId={nvr.id} />
              </TableCell>
              <TableCell>
                <span
                  title={nvr.applyError?.message}
                  className="flex items-center gap-2 whitespace-nowrap"
                >
                  <StatusDot status={APPLY_DOT[state]} />
                  {APPLY_LABEL[state]}
                </span>
              </TableCell>
              <TableCell className="text-muted-foreground tabular-nums">
                {formatDate(nvr.createdAt)}
              </TableCell>
              <TableCell onClick={(event) => event.stopPropagation()}>
                <div className="flex items-center justify-end gap-2">
                  <Button
                    variant="destructive"
                    size="icon"
                    aria-label={`Delete ${nvr.name}`}
                    title={`Delete ${nvr.name}`}
                    onClick={() => onDelete(nvr)}
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
};
