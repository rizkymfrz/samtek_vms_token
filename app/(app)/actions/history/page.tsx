import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionsGate } from "@/features/actions/components/actions-gate";
import { ActionsSkeleton } from "@/features/actions/components/actions-skeleton";
import { HistoryView } from "@/features/actions/components/history-view";

export const metadata: Metadata = { title: "Delivery history" };

const Page = () => {
  return (
    <Suspense fallback={<ActionsSkeleton />}>
      <ActionsGate render={(data) => <HistoryView data={data} />} />
    </Suspense>
  );
};

export default Page;
