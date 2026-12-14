import { Construction } from "lucide-react";
import { PageCard, PageTitle } from "@/components/PageCard";
import { EmptyState } from "@/components/EmptyState";

/** A personal page that isn't built yet. Each one has its own file under src/pages/my/. */
export function Placeholder({ title, owner }: { title: string; owner: string }) {
  return (
    <PageCard width="narrow">
      <PageTitle title={title} />
      <EmptyState icon={Construction} title="Coming soon">
        {owner}
      </EmptyState>
    </PageCard>
  );
}
