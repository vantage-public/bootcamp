import { NavLink, useNavigate } from "react-router";
import { observer } from "@vantage-ui/client/react";
import { CalendarClock, CheckSquare, Bookmark, Activity, Info, LogOut } from "lucide-react";
import { openAbout } from "@/SplashGate";
import { useSession, useMe } from "@/lib/session";
import { usePeople, personOrName } from "@/lib/people";
import { paths } from "@/lib/paths";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/Avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const LINKS = [
  { to: paths.myTasks(), label: "My Tasks", icon: CheckSquare },
  { to: paths.myEvents(), label: "My Events", icon: CalendarClock },
  { to: paths.myBookmarks(), label: "My Bookmarks", icon: Bookmark },
  { to: paths.myActivity(), label: "My Activity", icon: Activity },
];

/** The personal bar along the bottom: the avatar menu and the "My …" views. */
export const BottomBar = observer(function BottomBar() {
  const me = useMe();
  const { signOut } = useSession();
  const { byId } = usePeople();
  const navigate = useNavigate();
  const person = personOrName(byId, me.id, me.name);

  return (
    <footer className="fixed inset-x-0 bottom-0 z-30 flex h-12 items-center border-t bg-card/95 px-3 backdrop-blur">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" aria-label="Your account" className="rounded-full">
            <Avatar person={person} size="md" tooltip={false} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start">
          <DropdownMenuLabel>
            <div className="text-sm font-medium text-foreground">{me.name}</div>
            <div>{me.kind === "client" ? "Client" : "Team member"}</div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={openAbout}>
            <Info /> About Bootcamp
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={async () => {
              await signOut();
              navigate(paths.signIn());
            }}
          >
            <LogOut /> Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <nav className="mx-auto flex items-center gap-1">
        {LINKS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => cn("inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] text-foreground/80 hover:bg-accent", isActive && "bg-accent font-medium text-foreground")}
          >
            <Icon className="size-4" />
            {label}
          </NavLink>
        ))}
      </nav>
      <span className="w-8" />
    </footer>
  );
});
