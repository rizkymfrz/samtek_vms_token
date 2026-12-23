import {
  CalendarIcon,
  CircleCheckIcon,
  EllipsisIcon,
  NetworkIcon,
  PlayIcon,
  PowerIcon,
  ServerIcon,
  ShareIcon,
  Trash2Icon,
  UnlockIcon,
  ZapIcon,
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
import { applyState } from "../lib/apply-state";
import { PROTOCOL_LABEL, targetOf } from "../lib/protocols";
import type { ActionRecord, ActionServerOption } from "../types";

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

export const ActionTable = ({
  actions,
  servers,
  isBusy,
  onSelect,
  onTest,
  onRelease,
  onDelete,
}: {
  actions: ActionRecord[];
  servers: ActionServerOption[];
  isBusy: boolean;
  onSelect: (action: ActionRecord) => void;
  onTest: (action: ActionRecord) => void;
  onRelease: (action: ActionRecord) => void;
  onDelete: (action: ActionRecord) => void;
}) => {
  const serverName = new Map(servers.map((server) => [server.id, server.name]));
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead icon={ZapIcon}>Action</TableHead>
          <TableHead icon={ServerIcon}>Edge server</TableHead>
          <TableHead icon={ShareIcon}>Protocol</TableHead>
          <TableHead icon={NetworkIcon}>Target</TableHead>
          <TableHead icon={PowerIcon}>Status</TableHead>
          <TableHead icon={CircleCheckIcon}>Configuration</TableHead>
          <TableHead icon={CalendarIcon}>Created</TableHead>
          <TableHead icon={EllipsisIcon} className="text-right">
            Actions
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {actions.map((action) => {
          const state = applyState(action);
          return (
            <TableRow
              key={`${action.edgeServerId}-${action.id}`}
              tabIndex={0}
              onClick={() => onSelect(action)}
              onKeyDown={(event) =>
                event.target === event.currentTarget &&
                event.key === "Enter" &&
                onSelect(action)
              }
              className="cursor-pointer outline-none focus-visible:bg-muted"
            >
              <TableCell>
                <span className="font-medium">{action.name}</span>
              </TableCell>
              <TableCell>
                {serverName.get(action.edgeServerId) ?? "Unknown"}
              </TableCell>
              <TableCell>{PROTOCOL_LABEL[action.protocol]}</TableCell>
              <TableCell
                title={targetOf(action)}
                className="max-w-80 truncate text-muted-foreground tabular-nums"
              >
                {targetOf(action)}
              </TableCell>
              <TableCell>
                <Badge variant={action.isEnabled ? "default" : "secondary"}>
                  {action.isEnabled ? "Enabled" : "Disabled"}
                </Badge>
              </TableCell>
              <TableCell>
                <span
                  title={action.applyError?.message}
                  className="flex items-center gap-2 whitespace-nowrap"
                >
                  <StatusDot status={APPLY_DOT[state]} />
                  {APPLY_LABEL[state]}
                </span>
              </TableCell>
              <TableCell className="text-muted-foreground tabular-nums">
                {formatDate(action.createdAt)}
              </TableCell>
              <TableCell onClick={(event) => event.stopPropagation()}>
                <div className="flex items-center justify-end gap-2">
                  <Button
                    variant="secondary"
                    size="icon"
                    aria-label={`Test ${action.name}`}
                    title={`Test ${action.name}`}
                    disabled={isBusy}
                    onClick={() => onTest(action)}
                  >
                    <PlayIcon />
                  </Button>
                  {action.protocol === "modbus_tcp" && (
                    <Button
                      variant="secondary"
                      size="icon"
                      aria-label={`Release ${action.name}`}
                      title={`Release ${action.name}`}
                      disabled={isBusy}
                      onClick={() => onRelease(action)}
                    >
                      <UnlockIcon />
                    </Button>
                  )}
                  <Button
                    variant="destructive"
                    size="icon"
                    aria-label={`Delete ${action.name}`}
                    title={`Delete ${action.name}`}
                    onClick={() => onDelete(action)}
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
