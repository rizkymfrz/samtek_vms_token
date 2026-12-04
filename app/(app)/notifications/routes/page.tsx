import type { Metadata } from "next";
import { Suspense } from "react";
import { RoutesGate } from "@/features/notification-routes/components/routes-gate";
import { RoutesSkeleton } from "@/features/notification-routes/components/routes-skeleton";
import { RoutesView } from "@/features/notification-routes/components/routes-view";

export const metadata: Metadata = { title: "Routes" };

const Page = () => {
  return (
    <Suspense fallback={<RoutesSkeleton />}>
      <RoutesGate render={(data) => <RoutesView data={data} />} />
    </Suspense>
  );
};

export default Page;
