"use client";
import {
  BracesIcon,
  CalendarClockIcon,
  GaugeIcon,
  ImageIcon,
  ListIcon,
  type LucideIcon,
  ShieldAlertIcon,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  ALARM_PLACEHOLDERS,
  BLOCK_PLACEHOLDERS,
  detailPlaceholder,
  EVENT_PLACEHOLDERS,
  IMAGE_PLACEHOLDERS,
  type PlaceholderItem,
} from "../lib/placeholders";

type Section = {
  heading: string;
  icon: LucideIcon;
  items: PlaceholderItem[];
};

export const PlaceholderPicker = ({
  detailNames,
  hasBlocks,
  onInsert,
}: {
  detailNames: string[];
  hasBlocks: boolean;
  onInsert: (item: PlaceholderItem) => void;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const sections: Section[] = [
    { heading: "Alarm", icon: ShieldAlertIcon, items: ALARM_PLACEHOLDERS },
    { heading: "Event", icon: CalendarClockIcon, items: EVENT_PLACEHOLDERS },
    {
      heading: "Detail",
      icon: ListIcon,
      items: detailNames.map(detailPlaceholder),
    },
    ...(hasBlocks
      ? [
          { heading: "Images", icon: ImageIcon, items: IMAGE_PLACEHOLDERS },
          { heading: "Conditions", icon: GaugeIcon, items: BLOCK_PLACEHOLDERS },
        ]
      : []),
  ];
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            size="icon"
            aria-label="Insert placeholder"
            title="Insert placeholder"
          />
        }
      >
        <BracesIcon />
      </PopoverTrigger>
      <PopoverContent align="end" finalFocus={false} className="w-80 p-0">
        <Command label="Placeholders">
          <CommandInput placeholder="Search placeholders…" />
          <CommandList>
            <CommandEmpty>No placeholders found.</CommandEmpty>
            {sections
              .filter((section) => section.items.length > 0)
              .map((section) => (
                <CommandGroup key={section.heading} heading={section.heading}>
                  {section.items.map((item) => (
                    <CommandItem
                      key={item.name}
                      value={`${section.heading} ${item.label} ${item.hint ?? item.snippet}`}
                      onSelect={() => {
                        setIsOpen(false);
                        onInsert(item);
                      }}
                    >
                      <section.icon />
                      {item.label}
                      <CommandShortcut className="truncate font-mono text-[11px] tracking-normal">
                        {item.hint ?? item.snippet}
                      </CommandShortcut>
                    </CommandItem>
                  ))}
                </CommandGroup>
              ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};
