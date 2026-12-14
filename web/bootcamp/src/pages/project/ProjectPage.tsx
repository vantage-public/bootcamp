import { observer } from "@vantage-ui/client/react";
import { useDb } from "@/lib/db";
import { useProject } from "@/lib/project";
import { useProjectMembers } from "@/lib/people";
import { useSession } from "@/lib/session";
import { toolsFor } from "@/tools/registry";
import { AvatarStack } from "@/components/Avatar";
import { ActivityFeed } from "@/components/ActivityFeed";
import { InviteDialog } from "./InviteDialog";
import { StarButton } from "../home/StarButton";

/** A project's home: header, the tool tiles, then the latest activity. */
export const ProjectPage = observer(function ProjectPage() {
  const db = useDb();
  const { projectId, project, role } = useProject();
  const { isClient } = useSession();
  const { members } = useProjectMembers(projectId);
  const tools = toolsFor(isClient);

  return (
    <div className="mx-auto w-full max-w-5xl px-3 pb-6">
      <div className="rounded-lg border bg-sheet/60 px-5 py-6 sm:px-8">
        <header className="mb-6 flex flex-col items-center gap-2 text-center">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">{project?.name}</h1>
            <StarButton projectId={projectId} />
          </div>
          {project?.description && <p className="max-w-2xl text-sm text-muted-foreground">{project.description}</p>}
          <div className="mt-1 flex items-center gap-3">
            <AvatarStack people={members} max={10} />
            {role !== "client" && !isClient && <InviteDialog projectId={projectId} projectName={project?.name} />}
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
