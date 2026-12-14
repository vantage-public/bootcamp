import { useMemo } from "react";
import { Navigate, Route, Routes, useParams } from "react-router";
import { observer, useCollection, useRecord } from "@vantage-ui/client/react";
import { FolderX } from "lucide-react";
import { useDb } from "@/lib/db";
import { useMe, useSession } from "@/lib/session";
import { ProjectContext, type ProjectContextValue } from "@/lib/project";
import { fullId } from "@/lib/utils";
import { paths } from "@/lib/paths";
import { toolsFor } from "@/tools/registry";
import { PageCard } from "@/components/PageCard";
import { EmptyState, Loading } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Link } from "react-router";
import { ProjectPage } from "./ProjectPage";

/** /projects/:projectKey/*: loads the project once, then the project page or one tool's routes. */
export const ProjectLayout = observer(function ProjectLayout() {
  const { projectKey } = useParams();
  const projectId = fullId("project", projectKey);
  const db = useDb();
  const me = useMe();
  const { isClient } = useSession();
  const ref = useMemo(() => db.projects.ref(projectId), [db, projectId]);
  const { value: project, status } = useRecord(ref);
  const mine = useCollection(db.memberships.where({ project: projectId, person: me.id }));
  const role = (mine.items[0]?.role ?? (isClient ? "client" : null)) as ProjectContextValue["role"];
  const ctx = useMemo<ProjectContextValue>(() => ({ projectId, project, role }), [projectId, project, role]);

  if (status === "missing" || status === "error") {
    return (
      <PageCard width="narrow">
        <EmptyState icon={FolderX} title="This project isn't available" action={<Button asChild variant="outline"><Link to={paths.home()}>Back to your projects</Link></Button>}>
          It may have been removed, or you aren't a member of it.
        </EmptyState>
      </PageCard>
    );
  }
  if (!project) return <Loading className="pt-20" />;

  return (
    <ProjectContext.Provider value={ctx}>
      <Routes>
        <Route index element={<ProjectPage />} />
        {toolsFor(isClient).map((t) => (
          <Route key={t.key} path={`${t.key}/*`} element={<t.Routes />} />
        ))}
        <Route path="*" element={<Navigate to={paths.project(projectId)} replace />} />
      </Routes>
    </ProjectContext.Provider>
  );
});
