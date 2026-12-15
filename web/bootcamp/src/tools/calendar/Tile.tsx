// The Calendar tile on the project page: this month as a small grid (days with events marked)
// and the next few events. Two queries: this month's events, and the next ones.
import { observer, useCollection } from "@vantage-ui/client/react";
import { addDays, addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, isToday, startOfMonth, startOfWeek } from "date-fns";
import { ToolTile, TileEmpty } from "@/components/ToolTile";
import { useDb } from "@/lib/db";
import { toDateValue } from "@/lib/format";
import { paths } from "@/lib/paths";
import { cn } from "@/lib/utils";
import type { ToolTileProps } from "../types";
import { allDayRange, eventDay, formatEventTime } from "./when";

const Tile = observer(function Tile({ projectId }: ToolTileProps) {
  const db = useDb();
  const now = new Date();
  const monthStart = startOfMonth(now);
  // Midnight today: an event later today still counts as upcoming.
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const month = useCollection(
    db.events.where({ project: projectId, starts_at: { lt: addDays(addMonths(monthStart, 1), 1).toISOString() }, until: { gte: addDays(monthStart, -1).toISOString() } }).sort("starts_at", "asc"),
  );
  const next = useCollection(db.events.where({ project: projectId, until: { gte: today.toISOString() } }).sort("starts_at", "asc").limit(3));

  // Days of this month that have an event.
  const busy = new Set<string>();
  for (const e of month.items) {
    if (e.all_day) {
      const r = allDayRange(e);
      if (r) for (const d of eachDayOfInterval({ start: r.first, end: r.last })) busy.add(toDateValue(d)!);
    } else {
      const d = eventDay(e);
      if (d) busy.add(toDateValue(d)!);
    }
  }
  const days = eachDayOfInterval({ start: startOfWeek(monthStart), end: endOfWeek(endOfMonth(monthStart)) });

  return (
    <ToolTile title="Calendar" to={paths.calendar(projectId)}>
      <div className="px-1">
        <p className="mb-0.5 text-center text-xs font-semibold">{format(monthStart, "MMMM yyyy")}</p>
        <div className="mx-auto grid max-w-56 grid-cols-7 text-center text-[10px] leading-[15px]">
          {days.slice(0, 7).map((d) => (
            <span key={`h${d.getDay()}`} className="text-muted-foreground">
              {format(d, "EEEEE")}
            </span>
          ))}
          {days.map((d) => {
            const has = busy.has(toDateValue(d)!);
            return (
              <span
                key={d.toISOString()}
                className={cn("mx-auto flex size-[15px] items-center justify-center rounded-full", !isSameMonth(d, monthStart) && "text-muted-foreground/40", has && "bg-primary font-semibold text-primary-foreground", isToday(d) && !has && "ring-1 ring-primary")}
              >
                {format(d, "d")}
              </span>
            );
          })}
        </div>
        {next.loadState !== "loading" && next.items.length === 0 ? (
          <TileEmpty>Nothing coming up.</TileEmpty>
        ) : (
          <ul className="mt-1.5 flex flex-col gap-0.5 border-t pt-1.5">
            {next.items.map((e) => {
              const d = eventDay(e);
              return (
                <li key={e.id} className="flex gap-2 leading-snug">
                  <span className="w-11 shrink-0 text-xs font-semibold text-primary">{d ? format(d, "MMM d") : ""}</span>
                  <span className="min-w-0 flex-1 truncate">
                    {e.title} <span className="text-xs text-muted-foreground">{formatEventTime(e)}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </ToolTile>
  );
});

export default Tile;
