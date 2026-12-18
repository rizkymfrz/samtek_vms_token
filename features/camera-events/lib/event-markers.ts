import { kindLabel } from "./event-labels";
import { CHANGED, kindsOf, type NameOf } from "./filter-events";
import type { CameraEventRow } from "../types";

export const ALL_EVENTS = "all";
export const EVENT_MARKER_TONE = "bg-destructive";

export const markerRows = (
  rows: CameraEventRow[],
  cameraNames: string[],
  nameOf: NameOf,
) => {
  const wanted = new Set(cameraNames);
  return rows.filter(
    (row) =>
      row.operation === CHANGED &&
      row.deviceId !== null &&
      wanted.has(nameOf(row)),
  );
};

export const eventMarkers = (rows: CameraEventRow[], selected: string) => {
  const kinds = kindsOf(rows);
  const value = kinds.includes(selected) ? selected : ALL_EVENTS;
  return {
    value,
    items: [
      { value: ALL_EVENTS, label: "All camera events" },
      ...kinds.map((kind) => ({ value: kind, label: kindLabel(kind) })),
    ],
    markers: rows.flatMap((row) =>
      value === ALL_EVENTS || row.kind === value
        ? {
            id: row.id,
            at: row.at,
            label: kindLabel(row.kind),
            className: EVENT_MARKER_TONE,
          }
        : [],
    ),
  };
};
