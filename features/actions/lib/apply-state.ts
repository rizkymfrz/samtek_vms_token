import type { ActionRecord } from "../types";

export const applyState = (action: Pick<ActionRecord, "applyStatus">) =>
  action.applyStatus ?? "pending";
