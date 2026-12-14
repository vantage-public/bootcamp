// Small pieces the message board screens share.
import { observer, useCollection } from "@vantage-ui/client/react";
import { Eye } from "lucide-react";
import type { Messages } from "@/vantage.gen";
import { useDb } from "@/lib/db";
import { cn, htmlToText } from "@/lib/utils";

/**
 * The shared category list: the `instant` collection loaded with the connection (its default
 * sort is position). Adding a sort here would open a second query.
 */
export function useCategories() {
  const db = useDb();
  return useCollection(db.message_categories.where({}));
}

/** "📣 Announcement", or nothing when the message has no category. */
export const CategoryLabel = observer(function CategoryLabel({ message, className }: { message: Messages; className?: string }) {
  // Read from the category list by the link, not from the dotted `category.name`/`.emoji`: after
  // an edit changes or clears the category, the live record keeps the old dotted values until
  // the page reloads (FEEDBACK.md). The list is the instant collection: no extra query.
  const categories = useCategories();
  const id = message.category.id;
  if (!id) return null;
  const c = categories.items.find((x) => x.id === id);
  const name = c?.name ?? message["category.name"];
  const emoji = c ? c.emoji : message["category.emoji"];
  if (!name) return null;
  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      {emoji && <span aria-hidden>{emoji}</span>}
      {name}
    </span>
  );
});

/** The opening words of a message body, as plain text. */
export function excerpt(html: string | null | undefined, max = 220): string {
  const text = htmlToText(html);
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

/** A quiet marker on items clients can see, shown to the team only. */
export function ClientsSeeIt({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800", className)} title="Clients on this project can see this">
      <Eye className="size-3" /> Visible to clients
    </span>
  );
}

/** Its author or a project owner may delete it; its author (or an owner) edits it. */
export function canManage(authorId: string | null | undefined, meId: string, role: string | null): boolean {
  return authorId === meId || role === "owner";
}

export const CommentCount = observer(function CommentCount({ count }: { count: number | null | undefined }) {
  if (!count) return null;
  return (
    <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold leading-5 text-primary-foreground" title={`${count} comment${count === 1 ? "" : "s"}`}>
      {count}
    </span>
  );
});
