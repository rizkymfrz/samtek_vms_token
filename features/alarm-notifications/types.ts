export type DeliveryStatus =
  "pending" | "sent" | "skipped" | "failed" | "expired";

export type DeliveryRecord = {
  id: string;
  contactChannelId: string;
  channel: string;
  address: string;
  status: DeliveryStatus;
  attempts: number;
  lastError: string | null;
  sentAt: string | null;
  expiresAt: string;
};

export type AlarmNotificationRecord = {
  id: string;
  eventId: string;
  deviceId: string;
  analyticId: string;
  kind: string;
  perimeterName: string | null;
  title: string;
  riskLevel: "low" | "medium" | "high";
  objectLabel: string;
  occurredAt: string;
  deliveries: DeliveryRecord[];
};

export type HistoryPage = { items: AlarmNotificationRecord[]; total: number };
export type ServerOption = { id: string; name: string };

export type HistoryData = {
  servers: ServerOption[];
  initial: { serverId: string; page: HistoryPage } | null;
};
