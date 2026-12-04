"use client";
import type { ComponentProps } from "react";
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@/components/ui/combobox";
import { cn } from "@/lib/utils";

export const MultiSelect = ({
  options,
  value,
  onChange,
  placeholder = "Add…",
  format = (item) => item,
  size,
  className,
}: {
  options: string[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  format?: (item: string) => string;
  size?: ComponentProps<typeof ComboboxChips>["size"];
  className?: string;
}) => {
  const anchor = useComboboxAnchor();
  return (
    <Combobox
      multiple
      items={options}
      itemToStringLabel={format}
      value={value}
      onValueChange={(next) => onChange(next)}
    >
      <ComboboxChips
        ref={anchor}
        size={size}
        className={cn(
          "w-full flex-nowrap overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          className,
        )}
      >
        <ComboboxValue>
          {(selected: string[]) => (
            <>
              {selected.map((item) => (
                <ComboboxChip key={item} className="shrink-0">
                  {format(item)}
                </ComboboxChip>
              ))}
              <ComboboxChipsInput placeholder={placeholder} />
            </>
          )}
        </ComboboxValue>
      </ComboboxChips>
      <ComboboxContent anchor={anchor} size={size}>
        <ComboboxEmpty>No items found.</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {format(item)}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
};
