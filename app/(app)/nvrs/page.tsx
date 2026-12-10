import type { Metadata } from "next";
import { Suspense } from "react";
import { NvrsGate } from "@/features/nvrs/components/nvrs-gate";
import { NvrsSkeleton } from "@/features/nvrs/components/nvrs-skeleton";
import { NvrsView } from "@/features/nvrs/components/nvrs-view";

export const metadata: Metadata = { title: "NVRs" };

const Page = () => {
  return (
    <Suspense fallback={<NvrsSkeleton />}>
      <NvrsGate render={(data) => <NvrsView data={data} />} />
    </Suspense>
  );
};

export default Page;
