import { cn } from "@/lib/utils";
import type { PersonLite } from "@/lib/people";
import { Tooltip } from "./ui/tooltip";

const FALLBACK = ["#5b7c99", "#7b6d8d", "#8a6d3b", "#4d7c6f", "#9c5d5d", "#5d6f9c"];

export function initials(name: string | null | undefined): string {
  const parts = (name ?? "?").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

function colourFor(person: Pick<PersonLite, "id" | "name" | "avatar_color">): string {
  if (person.avatar_color) return person.avatar_color;
  const s = person.id || person.name || "";
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return FALLBACK[h % FALLBACK.length]!;
}

const SIZES = { xs: "size-5 text-[9px]", sm: "size-6 text-[10px]", md: "size-8 text-xs", lg: "size-10 text-sm" } as const;

/** A round avatar in the person's colour with their initials; hover shows the name. */
export function Avatar({ person, size = "md", className, tooltip = true }: { person: PersonLite | null | undefined; size?: keyof typeof SIZES; className?: string; tooltip?: boolean }) {
  if (!person) return null;
  const el = (
    <span
      className={cn("inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white ring-2 ring-card", SIZES[size], className)}
      style={{ backgroundColor: colourFor(person) }}
      aria-label={person.name}
    >
      {initials(person.name)}
    </span>
  );
  return tooltip ? <Tooltip content={person.name}>{el}</Tooltip> : el;
}

/** Overlapping avatars, with "+N" past `max`. */
export function AvatarStack({ people, max = 8, size = "md", className }: { people: (PersonLite | null | undefined)[]; max?: number; size?: keyof typeof SIZES; className?: string }) {
  const list = people.filter((p): p is PersonLite => !!p);
  const shown = list.slice(0, max);
  const more = list.length - shown.length;
  return (
    <div className={cn("flex items-center", size === "md" || size === "lg" ? "-space-x-1" : "-space-x-0.5", className)}>
      {shown.map((p) => (
        <Avatar key={p.id || p.name} person={p} size={size} />
      ))}
      {more > 0 && (
        <span className={cn("inline-flex items-center justify-center rounded-full bg-muted font-medium text-muted-foreground ring-2 ring-card", SIZES[size])}>+{more}</span>
      )}
    </div>
  );
}

/** A small chip: avatar and short name ("Ada M."), used on to-do rows. */
export function PersonChip({ person, className }: { person: PersonLite | null | undefined; className?: string }) {
  if (!person) return null;
  const parts = person.name.trim().split(/\s+/);
  const short = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1]?.[0]}.` : person.name;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-secondary py-0.5 pl-0.5 pr-2 text-xs text-foreground/80", className)}>
      <Avatar person={person} size="xs" tooltip={false} className="ring-0" />
      {short}
    </span>
  );
}
