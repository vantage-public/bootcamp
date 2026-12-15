import { Construction } from "lucide-react";
import { useProject } from "@/lib/project";
import { paths } from "@/lib/paths";
import { PageCard, PageTitle } from "./PageCard";
import { EmptyState } from "./EmptyState";

/** A tool page that isn't built yet (stub until its chunk lands). */
export function ToolPlaceholder({ title }: { title: string }) {
  const { projectId, project } = useProject();
  return (
    <PageCard crumbs={[{ label: project?.name, to: paths.project(projectId) }]}>
      <PageTitle title={title} />
      <EmptyState icon={Construction} title="Coming soon">
        This tool is still being built.
      </EmptyState>
    </PageCard>
  );
}
