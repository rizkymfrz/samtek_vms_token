import { ShieldCheckIcon } from "lucide-react";
import {
  PanelField,
  PanelOption,
  PanelReset,
  PanelSearch,
  PanelSection,
} from "@/components/layout/side-panel";
import { Pick } from "@/components/shared/pick";
import { ALL, type Filters, isFiltered } from "../lib/filter-disks";
import type { StorageServer } from "../types";

const ACCESS_ITEMS = [
  { value: ALL, label: "All access" },
  { value: "allowed", label: "Allowed" },
  { value: "disabled", label: "Disabled" },
  { value: "not-allowed", label: "Not allowed" },
];

export const StorageFilterPanel = ({
  filters,
  servers,
  counts,
  onChange,
  onClear,
}: {
  filters: Filters;
  servers: StorageServer[];
  counts: Record<string, number>;
  onChange: (patch: Partial<Filters>) => void;
  onClear: () => void;
}) => {
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const rows = [
    { id: ALL, name: "All edge servers", count: total },
    ...servers.map((server) => ({
      id: server.id,
      name: server.name,
      count: counts[server.id] ?? 0,
    })),
  ];
  return (
    <>
      <PanelSection title="Filters">
        <PanelSearch
          value={filters.query}
          onChange={(query) => onChange({ query })}
          placeholder="Search disks…"
        />
        <PanelField label="Access">
          <Pick
            label="Access"
            icon={ShieldCheckIcon}
            items={ACCESS_ITEMS}
            value={filters.access}
            onChange={(access) => onChange({ access })}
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
