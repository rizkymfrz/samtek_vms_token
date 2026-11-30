import { cacheLife } from "next/cache";
import { type EdgeTarget, getFromEdge } from "@/lib/api/edge-client";
import { getEdgeServers } from "@/lib/api/edge-registry";
import { queryEdges } from "@/lib/api/fan-out";
import { requireAccessToken } from "@/lib/auth/session";
import { buildCatalog, EMPTY_CATALOG } from "../lib/catalog";
import { edgeAnalyticsResponseSchema } from "../schemas/edge-analytic";
import type { AnalyticCatalog } from "../types";

const loadCatalog = async (edges: EdgeTarget[]) => {
  "use cache";
  cacheLife({ revalidate: 300, expire: 900 });
  const { results } = await queryEdges(edges, (edge) =>
    getFromEdge(edge, "/v1/analytics", edgeAnalyticsResponseSchema),
  );
  if (results.length === 0) throw new Error("No edge returned a catalog");
  return buildCatalog(results.map(({ data }) => data.analytics));
};

export const getAnalyticCatalog = async (): Promise<AnalyticCatalog> => {
  const edges = await getEdgeServers(await requireAccessToken());
  if (edges.length === 0) return EMPTY_CATALOG;
  try {
    return await loadCatalog(edges);
  } catch (error) {
    console.error("[analytic-catalog]", error);
    return EMPTY_CATALOG;
  }
};
