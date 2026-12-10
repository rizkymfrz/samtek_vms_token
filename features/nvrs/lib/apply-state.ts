import type { NvrRecord } from "../types";

export const applyState = (nvr: Pick<NvrRecord, "applyStatus">) =>
  nvr.applyStatus ?? "pending";
