"use client";
import { RadioIcon } from "lucide-react";
import { type Dispatch, type SetStateAction, useMemo, useState } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { SidePanel } from "@/components/layout/side-panel";
import { EmptyState } from "@/components/shared/empty-state";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { useDeviceList } from "@/features/cameras";
import { useFailureToast } from "@/hooks/use-failure-toast";
import { CameraEventsTable } from "./camera-events-table";
import { FilterPanel } from "./filter-panel";
import {
  countByCamera,
  DEFAULT_FILTERS,
  filterEvents,
  type Filters,
  kindsOf,
  type NameOf,
} from "../lib/filter-events";
import type { CameraEventsData } from "../types";

const PAGE_SIZE = 20;

export const CameraEventsView = ({
  data,
  filters,
  onFiltersChange,
  isLoading,
}: {
  data: CameraEventsData;
  filters: Filters;
  onFiltersChange: Dispatch<SetStateAction<Filters>>;
  isLoading: boolean;
}) => {
  useFailureToast(
    "Some edge servers did not respond",
    data.failures.map((failure) => `${failure.edgeName}: ${failure.message}`),
  );
  const { data: devices } = useDeviceList();
  const [page, setPage] = useState(0);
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
  const matches = filterEvents(data.rows, filters, data.now, nameOf);
  const cameras = countByCamera(data.rows, filters, data.now, nameOf);
  const kinds = kindsOf(data.rows);
  const pages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const visible = matches.slice(
    safePage * PAGE_SIZE,
    (safePage + 1) * PAGE_SIZE,
  );
  const change = (patch: Partial<Filters>) => {
    onFiltersChange((current) => ({ ...current, ...patch }));
    setPage(0);
  };
  return (
    <PageShell>
      <SidePanel>
        <FilterPanel
          filters={filters}
          kinds={kinds}
          cameras={cameras}
          onChange={change}
          onClear={() => {
            onFiltersChange(DEFAULT_FILTERS);
            setPage(0);
          }}
        />
      </SidePanel>
      <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 lg:min-h-0">
        <ListToolbar
          noun="events"
          page={safePage}
          pageSize={PAGE_SIZE}
          total={matches.length}
          isLoading={isLoading}
          onPageChange={setPage}
        />
        {matches.length === 0 ? (
          <EmptyState
            icon={<RadioIcon />}
            title="No events found"
            description={
              data.rows.length === 0
                ? "Events appear here after a camera reports them. Turn on Camera events on the camera."
                : "No events match the filters."
            }
          />
        ) : (
          <div className="flex flex-col overflow-hidden rounded border lg:min-h-0 lg:flex-1">
            <CameraEventsTable events={visible} nameOf={nameOf} />
          </div>
        )}
      </div>
    </PageShell>
  );
};
