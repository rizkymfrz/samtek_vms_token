import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { CameraEventsLive } from "@/features/camera-events/components/camera-events-live";
import { CameraEventsSkeleton } from "@/features/camera-events/components/camera-events-skeleton";
import { getCameraEvents } from "@/features/camera-events/services/get-camera-events";
import { redirectIfUnauthorized } from "@/lib/auth/guard";

const CameraEventsContent = async () => {
  await connection();
  const data = await redirectIfUnauthorized(getCameraEvents());
  return <CameraEventsLive initialData={data} />;
};

export const metadata: Metadata = { title: "Camera events" };

const Page = () => {
  return (
    <Suspense fallback={<CameraEventsSkeleton />}>
      <CameraEventsContent />
    </Suspense>
  );
};

export default Page;
