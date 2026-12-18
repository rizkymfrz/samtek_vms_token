import { DEFAULT_HOURS } from "@/features/alerts/time-range";
import { type EdgeTarget, getFromEdge } from "@/lib/api/edge-client";
import { getEdgeServers } from "@/lib/api/edge-registry";
import { queryEdges } from "@/lib/api/fan-out";
import { requireAccessToken } from "@/lib/auth/session";
import { toRow } from "../lib/event-row";
import {
  type EdgeCameraEventPayload,
  edgeCameraEventsResponseSchema,
} from "../schemas/camera-event";
import type { CameraEventsData, CameraEventsQuery } from "../types";

const EDGE_PAGE_LIMIT = 1000;

const fetchPage = (edge: EdgeTarget, since: number, until: number | null) =>
  getFromEdge(edge, "/v1/camera-events", edgeCameraEventsResponseSchema, {
    since: new Date(since).toISOString(),
    limit: EDGE_PAGE_LIMIT,
    ...(until !== null && { until: new Date(until).toISOString() }),
  });

const listEdgeEvents = async (edge: EdgeTarget, query: CameraEventsQuery) => {
  const events = new Map<string, EdgeCameraEventPayload>();
  let until = query.until;
  for (;;) {
    const response = await fetchPage(edge, query.since, until);
    const known = events.size;
    for (const event of response.events) events.set(event.event_id, event);
    const last = response.events.at(-1);
    if (
      !last ||
      response.events.length < EDGE_PAGE_LIMIT ||
      events.size === known
    ) {
      return [...events.values()];
    }
    until = Date.parse(last.occurred_at) + 1;
  }
};

export const getCameraEvents = async (
  query?: CameraEventsQuery,
): Promise<CameraEventsData> => {
  const now = Date.now();
  const window = query ?? {
    since: now - DEFAULT_HOURS * 3_600_000,
    until: null,
  };
  const edges = await getEdgeServers(await requireAccessToken());
  const { results, failures } = await queryEdges(edges, (edge) =>
    listEdgeEvents(edge, window),
  );
  const rows = results
    .flatMap(({ edge, data }) =>
      data.map((event) => toRow(edge.id, edge.name, event)),
    )
    .sort((a, b) => b.at - a.at || b.id.localeCompare(a.id));
  return {
    now,
    rows,
    edges: Object.fromEntries(edges.map((edge) => [edge.id, edge.name])),
    failures,
  };
};
