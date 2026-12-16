import { hasPlateNumber } from "./export-columns";
import type { Snapshot } from "./load-snapshots";
import type { AlertRow } from "../types";

export type ImageSlot = "scene" | "no-snapshot" | "plate" | "no-plate";

export const imageSlots = (
  row: AlertRow,
  snapshot: Snapshot | undefined,
): ImageSlot[] => [
  ...(snapshot?.scene
    ? (["scene"] as const)
    : snapshot?.plate
      ? []
      : (["no-snapshot"] as const)),
  ...(snapshot?.plate
    ? (["plate"] as const)
    : hasPlateNumber(row)
      ? (["no-plate"] as const)
      : []),
];
