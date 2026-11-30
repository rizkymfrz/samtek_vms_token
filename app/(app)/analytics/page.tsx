import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { getAlerts } from "@/features/alerts/services/get-alerts";
import { getAnalyticCatalog } from "@/features/analytic-catalog/services/get-catalog";
import { AnalyticsSkeleton } from "@/features/analytics/components/analytics-skeleton";
import { AnalyticsView } from "@/features/analytics/components/analytics-view";
import { buildAnalyticsOverview } from "@/features/analytics/lib/analytics-overview";
import { getCameras } from "@/features/cameras/services/get-cameras";
import { redirectIfUnauthorized } from "@/lib/auth/guard";

const DAY_MS = 86_400_000;

const getOverview = async () => {
  const now = Date.now();
  const [cameras, alerts, catalog] = await redirectIfUnauthorized(
    Promise.all([
      getCameras(),
      getAlerts({ since: now - DAY_MS, until: null }),
      getAnalyticCatalog(),
    ]),
  );
  const failedEdges = [
    ...new Set([
      ...cameras.failures.map((failure) => failure.serverName),
      ...alerts.failures.map((failure) => failure.edgeName),
    ]),
  ];
  return {
    groups: catalog.groups,
    overview: buildAnalyticsOverview(
      catalog.groups,
      cameras.cameras,
      alerts.rows,
      failedEdges,
      now,
    ),
  };
};

const AnalyticsContent = async () => {
  await connection();
  const { groups, overview } = await getOverview();
  return (
    <AnalyticsView
      key={overview.snapshotAt}
      groups={groups}
      initial={overview}
    />
  );
};

export const metadata: Metadata = { title: "Analytics" };

const Page = () => {
  return (
    <Suspense fallback={<AnalyticsSkeleton />}>
      <AnalyticsContent />
    </Suspense>
  );
};

export default Page;
