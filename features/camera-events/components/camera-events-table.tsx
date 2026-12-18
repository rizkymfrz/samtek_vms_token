import {
  ActivityIcon,
  CctvIcon,
  ClockIcon,
  FileTextIcon,
  ServerIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDayMonth, formatTime } from "@/lib/format-date";
import { detailLines, kindLabel, operationLabel } from "../lib/event-labels";
import type { NameOf } from "../lib/filter-events";
import type { CameraEventRow } from "../types";

export const CameraEventsTable = ({
  events,
  nameOf,
}: {
  events: CameraEventRow[];
  nameOf: NameOf;
}) => {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead icon={ClockIcon}>Time</TableHead>
          <TableHead icon={ActivityIcon}>Event</TableHead>
          <TableHead icon={CctvIcon}>Camera</TableHead>
          <TableHead icon={ServerIcon}>Edge server</TableHead>
          <TableHead icon={FileTextIcon}>Details</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {events.map((row) => (
          <TableRow key={row.id}>
            <TableCell className="whitespace-nowrap">
              <div className="flex flex-col">
                <span className="tabular-nums">{formatTime(row.at)}</span>
                <span className="text-muted-foreground">
                  {formatDayMonth(row.at)}
                </span>
              </div>
            </TableCell>
            <TableCell>
              <div className="flex flex-col items-start gap-1">
                <span className="font-medium">{kindLabel(row.kind)}</span>
                {row.operation !== "changed" && (
                  <Badge variant="outline">
                    {operationLabel(row.operation)}
                  </Badge>
                )}
              </div>
            </TableCell>
            <TableCell>{row.deviceId ? nameOf(row) : "—"}</TableCell>
            <TableCell>{row.edgeName}</TableCell>
            <TableCell className="max-w-72 text-muted-foreground">
              {detailLines(row.data).join(", ") || "—"}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};
