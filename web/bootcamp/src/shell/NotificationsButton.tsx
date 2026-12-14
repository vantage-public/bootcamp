// The notifications button in the top bar, with the number of unread notifications.
// "Unread" = newer than my notification_reads row's seen_at (one private row per person);
// "Mark all read" on /notifications moves it to now.
import { Link } from "react-router";
import { observer, useCollection, useCount } from "@vantage-ui/client/react";
import { Bell } from "lucide-react";
import { useDb } from "@/lib/db";
import { useMe } from "@/lib/session";
import { paths } from "@/lib/paths";
import { errorText, type ActionOutcome } from "@/lib/actions";
import { cn } from "@/lib/utils";

/** My read marker: when I last marked my notifications read, and the call that moves it to now. */
export function useNotificationsRead() {
  const db = useDb();
  const me = useMe();
  const { items, loadState } = useCollection(db.notification_reads.sort("seen_at", "desc").limit(1));
  const row = items[0];
  const seenAt = row?.seen_at ?? null;
  async function markAllRead(): Promise<ActionOutcome<null>> {
    const now = new Date().toISOString();
    const r = row ? await row.patch({ seen_at: now }) : await db.notification_reads.create({ person: me.id, seen_at: now });
    return r.ok ? { ok: true, value: null } : { ok: false, error: errorText(r.error) };
  }
  return { seenAt, loaded: loadState !== "loading" && loadState !== "idle", markAllRead };
}

/** How many notifications arrived since I last marked them read (null until known). */
export function useUnreadCount(seenAt: string | null, loaded: boolean) {
  const db = useDb();
  const c = seenAt ? db.notifications.where({ at: { gt: seenAt } }) : db.notifications.sort("at", "desc");
  const { count } = useCount(c);
  return loaded ? count : null;
}

export const NotificationsButton = observer(function NotificationsButton() {
  const { seenAt, loaded } = useNotificationsRead();
  const unread = useUnreadCount(seenAt, loaded);
  const has = (unread ?? 0) > 0;
  return (
    <Link
      to={paths.notifications()}
      aria-label={has ? `Notifications, ${unread} new` : "Notifications"}
      className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border bg-card px-3 text-[13px] font-medium shadow-xs hover:bg-accent", has && "border-amber-300 bg-amber-50 hover:bg-amber-100")}
    >
      {has ? <span className="size-2 rounded-full bg-red-500" aria-hidden /> : <Bell className="size-4" />}
      {has ? `${unread! > 99 ? "99+" : unread} new` : "Notifications"}
    </Link>
  );
});
