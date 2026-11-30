import type { z } from "zod";
import type { edgeAnalyticsResponseSchema } from "../schemas/edge-analytic";
import type { AnalyticCatalog, AnalyticGroup, CatalogAnalytic } from "../types";

type EdgeAnalytics = z.output<typeof edgeAnalyticsResponseSchema>["analytics"];

export const EMPTY_CATALOG: AnalyticCatalog = { analytics: [], groups: [] };

export const buildCatalog = (pages: EdgeAnalytics[]): AnalyticCatalog => {
  const analytics: CatalogAnalytic[] = [];
  const groups = new Map<string, AnalyticGroup>();
  const seen = new Set<string>();
  for (const entry of pages.flat()) {
    if (seen.has(entry.id)) continue;
    seen.add(entry.id);
    analytics.push({
      id: entry.id,
      label: entry.label,
      groupSlug: entry.group.slug,
      isAlert: entry.severity === "alert",
      recognizer: entry.recognizer,
      hasStats: entry.has_stats,
    });
    const group = groups.get(entry.group.slug);
    if (group) {
      group.analyticIds.push(entry.id);
      group.hasStats ||= entry.has_stats;
      if (entry.recognizer) {
        group.recognizer = group.recognizer
          ? `${group.recognizer},${entry.recognizer}`
          : entry.recognizer;
      }
      continue;
    }
    groups.set(entry.group.slug, {
      slug: entry.group.slug,
      title: entry.group.title ?? entry.label,
      description: entry.group.description,
      analyticIds: [entry.id],
      recognizer: entry.recognizer,
      hasStats: entry.has_stats,
    });
  }
  return { analytics, groups: [...groups.values()] };
};

const humanize = (id: string) => {
  const text = id.replaceAll("_", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export const analyticLabel = (catalog: AnalyticCatalog, id: string) =>
  catalog.analytics.find((analytic) => analytic.id === id)?.label ??
  humanize(id);

export const analyticItems = (catalog: AnalyticCatalog) =>
  catalog.analytics.map(({ id, label }) => ({ value: id, label }));

export const isAlertAnalytic = (
  catalog: AnalyticCatalog,
  id: string | null | undefined,
) =>
  id !== null &&
  id !== undefined &&
  (catalog.analytics.find((analytic) => analytic.id === id)?.isAlert ?? false);

export const findAnalyticGroup = (catalog: AnalyticCatalog, slug: string) =>
  catalog.groups.find((group) => group.slug === slug);

export const groupOfAnalytic = (catalog: AnalyticCatalog, id: string) =>
  catalog.groups.find((group) => group.analyticIds.includes(id));
