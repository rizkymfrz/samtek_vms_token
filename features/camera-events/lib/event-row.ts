import type { CameraEventRow } from "../types";

export type EdgeCameraEvent = {
  event_id: string;
  device_id?: string | null;
  occurred_at: string;
  kind: string;
  topic: string;
  operation: string;
  data: Record<string, string>;
};

export const toRow = (
  edgeId: string,
  edgeName: string,
  event: EdgeCameraEvent,
): CameraEventRow => ({
  id: `${edgeId}:${event.event_id}`,
  at: Date.parse(event.occurred_at),
  edgeId,
  edgeName,
  deviceId: event.device_id ?? null,
  kind: event.kind,
  topic: event.topic,
  operation: event.operation,
  data: event.data,
});
