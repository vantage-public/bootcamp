import { useState, type ReactNode } from "react";
import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";
import { CalendarDays, X } from "lucide-react";
import { dateOnly, formatDue, toDateValue } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";

interface Props {
  /** The date as the API sends it (YYYY-MM-DD or an ISO timestamp), or null. */
  value: string | null | undefined;
  /** The picked day as YYYY-MM-DD, or null when cleared. */
  onChange(value: string | null): void;
  placeholder?: string;
  children?: ReactNode;
  className?: string;
}

/** A date field: a button that opens a month calendar. */
export function DatePicker({ value, onChange, placeholder = "Pick a date…", children, className }: Props) {
  const [open, setOpen] = useState(false);
  const selected = dateOnly(value) ?? undefined;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {children ?? (
          <button type="button" className={cn("inline-flex h-8 items-center gap-1.5 rounded-md border bg-card px-2.5 text-sm shadow-xs hover:border-ring/50", !value && "text-muted-foreground", className)}>
            <CalendarDays className="size-4" />
            {value ? formatDue(value) : placeholder}
          </button>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2">
        <DayPicker
          mode="single"
          selected={selected}
          defaultMonth={selected}
          onSelect={(d) => {
            onChange(toDateValue(d ?? null));
            setOpen(false);
          }}
          style={{ ["--rdp-accent-color" as string]: "var(--primary)", ["--rdp-day-height" as string]: "32px", ["--rdp-day-width" as string]: "32px", ["--rdp-day_button-height" as string]: "30px", ["--rdp-day_button-width" as string]: "30px", fontSize: 13 }}
        />
        {value && (
          <button
            type="button"
            className="mt-1 flex w-full items-center justify-center gap-1 rounded-sm py-1 text-xs text-muted-foreground hover:bg-accent"
            onClick={() => {
              onChange(null);
              setOpen(false);
            }}
          >
            <X className="size-3" /> No date
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
}
