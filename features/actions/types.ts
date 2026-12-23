import type { z } from "zod";
import type { actionSchema } from "./schemas/action";

export type ActionRecord = z.output<typeof actionSchema>;
export type ActionProtocol = ActionRecord["protocol"];
export type ActionServerOption = { id: string; name: string };
export type ActionFailure = { source: string; message: string };

export type ActionsData = {
  actions: ActionRecord[];
  servers: ActionServerOption[];
  failures: ActionFailure[];
};

export type ActionCall = {
  id: string;
  edgeId: string;
  edgeName: string;
  occurredAt: string;
  source: string;
  deviceId: string | null;
  actionId: string | null;
  eventId: string | null;
  kind: string | null;
  label: string | null;
  status: string;
  reason: string | null;
  statusCode: number;
  durationMs: number;
};

export type ActionCallsData = {
  calls: ActionCall[];
  failures: { edgeName: string; message: string }[];
};

export type ActionTestCall = {
  actionId: string | null;
  status: string;
  reason: string | null;
  statusCode: number;
  durationMs: number;
};
