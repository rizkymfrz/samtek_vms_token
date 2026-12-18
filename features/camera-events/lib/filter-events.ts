import {
  alertWindow,
  ALL,
  DEFAULT_FROM_TIME,
  DEFAULT_HOURS,
  DEFAULT_TO_TIME,
  type TimeFilters,
} from "@/features/alerts/time-range";
import { detailLines, kindLabel } from "./event-labels";
import type { CameraEventRow } from "../types";

export { ALL };

export const CHANGED = "changed";

export type Filters = TimeFilters & {
  query: string;
  kind: string;
  state: string;
  camera: string;
};

export const DEFAULT_FILTERS: Filters = {
  query: "",
  range: String(DEFAULT_HOURS),
  from: "",
  to: "",
  fromTime: DEFAULT_FROM_TIME,
  toTime: DEFAULT_TO_TIME,
  kind: ALL,
  state: CHANGED,
  camera: ALL,
};

export const isFiltered = (filters: Filters) =>
  filters.query.trim() !== "" ||
  filters.range !== DEFAULT_FILTERS.range ||
  filters.kind !== ALL ||
  filters.state !== CHANGED ||
  filters.camera !== ALL;

export const cameraKey = (row: Pick<CameraEventRow, "edgeId" | "deviceId">) =>
  `${row.edgeId}-${row.deviceId}`;

export type NameOf = (row: CameraEventRow) => string;

const matchEvents = (
  rows: CameraEventRow[],
  filters: Filters,
  window: { since: number; until: number | null },
  nameOf: NameOf,
) => {
  const needle = filters.query.trim().toLowerCase();
  return rows.filter(
    (row) =>
      row.at >= window.since &&
      (window.until === null || row.at < window.until) &&
      (filters.kind === ALL || row.kind === filters.kind) &&
      (filters.state === ALL || row.operation === filters.state) &&
      (filters.camera === ALL || cameraKey(row) === filters.camera) &&
      (!needle ||
        `${kindLabel(row.kind)} ${row.topic} ${detailLines(row.data).join(" ")} ${nameOf(row)} ${row.edgeName}`
          .toLowerCase()
          .includes(needle)),
  );
};

export const filterEvents = (
  rows: CameraEventRow[],
  filters: Filters,
  now: number,
  nameOf: NameOf,
) => matchEvents(rows, filters, alertWindow(filters, now), nameOf);

export const countByCamera = (
  rows: CameraEventRow[],
  filters: Filters,
  now: number,
  nameOf: NameOf,
) => {
  const counts = new Map<string, { camera: string; count: number }>();
  for (const row of filterEvents(
    rows,
    { ...filters, camera: ALL },
    now,
    nameOf,
  )) {
    if (row.deviceId === null) continue;
    const key = cameraKey(row);
    const entry = counts.get(key) ?? { camera: nameOf(row), count: 0 };
    entry.count += 1;
    counts.set(key, entry);
  }
  return [...counts]
    .map(([key, { camera, count }]) => ({ key, camera, count }))
    .sort((a, b) => b.count - a.count || a.camera.localeCompare(b.camera));
};

export const kindsOf = (rows: CameraEventRow[]) =>
  [...new Set(rows.map((row) => row.kind))].sort((a, b) =>
    kindLabel(a).localeCompare(kindLabel(b)),
  );
