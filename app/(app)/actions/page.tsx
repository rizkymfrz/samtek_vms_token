import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionsGate } from "@/features/actions/components/actions-gate";
import { ActionsSkeleton } from "@/features/actions/components/actions-skeleton";
import { ActionsView } from "@/features/actions/components/actions-view";

export const metadata: Metadata = { title: "Actions" };

const Page = () => {
  return (
    <Suspense fallback={<ActionsSkeleton />}>
      <ActionsGate render={(data) => <ActionsView data={data} />} />
    </Suspense>
  );
};

export default Page;
