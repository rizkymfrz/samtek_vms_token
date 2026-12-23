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
