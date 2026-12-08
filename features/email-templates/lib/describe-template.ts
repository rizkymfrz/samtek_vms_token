import { alarmKindLabel } from "@/config/display-labels";

export const kindLabel = (kind: string | null) =>
  kind ? alarmKindLabel(kind) : "All alarm types";
