import { Button } from "@/components/ui/button";
import { FieldLabel } from "@/components/ui/field";
import {
  ALARM_PLACEHOLDERS,
  BLOCK_PLACEHOLDERS,
  detailPlaceholder,
  type PlaceholderItem,
  RISK_PLACEHOLDERS,
} from "../lib/placeholders";

const Group = ({
  label,
  items,
  onInsert,
}: {
  label: string;
  items: PlaceholderItem[];
  onInsert: (item: PlaceholderItem) => void;
}) => {
  if (items.length === 0) return null;
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="flex flex-wrap gap-1">
        {items.map((item) => (
          <Button
            key={item.name}
            type="button"
            variant="secondary"
            size="sm"
            title={item.snippet}
            onClick={() => onInsert(item)}
          >
            {item.label}
          </Button>
        ))}
      </div>
    </div>
  );
};

export const PlaceholderPicker = ({
  detailNames,
  onInsert,
}: {
  detailNames: string[];
  onInsert: (item: PlaceholderItem) => void;
}) => {
  return (
    <div className="flex flex-col gap-2">
      <FieldLabel>Placeholders</FieldLabel>
      <Group label="Alarm" items={ALARM_PLACEHOLDERS} onInsert={onInsert} />
      <Group
        label="Detail"
        items={detailNames.map(detailPlaceholder)}
        onInsert={onInsert}
      />
      <Group
        label="By risk level"
        items={RISK_PLACEHOLDERS}
        onInsert={onInsert}
      />
      <Group label="Images" items={BLOCK_PLACEHOLDERS} onInsert={onInsert} />
    </div>
  );
};
