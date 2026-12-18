import { ActivityIcon, ClockIcon, ListFilterIcon } from "lucide-react";
import {
  PanelField,
  PanelOption,
  PanelReset,
  PanelSearch,
  PanelSection,
} from "@/components/layout/side-panel";
import { DatePicker } from "@/components/shared/date-picker";
import { Pick } from "@/components/shared/pick";
import { TimePicker } from "@/components/shared/time-picker";
import {
  CUSTOM_RANGE,
  parseDateKey,
  RANGES,
  toDateKey,
} from "@/features/alerts/time-range";
import { kindLabel, OPERATION_LABEL } from "../lib/event-labels";
import { ALL, type Filters, isFiltered } from "../lib/filter-events";

const STATE_ITEMS = [
  ...Object.entries(OPERATION_LABEL).map(([value, label]) => ({
    value,
    label,
  })),
  { value: ALL, label: "All states" },
];

export const FilterPanel = ({
  filters,
  kinds,
  cameras,
  onChange,
  onClear,
}: {
  filters: Filters;
  kinds: string[];
  cameras: { key: string; camera: string; count: number }[];
  onChange: (patch: Partial<Filters>) => void;
  onClear: () => void;
}) => {
  const kindItems = [
    { value: ALL, label: "All types" },
    ...kinds.map((kind) => ({ value: kind, label: kindLabel(kind) })),
  ];
  const fromDate = parseDateKey(filters.from);
  const toDate = parseDateKey(filters.to);
  const total = cameras.reduce((sum, item) => sum + item.count, 0);
  return (
    <>
      <PanelSection title="Filters">
        <PanelSearch
          value={filters.query}
          onChange={(query) => onChange({ query })}
          placeholder="Search events…"
        />
        <PanelField label="Time range">
          <Pick
            label="Time range"
            icon={ClockIcon}
            items={RANGES}
            value={filters.range}
            onChange={(range) => onChange({ range })}
            className="w-full"
          />
        </PanelField>
        {filters.range === CUSTOM_RANGE && (
          <>
            <PanelField label="From">
              <DatePicker
                label="From date"
                value={fromDate}
                disabled={toDate && { after: toDate }}
                onChange={(date) => onChange({ from: toDateKey(date) })}
              />
            </PanelField>
            <PanelField label="From time">
              <TimePicker
                label="From"
                icon={ClockIcon}
                value={filters.fromTime}
                hasSeconds={false}
                onChange={(fromTime) => onChange({ fromTime })}
              />
            </PanelField>
            <PanelField label="To">
              <DatePicker
                label="To date"
                value={toDate}
                disabled={fromDate && { before: fromDate }}
                onChange={(date) => onChange({ to: toDateKey(date) })}
              />
            </PanelField>
            <PanelField label="To time">
              <TimePicker
                label="To"
                icon={ClockIcon}
                value={filters.toTime}
                hasSeconds={false}
                onChange={(toTime) => onChange({ toTime })}
              />
            </PanelField>
          </>
        )}
        <PanelField label="Type">
          <Pick
            label="Type"
            icon={ActivityIcon}
            items={kindItems}
            value={filters.kind}
            onChange={(kind) => onChange({ kind })}
            className="w-full"
          />
        </PanelField>
        <PanelField label="State">
          <Pick
            label="State"
            icon={ListFilterIcon}
            items={STATE_ITEMS}
            value={filters.state}
            onChange={(state) => onChange({ state })}
            className="w-full"
          />
        </PanelField>
        <PanelReset isDisabled={!isFiltered(filters)} onClick={onClear} />
      </PanelSection>
      <PanelSection title="Cameras">
        <ul className="flex flex-col">
          {[{ key: ALL, camera: ALL, count: total }, ...cameras].map((item) => {
            const selected = filters.camera === item.key;
            return (
              <li key={item.key}>
                <PanelOption
                  isSelected={selected}
                  onClick={() =>
                    onChange({ camera: selected ? ALL : item.key })
                  }
                >
                  <span className="flex-1 truncate">
                    {item.key === ALL ? "All cameras" : item.camera}
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    {item.count}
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
