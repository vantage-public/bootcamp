// /notifications: what others did on things I made, am assigned to, or commented on (the
// `notifications` entity), newest first. New ones (since I last marked them read) stand out.
import { useState } from "react";
import { Link } from "react-router";
import { observer, useCollection } from "@vantage-ui/client/react";
import { BellOff, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import type { Activity, Notifications as NotificationRow } from "@/vantage.gen";
import { useDb } from "@/lib/db";
import { usePeople, personOrName } from "@/lib/people";
import { formatStamp, formatWhen } from "@/lib/format";
import { paths } from "@/lib/paths";
import { cn } from "@/lib/utils";
import { PageCard, PageTitle } from "@/components/PageCard";
import { Avatar } from "@/components/Avatar";
import { EmptyState, ErrorNote, Loading } from "@/components/EmptyState";
import { activitySentence } from "@/components/ActivityFeed";
import { itemPath, subjectOf } from "@/components/itemLink";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { useNotificationsRead } from "@/shell/NotificationsButton";

const PAGE = 50;

export const Notifications = observer(function Notifications() {
  const db = useDb();
  const { seenAt, loaded, markAllRead } = useNotificationsRead();
  const [limit, setLimit] = useState(PAGE);
  const { items, loadState, error } = useCollection(db.notifications.sort("at", "desc").limit(limit));
  const [busy, setBusy] = useState(false);
  const seen = seenAt ? Date.parse(seenAt) : 0;
  // Anything unread? The newest line is first, so no second count query (the top bar has one).
  const newestAt = items[0]?.at;
  const unread = loaded && !!newestAt && Date.parse(newestAt) > seen;

  return (
    <PageCard width="narrow">
      <PageTitle title="Notifications">
        <Button
          size="sm"
          variant="outline"
          disabled={busy || !unread}
          onClick={async () => {
            setBusy(true);
            const r = await markAllRead();
            setBusy(false);
            if (!r.ok) toast.error(r.error);
          }}
        >
          <CheckCheck /> Mark all read
        </Button>
      </PageTitle>
      <p className="-mt-3 mb-6 text-center text-sm text-muted-foreground">
        What others do on things you made, are assigned to, or commented on.
      </p>
      <div className="mx-auto max-w-xl">
        {error ? (
          <ErrorNote>{error}</ErrorNote>
        ) : loadState === "loading" && items.length === 0 ? (
          <Loading />
        ) : items.length === 0 ? (
          <EmptyState icon={BellOff} title="Nothing yet">
            When someone completes, comments on or changes something of yours, it shows up here.
          </EmptyState>
        ) : (
          <>
            <ol className="flex flex-col divide-y">
              {items.map((n) => (
                <NotificationRowView key={n.id} n={n} isNew={!!n.at && Date.parse(n.at) > seen} />
              ))}
            </ol>
            {items.length >= limit && loadState !== "loading" && (
              <div className="mt-6 text-center">
                <Button variant="outline" size="sm" onClick={() => setLimit((l) => l + PAGE)}>
                  Show older
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </PageCard>
  );
});

const NotificationRowView = observer(function NotificationRowView({ n, isNew }: { n: NotificationRow; isNew: boolean }) {
  const { byId } = usePeople();
  const who = personOrName(byId, n.actor.id, n["actor.name"]);
  const { kind, id } = subjectOf(n as unknown as { subject_kind: string | null });
  const to = itemPath(kind, n.project.id, id);
  const sentence = activitySentence(n as unknown as Activity);
  return (
    <li className={cn("flex gap-3 px-2 py-3", isNew && "rounded-md bg-amber-50/70")}>
      <Avatar person={who} size="md" />
      <div className="min-w-0 flex-1 text-[13px] leading-snug">
        <div>
          <span className="font-semibold">{who?.name ?? "Someone"}</span> {sentence}
          {n.subject_kind !== "project" && n.summary && (
            <>
              {": "}
              {to ? (
                <Link to={to} className="text-primary hover:underline">
                  {n.summary}
                </Link>
              ) : (
                n.summary
              )}
            </>
          )}
        </div>
        <div className="mt-0.5 flex gap-1.5 text-xs text-muted-foreground">
          {isNew && <span className="font-semibold text-amber-700">New</span>}
          <Tooltip content={formatStamp(n.at)}>
            <span>{formatWhen(n.at)}</span>
          </Tooltip>
          {n["project.name"] && n.project.id && (
            <>
              <span>·</span>
              <Link to={paths.project(n.project.id)} className="truncate hover:underline">
                {n["project.name"]}
              </Link>
            </>
          )}
        </div>
      </div>
    </li>
  );
});
