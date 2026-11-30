import { CircleDotIcon, ScanSearchIcon, VideoIcon } from "lucide-react";
import {
  PanelField,
  PanelOption,
  PanelReset,
  PanelSearch,
  PanelSection,
} from "@/components/layout/side-panel";
import { Pick } from "@/components/shared/pick";
import { StatusDot } from "@/components/shared/status-dot";
import {
  analyticItems,
  useAnalyticDirectory,
} from "@/features/analytic-catalog";
import { ALL, type Filters, isFiltered } from "../lib/filter-cameras";
import type { ServerOption } from "../types";

const STATUS_ITEMS = [
  { value: ALL, label: "All statuses" },
  { value: "live", label: "Live" },
  { value: "disabled", label: "Disabled" },
  { value: "server-offline", label: "Server offline" },
  { value: "server-disabled", label: "Edge server disabled" },
  { value: "stream-offline", label: "Stream unavailable" },
  { value: "device-error", label: "Camera error" },
];

const RECORDING_ITEMS = [
  { value: ALL, label: "Recording: any" },
  { value: "on", label: "Recording on" },
  { value: "off", label: "Recording off" },
];

export const CameraFilterPanel = ({
  filters,
  servers,
  counts,
  onChange,
  onClear,
}: {
  filters: Filters;
  servers: ServerOption[];
  counts: Record<string, number>;
  onChange: (patch: Partial<Filters>) => void;
  onClear: () => void;
}) => {
  const catalog = useAnalyticDirectory();
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const rows = [
    {
      id: ALL,
      name: "All edge servers",
      online: null as boolean | null,
      count: total,
    },
    ...servers.map((s) => ({
      id: s.id,
      name: s.name,
      online: s.online,
      count: counts[s.id] ?? 0,
    })),
  ];
  return (
    <>
      <PanelSection title="Filters">
        <PanelSearch
          value={filters.query}
          onChange={(query) => onChange({ query })}
          placeholder="Search cameras…"
        />
        <PanelField label="Status">
          <Pick
            label="Status"
            icon={CircleDotIcon}
            items={STATUS_ITEMS}
            value={filters.status}
            onChange={(status) => onChange({ status })}
            className="w-full"
          />
        </PanelField>
        <PanelField label="Analytic">
          <Pick
            label="Analytic"
            icon={ScanSearchIcon}
            items={[
              { value: ALL, label: "All analytics" },
              { value: "none", label: "No analytic" },
              ...analyticItems(catalog),
            ]}
            value={filters.analytic}
            onChange={(analytic) => onChange({ analytic })}
            className="w-full"
          />
        </PanelField>
        <PanelField label="Recording">
          <Pick
            label="Recording"
            icon={VideoIcon}
            items={RECORDING_ITEMS}
            value={filters.recording}
            onChange={(recording) => onChange({ recording })}
            className="w-full"
          />
        </PanelField>
        <PanelReset isDisabled={!isFiltered(filters)} onClick={onClear} />
      </PanelSection>
      <PanelSection title="Edge servers">
        <ul className="flex flex-col">
          {rows.map((row) => {
            const selected = filters.server === row.id;
            return (
              <li key={row.id}>
                <PanelOption
                  isSelected={selected}
                  onClick={() => onChange({ server: selected ? ALL : row.id })}
                >
                  {row.online !== null && (
                    <StatusDot status={row.online ? "live" : "offline"} />
                  )}
                  <span className="flex-1 truncate">{row.name}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {row.count}
                  </span>
                </PanelOption>
              </li>
            );
          })}
        </ul>
      </PanelSection>
    </>
  );
};
