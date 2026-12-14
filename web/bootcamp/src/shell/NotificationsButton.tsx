import { Link } from "react-router";
import { Bell } from "lucide-react";
import { paths } from "@/lib/paths";

/**
 * The notifications button in the top bar. A placeholder link for now: chunk 09
 * (notifications) owns this file and can add the unread dot and a popover.
 */
export function NotificationsButton() {
  return (
    <Link to={paths.notifications()} className="inline-flex h-8 items-center gap-1.5 rounded-full border bg-card px-3 text-[13px] font-medium shadow-xs hover:bg-accent">
      <Bell className="size-4" />
      Notifications
    </Link>
  );
}
