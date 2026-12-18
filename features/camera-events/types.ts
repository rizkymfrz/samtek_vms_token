export type CameraEventRow = {
  id: string;
  at: number;
  edgeId: string;
  edgeName: string;
  deviceId: string | null;
  kind: string;
  topic: string;
  operation: string;
  data: Record<string, string>;
};

export type CameraEventsQuery = { since: number; until: number | null };

export type CameraEventsData = {
  now: number;
  rows: CameraEventRow[];
  edges: Record<string, string>;
  failures: { edgeId: string; edgeName: string; message: string }[];
};
