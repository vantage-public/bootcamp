// /my/bookmarks: what I bookmarked (BookmarkButton on an item page), newest first.
import { Link } from "react-router";
import { observer } from "@vantage-ui/client/react";
import { Bookmark, X } from "lucide-react";
import { toast } from "sonner";
import type { Bookmarks } from "@/vantage.gen";
import { errorText } from "@/lib/actions";
import { formatWhen } from "@/lib/format";
import { paths } from "@/lib/paths";
import { PageCard, PageTitle } from "@/components/PageCard";
import { EmptyState, ErrorNote, Loading } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { useMyBookmarks } from "@/components/BookmarkButton";
import { itemPath, KIND_LABEL, subjectOf } from "@/components/itemLink";

export const MyBookmarks = observer(function MyBookmarks() {
  const { bookmarks, loading, error } = useMyBookmarks();
  return (
    <PageCard width="narrow">
      <PageTitle title="My Bookmarks" />      <div className="mx-auto max-w-2xl">
        {error ? (
          <ErrorNote>{error}</ErrorNote>
        ) : loading && bookmarks.length === 0 ? (
          <Loading />
        ) : bookmarks.length === 0 ? (
          <EmptyState icon={Bookmark} title="No bookmarks yet">
            Bookmark a to-do, message, event or file from its page, and it shows up here, from every project.
          </EmptyState>
        ) : (
          <ul className="divide-y rounded-md border">
            {bookmarks.map((b) => (
              <BookmarkRow key={b.id} b={b} />
            ))}
          </ul>
        )}
      </div>
    </PageCard>
  );
});

const BookmarkRow = observer(function BookmarkRow({ b }: { b: Bookmarks }) {
  const { kind, id } = subjectOf(b as unknown as { subject_kind: string | null });
  const to = itemPath(kind, b.project.id, id);
  return (
    <li className="group flex items-center gap-3 px-4 py-3">
      <Bookmark className="size-4 shrink-0 fill-primary/15 text-primary" />
      <div className="min-w-0 flex-1">
        {to ? (
          <Link to={to} className="block truncate font-medium hover:underline">
            {b.title}
          </Link>
        ) : (
          <span className="block truncate font-medium">{b.title}</span>
        )}
        <p className="truncate text-xs text-muted-foreground">
          {KIND_LABEL[kind ?? ""] ?? "Item"}
          {b["project.name"] && b.project.id && (
            <>
              {" in "}
              <Link to={paths.project(b.project.id)} className="hover:underline">
                {b["project.name"]}
              </Link>
            </>
          )}
          {" · "}
          {formatWhen(b.created_at)}
        </p>
      </div>
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label="Remove the bookmark"
        title="Remove the bookmark"
        className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
        onClick={async () => {
          const r = await b.delete();
          if (!r.ok) toast.error(errorText(r.error));
        }}
      >
        <X />
      </Button>
    </li>
  );
});
