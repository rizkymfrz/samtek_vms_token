"use client";
import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type PickItem = { value: string; label: string };

export const Pick = ({
  label,
  icon,
  items,
  value,
  onChange,
  className,
  size,
  isDisabled,
}: {
  label: string;
  icon?: LucideIcon;
  items: PickItem[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  size?: ComponentProps<typeof SelectTrigger>["size"];
  isDisabled?: boolean;
}) => {
  return (
    <Select
      items={items}
      disabled={isDisabled}
      value={value}
      onValueChange={(next) => onChange(String(next))}
    >
      <SelectTrigger
        icon={icon}
        size={size}
        className={cn(icon ? "w-36" : "w-32", className)}
        aria-label={label}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent size={size}>
        <SelectGroup>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
};
