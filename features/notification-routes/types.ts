export type RouteScope = "device" | "server" | "group" | "global";
export type RiskFilter = "low" | "medium" | "high";

export type RouteTarget = {
  contactChannelId: string;
  contactId: string;
  contactName: string;
  channel: string;
  address: string;
  isActive: boolean;
};

export type RouteRecord = {
  id: string;
  name: string;
  scope: RouteScope;
  groupId: string | null;
  edgeServerId: string | null;
  deviceId: string | null;
  analyticId: string | null;
  kind: string | null;
  minRiskLevel: RiskFilter | null;
  cooldownSeconds: number;
  isActive: boolean;
  targets: RouteTarget[];
  createdAt: string;
};

export type NamedOption = { id: string; name: string };
export type DeviceOption = { id: string; serverId: string; name: string };

export type RecipientOption = {
  id: string;
  contactName: string;
  channel: string;
  address: string;
  isActive: boolean;
};

export type RouteFailure = { source: string; message: string };

export type RoutesData = {
  routes: RouteRecord[];
  servers: NamedOption[];
  groups: NamedOption[];
  devices: DeviceOption[];
  recipients: RecipientOption[];
  failures: RouteFailure[];
};
