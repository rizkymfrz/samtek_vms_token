import type { CameraEventRow, CameraEventsData } from "../types";

export const mergeEvents = (
  previous: CameraEventsData,
  incoming: CameraEventsData,
  since: number,
): CameraEventsData => {
  const byId = new Map<string, CameraEventRow>();
  for (const row of [...previous.rows, ...incoming.rows]) {
    byId.set(row.id, row);
  }
  const rows = [...byId.values()]
    .filter((row) => row.at >= since)
    .sort((a, b) => b.at - a.at || b.id.localeCompare(a.id));
  return {
    now: incoming.now,
    rows,
    edges: { ...previous.edges, ...incoming.edges },
    failures: incoming.failures,
  };
};

export const addEvent = (
  previous: CameraEventsData,
  row: CameraEventRow,
): CameraEventsData => mergeEvents(previous, { ...previous, rows: [row] }, 0);
