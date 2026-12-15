// /my/activity: everything I did across my projects, newest first, 50 at a time.
import { useState } from "react";
import { observer, useCollection } from "@vantage-ui/client/react";
import { useDb } from "@/lib/db";
import { useMe } from "@/lib/session";
import { PageCard, PageTitle } from "@/components/PageCard";
import { ActivityFeed } from "@/components/ActivityFeed";
import { Button } from "@/components/ui/button";

const PAGE = 50;

export const MyActivity = observer(function MyActivity() {
  const db = useDb();
  const me = useMe();
  const [limit, setLimit] = useState(PAGE);
  const activity = db.activity.where({ actor: me.id }).sort("at", "desc").limit(limit);
  const { items, loadState } = useCollection(activity);
  const maybeMore = items.length >= limit && loadState !== "loading";
  return (
    <PageCard width="narrow">
      <PageTitle title="My Activity" />
      <div className="mx-auto max-w-xl">
        <ActivityFeed activity={activity} showProject empty="Nothing yet. What you add, complete and comment on shows up here." />
        {maybeMore && (
          <div className="mt-6 text-center">
            <Button variant="outline" size="sm" onClick={() => setLimit((l) => l + PAGE)}>
              Show older activity
            </Button>
          </div>
        )}
      </div>
    </PageCard>
  );
});
