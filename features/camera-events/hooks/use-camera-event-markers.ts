"use client";
import { useMemo, useState } from "react";
import { CUSTOM_RANGE, toDateKey } from "@/features/alerts/time-range";
import { useDeviceList } from "@/features/cameras";
import { useCameraEvents } from "./use-camera-events";
import { eventMarkers, markerRows } from "../lib/event-markers";
import { DEFAULT_FILTERS, type NameOf } from "../lib/filter-events";

export const useCameraEventMarkers = (day: Date, cameraNames: string[]) => {
  const key = toDateKey(day);
  const { data } = useCameraEvents(undefined, {
    ...DEFAULT_FILTERS,
    range: CUSTOM_RANGE,
    from: key,
    to: key,
  });
  const { data: devices } = useDeviceList();
  const [selected, setSelected] = useState("all");
  const names = useMemo(
    () =>
      new Map(
        (devices?.cameras ?? []).map((camera) => [
          `${camera.edgeServerId}-${camera.id}`,
          camera.name,
        ]),
      ),
    [devices],
  );
  const nameOf: NameOf = (row) =>
    names.get(`${row.edgeId}-${row.deviceId}`) ?? "Unknown";
  const rows = markerRows(data?.rows ?? [], cameraNames, nameOf);
  return { ...eventMarkers(rows, selected), onChange: setSelected };
};
