import { http } from "@/lib/axios/browser-client";
import type { CameraEventsData, CameraEventsQuery } from "../types";

export const fetchCameraEvents = async ({ since, until }: CameraEventsQuery) =>
  (
    await http.get<CameraEventsData>("/api/camera-events", {
      params: { since, ...(until !== null && { until }) },
    })
  ).data;
