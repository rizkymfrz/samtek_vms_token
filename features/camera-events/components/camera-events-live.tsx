"use client";
import { useState } from "react";
import { CameraEventsView } from "./camera-events-view";
import { useCameraEvents } from "../hooks/use-camera-events";
import { DEFAULT_FILTERS, type Filters } from "../lib/filter-events";
import type { CameraEventsData } from "../types";

export const CameraEventsLive = ({
  initialData,
}: {
  initialData: CameraEventsData;
}) => {
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const { data, isPlaceholderData } = useCameraEvents(initialData, filters);
  return (
    <CameraEventsView
      data={data ?? initialData}
      filters={filters}
      onFiltersChange={setFilters}
      isLoading={isPlaceholderData}
    />
  );
};
