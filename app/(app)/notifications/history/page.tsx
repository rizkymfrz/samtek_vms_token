import type { Metadata } from "next";
import { Suspense } from "react";
import { HistoryGate } from "@/features/alarm-notifications/components/history-gate";
import { HistorySkeleton } from "@/features/alarm-notifications/components/history-skeleton";
import { HistoryView } from "@/features/alarm-notifications/components/history-view";

export const metadata: Metadata = { title: "History" };

const Page = () => {
  return (
    <Suspense fallback={<HistorySkeleton />}>
      <HistoryGate render={(data) => <HistoryView data={data} />} />
    </Suspense>
  );
};

export default Page;
