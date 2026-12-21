import type { Metadata } from "next";
import { Suspense } from "react";
import { StorageGate } from "@/features/storage/components/storage-gate";
import { StorageSkeleton } from "@/features/storage/components/storage-skeleton";
import { StorageView } from "@/features/storage/components/storage-view";

export const metadata: Metadata = { title: "Storage" };

const Page = () => {
  return (
    <Suspense fallback={<StorageSkeleton />}>
      <StorageGate render={(data) => <StorageView data={data} />} />
    </Suspense>
  );
};

export default Page;
