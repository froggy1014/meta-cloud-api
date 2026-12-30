"use client";

import * as React from "react";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { cn } from "@/lib/utils";

export interface FilterChip {
  value: string;
  label: string;
  /** Number shown after the label, e.g. unread chats. Hidden when 0. */
  count?: number;
}

export interface FilterChipsProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "defaultValue"> {
  items: FilterChip[];
  value: string;
  onValueChange: (value: string) => void;
}

/** The row of filters above the chat list: All, Unread, Groups. One is always active. */
const FilterChips = React.forwardRef<HTMLDivElement, FilterChipsProps>(
  ({ className, items, value, onValueChange, ...props }, ref) => {
    return (
      <ToggleGroup
        ref={ref}
        value={[value]}
        // Pressing the active chip would empty the group; a filter always stays on.
        onValueChange={([next]) => next && onValueChange(next)}
        className={cn("font-wa flex flex-wrap gap-[6px]", className)}
        {...props}
      >
        {items.map((item) => (
          <Toggle
            key={item.value}
            value={item.value}
            className={cn(
              "h-[32px] cursor-pointer rounded-full border border-wa-border px-[12px] text-[14px] leading-none transition-colors",
              "text-[var(--wa-filter-text)] hover:bg-wa-hover",
              "data-[pressed]:border-transparent data-[pressed]:bg-[var(--wa-filter-bg-active)] data-[pressed]:text-wa-text-primary"
            )}
          >
            {item.label}
            {!!item.count && <span className="ml-[5px] tabular-nums">{item.count}</span>}
          </Toggle>
        ))}
      </ToggleGroup>
    );
  }
);
FilterChips.displayName = "FilterChips";

export { FilterChips };
