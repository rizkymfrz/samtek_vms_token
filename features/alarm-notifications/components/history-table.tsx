import { BellIcon, CalendarIcon, GaugeIcon, SendIcon } from "lucide-react";
import { RiskBadge } from "@/components/shared/risk-badge";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { alarmKindLabel } from "@/config/display-labels";
import { formatShortDateTime } from "@/lib/format-date";
import type { AlarmNotificationRecord, DeliveryStatus } from "../types";

const STATUS_LABEL: Record<DeliveryStatus, string> = {
  pending: "Pending",
  sent: "Sent",
  skipped: "Skipped",
  failed: "Failed",
  expired: "Expired",
};

const STATUS_VARIANT = {
  pending: "secondary",
  sent: "default",
  skipped: "outline",
  failed: "destructive",
  expired: "outline",
} as const;

const CHANNEL_LABEL: Record<string, string> = {
  whatsapp: "WhatsApp",
  telegram: "Telegram",
  email: "Email",
};

export const HistoryTable = ({
  alarms,
}: {
  alarms: AlarmNotificationRecord[];
}) => {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead icon={CalendarIcon}>Time</TableHead>
          <TableHead icon={BellIcon}>Alarm</TableHead>
          <TableHead icon={GaugeIcon}>Risk level</TableHead>
          <TableHead icon={SendIcon}>Deliveries</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {alarms.map((alarm) => (
          <TableRow key={alarm.id}>
            <TableCell className="text-muted-foreground tabular-nums">
              {formatShortDateTime(alarm.occurredAt)}
            </TableCell>
            <TableCell>
              <div className="flex flex-col">
                <span className="font-medium">
                  {alarmKindLabel(alarm.kind, alarm.title)}
                </span>
                <span className="text-muted-foreground">
                  {alarm.objectLabel}
                </span>
              </div>
            </TableCell>
            <TableCell>
              <RiskBadge level={alarm.riskLevel} />
            </TableCell>
            <TableCell>
              <ul className="flex flex-col gap-1">
                {alarm.deliveries.map((delivery) => (
                  <li
                    key={delivery.id}
                    className="flex items-center gap-2 whitespace-nowrap"
                  >
                    <Badge
                      variant={STATUS_VARIANT[delivery.status]}
                      title={delivery.lastError ?? undefined}
                    >
                      {STATUS_LABEL[delivery.status]}
                    </Badge>
                    <span className="text-muted-foreground">
                      {CHANNEL_LABEL[delivery.channel] ?? delivery.channel}
                      {" · "}
                      {delivery.address}
                    </span>
                  </li>
                ))}
              </ul>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};
