import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getAlerts } from "@/features/alerts/services/get-alerts";
import { findAnalyticGroup } from "@/features/analytic-catalog";
import { getAnalyticCatalog } from "@/features/analytic-catalog/services/get-catalog";
import { CountingStatsSkeleton } from "@/features/analytics/components/counting-stats-skeleton";
import { CountingStatsView } from "@/features/analytics/components/counting-stats-view";
import { getLive } from "@/features/live/services/get-live";
import { redirectIfUnauthorized } from "@/lib/auth/guard";

export const instant = false;

export const generateMetadata = async ({
  params,
}: PageProps<"/analytics/[slug]/stats">): Promise<Metadata> => {
  const { slug } = await params;
  const group = findAnalyticGroup(await getAnalyticCatalog(), slug);
  return { title: group ? `Statistics · ${group.title}` : "Statistics" };
};

const StatsContent = async ({
  params,
}: {
  params: PageProps<"/analytics/[slug]/stats">["params"];
}) => {
  await connection();
  const { slug } = await params;
  const group = findAnalyticGroup(await getAnalyticCatalog(), slug);
  if (!group?.hasStats) notFound();
  const [live, alerts] = await redirectIfUnauthorized(
    Promise.all([getLive(), getAlerts()]),
  );
  return (
    <CountingStatsView
      group={{
        slug: group.slug,
        title: group.title,
        analyticIds: group.analyticIds,
      }}
      live={live}
      alerts={alerts}
    />
  );
};

const Page = ({ params }: PageProps<"/analytics/[slug]/stats">) => {
  return (
    <Suspense fallback={<CountingStatsSkeleton />}>
      <StatsContent params={params} />
    </Suspense>
  );
};

export default Page;
