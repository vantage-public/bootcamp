import { Link } from "react-router";
import { observer, useCollection } from "@vantage-ui/client/react";
import { FolderOpen } from "lucide-react";
import type { Memberships, Projects } from "@/vantage.gen";
import { useDb } from "@/lib/db";
import { useMe, useSession } from "@/lib/session";
import { usePeople, personOrName } from "@/lib/people";
import { greeting } from "@/lib/format";
import { paths } from "@/lib/paths";
import { AvatarStack } from "@/components/Avatar";
import { ActivityFeed } from "@/components/ActivityFeed";
import { EmptyState, Loading } from "@/components/EmptyState";
import { NewProjectDialog } from "./NewProjectDialog";
import { StarButton, useMyStars } from "./StarButton";

/** Home: greeting and New project on the left, project cards in the middle, activity on the right. */
export const Home = observer(function Home() {
  const db = useDb();
  const me = useMe();
  const { isClient } = useSession();
  const projects = useCollection(db.projects.where({ archived: { ne: true } }).sort("name", "asc"));
  // Every membership of every project I'm in: one query for all the cards' avatars.
  const memberships = useCollection(db.memberships.sort("created_at", "asc"));
  const { byProject: stars } = useMyStars();

  const membersOf = new Map<string, Memberships[]>();
  for (const m of memberships.items) {
    const k = m.project.id ?? "";
    membersOf.set(k, [...(membersOf.get(k) ?? []), m]);
  }
  // The person's projects are all loaded (a few dozen at most), so pinned ones are shown first
  // by splitting the server-sorted list in two; each half keeps the server's order.
  const pinned = projects.items.filter((p) => stars.has(p.id));
  const rest = projects.items.filter((p) => !stars.has(p.id));
  const firstName = me.name.split(/\s+/)[0];
  // "Client" follows the role per project: someone on the team of any project (Dan) may start
  // projects; person.kind decides only when there are no memberships yet.
  const myRoles = memberships.items.filter((m) => m.person.id === me.id).map((m) => m.role);
  const clientOnly = myRoles.length > 0 ? myRoles.every((r) => r === "client") : isClient;

  return (
    <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-6 px-4 lg:grid-cols-[1fr_minmax(0,34rem)_1fr]">
      <aside className="flex flex-col items-center gap-3 pt-10 lg:items-end">
        <h1 className="text-lg font-bold">
          {greeting()}, {firstName}
        </h1>
        {!clientOnly && <NewProjectDialog />}
      </aside>

      <section className="min-h-[calc(100vh-8.5rem)] rounded-lg bg-sheet/70 p-4">
        <h2 className="mb-3 text-center text-sm font-semibold text-muted-foreground">Your projects</h2>
        {projects.loadState === "loading" && projects.items.length === 0 ? (
          <Loading />
        ) : projects.items.length === 0 ? (
          <EmptyState icon={FolderOpen} title="No projects yet">
            {clientOnly ? "When someone invites you to a project, it shows up here." : "Start one with New project, or ask a teammate to invite you."}
          </EmptyState>
        ) : (
          <div className="flex flex-col gap-3">
            {[...pinned, ...rest].map((p) => (
              <ProjectCard key={p.id} project={p} members={membersOf.get(p.id) ?? []} />
            ))}
          </div>
        )}
      </section>

      <aside className="pt-10">
        <h2 className="mb-3 text-[15px] font-bold">Recent activity</h2>
        <ActivityFeed activity={db.activity.sort("at", "desc").limit(15)} showProject compact />
      </aside>
    </div>
  );
});

const ProjectCard = observer(function ProjectCard({ project, members }: { project: Projects; members: Memberships[] }) {
  const { byId } = usePeople();
  const people = members.map((m) => personOrName(byId, m.person.id, m["person.name"]));
  return (
    <Link to={paths.project(project.id)} className="group relative block rounded-lg border bg-card p-5 shadow-xs transition hover:border-ring/40 hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-lg font-bold leading-tight group-hover:underline">{project.name}</h3>
        <StarButton projectId={project.id} className="-mr-1 -mt-1" />
      </div>
      {project.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{project.description}</p>}
      <AvatarStack people={people} className="mt-4" size="sm" max={12} />
    </Link>
  );
});
