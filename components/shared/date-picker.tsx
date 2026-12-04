"use client";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { type ComponentProps, useState } from "react";
import type { Matcher } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export const DatePicker = ({
  label,
  value,
  onChange,
  placeholder = "Pick a date",
  disabled,
  isDisabled = false,
  size,
  className,
}: {
  label: string;
  value: Date | undefined;
  onChange: (date: Date | undefined) => void;
  placeholder?: string;
  disabled?: Matcher | Matcher[];
  isDisabled?: boolean;
  size?: ComponentProps<typeof Button>["size"];
  className?: string;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="secondary"
            size={size}
            disabled={isDisabled}
            aria-label={label}
            className={cn("w-full justify-start", className)}
          />
        }
      >
        <CalendarIcon />
        {value ? (
          format(value, "dd MMM yyyy")
        ) : (
          <span className="text-muted-foreground">{placeholder}</span>
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--anchor-width) min-w-60 p-0">
        <Calendar
          mode="single"
          classNames={{ root: "w-full" }}
          selected={value}
          defaultMonth={value}
          disabled={disabled}
          onSelect={(date) => {
            onChange(date);
            setIsOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
};
