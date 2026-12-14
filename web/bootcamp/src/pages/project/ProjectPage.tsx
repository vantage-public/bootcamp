import { useState } from "react";
import { observer } from "@vantage-ui/client/react";
import { Link2, Link2Off, MoreHorizontal } from "lucide-react";
import { useDb } from "@/lib/db";
import { useProject } from "@/lib/project";
import { useProjectMembers } from "@/lib/people";
import { toolsFor } from "@/tools/registry";
import { AvatarStack } from "@/components/Avatar";
import { ActivityFeed } from "@/components/ActivityFeed";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { InviteDialog } from "./InviteDialog";
import { LinkBasecampDialog, UnlinkBasecampDialog } from "./BasecampLink";
import { StarButton } from "../home/StarButton";

/** A project's home: header, the tool tiles, then the latest activity. */
export const ProjectPage = observer(function ProjectPage() {
  const db = useDb();
  const { projectId, project, role, isClient, isTeam } = useProject();
  const { members } = useProjectMembers(projectId);
  const tools = toolsFor(isClient);

  return (
    <div className="mx-auto w-full max-w-5xl px-3 pb-6">
      <div className="relative rounded-lg border bg-sheet/60 px-5 py-6 sm:px-8">
        {role === "owner" && <ProjectMenu />}
        <header className="mb-6 flex flex-col items-center gap-2 text-center">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">{project?.name}</h1>
            <StarButton projectId={projectId} />
          </div>
          {project?.description && <p className="max-w-2xl text-sm text-muted-foreground">{project.description}</p>}
          <div className="mt-1 flex items-center gap-3">
            <AvatarStack people={members} max={10} />
            {isTeam && <InviteDialog projectId={projectId} projectName={project?.name} />}
          </div>
        </header>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((t) => (
            <t.Tile key={t.key} projectId={projectId} />
          ))}
        </div>
      </div>

      <section className="mx-auto mt-8 max-w-2xl rounded-lg border bg-card px-6 py-5">
        <h2 className="mb-4 text-center text-base font-bold">Latest activity</h2>
        <ActivityFeed activity={db.activity.where({ project: projectId }).sort("at", "desc").limit(20)} />
      </section>
    </div>
  );
});

/** The ⋯ menu in the project's corner (owners): link or unlink the Basecamp twin. */
const ProjectMenu = observer(function ProjectMenu() {
  const { project } = useProject();
  const [linking, setLinking] = useState(false);
  const [unlinking, setUnlinking] = useState(false);
  const linked = !!project?.basecamp_id;
  return (
    <div className="absolute right-3 top-3">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label="Project options">
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          {linked && <DropdownMenuLabel>Linked to Basecamp project #{project?.basecamp_id}</DropdownMenuLabel>}
          {linked ? (
            <DropdownMenuItem onSelect={() => setUnlinking(true)}>
              <Link2Off /> Unlink from Basecamp…
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={() => setLinking(true)}>
              <Link2 /> Link to a Basecamp project…
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <LinkBasecampDialog open={linking} onOpenChange={setLinking} />
      <UnlinkBasecampDialog open={unlinking} onOpenChange={setUnlinking} />
    </div>
  );
});
