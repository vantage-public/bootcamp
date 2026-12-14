// /my/activity: everything I did, newest first. Chunk 09 (activity) owns this file and may extend it.
import { observer } from "@vantage-ui/client/react";
import { useDb } from "@/lib/db";
import { useMe } from "@/lib/session";
import { PageCard, PageTitle } from "@/components/PageCard";
import { ActivityFeed } from "@/components/ActivityFeed";

export const MyActivity = observer(function MyActivity() {
  const db = useDb();
  const me = useMe();
  return (
    <PageCard width="narrow">
      <PageTitle title="My Activity" />
      <div className="mx-auto max-w-xl">
        <ActivityFeed activity={db.activity.where({ actor: me.id }).sort("at", "desc").limit(50)} showProject empty="You haven't done anything yet." />
      </div>
    </PageCard>
  );
});
