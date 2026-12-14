import { Link } from "react-router";
import { observer, useCollection } from "@vantage-ui/client/react";
import type { LazyCollection } from "@vantage-ui/client";
import type { Activity } from "@/vantage.gen";
import { usePeople, personOrName } from "@/lib/people";
import { formatStamp, formatWhen } from "@/lib/format";
import { paths } from "@/lib/paths";
import { cn } from "@/lib/utils";
import { Avatar } from "./Avatar";
import { Tooltip } from "./ui/tooltip";
import { Loading } from "./EmptyState";

const VERB: Record<string, string> = {
  created: "added",
  completed: "completed",
  reopened: "reopened",
  commented: "commented on",
  moved: "moved",
  updated: "changed",
  archived: "archived",
  invited: "invited someone to",
  joined: "joined",
  uploaded: "uploaded",
  boosted: "boosted",
};

const KIND: Record<string, string> = {
  project: "the project",
  todolist: "a to-do list",
  todo: "a to-do",
  message: "a message",
  event: "an event",
  card: "a card",
  doc: "a doc",
  upload: "a file",
  folder: "a folder",
  comment: "a comment",
  chat_line: "the chat",
};

/**
 * Where an activity line links to. Tools add their item kinds here as they land
 * (message → its page, card → its page, …); unknown kinds link to the project.
 */
export function activityLink(a: Activity): string | null {
  const project = a.project.id;
  if (!project) return null;
  if (a.subject_kind === "todo" && a.todo.id) return paths.todo(project, a.todo.id);
  if (a.subject_kind === "todolist" && a.todolist.id) return paths.todolist(project, a.todolist.id);
  return paths.project(project);
}

/** One sentence per line: who did what to which item, and when. */
export function activitySentence(a: Activity): string {
  if (a.verb === "joined") return "joined the project";
  if (a.subject_kind === "project") return a.summary ?? VERB[a.verb ?? ""] ?? "";
  return `${VERB[a.verb ?? ""] ?? a.verb} ${KIND[a.subject_kind ?? ""] ?? "an item"}`;
}

/**
 * An activity column. Pass the collection (already narrowed and sorted by the server), e.g.
 * `db.activity.where({ project }).sort("at", "desc").limit(20)`.
 */
export const ActivityFeed = observer(function ActivityFeed({ activity, showProject, empty = "Nothing has happened yet.", compact, className }: { activity: LazyCollection<Activity>; showProject?: boolean; empty?: string; compact?: boolean; className?: string }) {
  const { items, loadState } = useCollection(activity);
  const { byId } = usePeople();
  if (loadState === "loading" && items.length === 0) return <Loading />;
  if (items.length === 0) return <p className="py-4 text-sm text-muted-foreground">{empty}</p>;
  return (
    <ol className={cn("flex flex-col", compact ? "gap-3" : "gap-4", className)}>
      {items.map((a) => {
        const who = personOrName(byId, a.actor.id, a["actor.name"]);
        const to = activityLink(a);
        const showSummary = a.subject_kind !== "project" && a.summary;
        return (
          <li key={a.id} className="flex gap-2.5">
            <Avatar person={who} size={compact ? "sm" : "md"} />
            <div className="min-w-0 flex-1 text-[13px] leading-snug">
              <div>
                <span className="font-semibold">{who?.name ?? "Someone"}</span> {activitySentence(a)}
                {showSummary && (
                  <>
                    {": "}
                    {to ? (
                      <Link to={to} className="text-primary hover:underline">
                        {a.summary}
                      </Link>
                    ) : (
                      a.summary
                    )}
                  </>
                )}
              </div>
              <div className="mt-0.5 flex gap-1.5 text-xs text-muted-foreground">
                <Tooltip content={formatStamp(a.at)}>
                  <span>{formatWhen(a.at)}</span>
                </Tooltip>
                {showProject && a["project.name"] && a.project.id && (
                  <>
                    <span>·</span>
                    <Link to={paths.project(a.project.id)} className="truncate hover:underline">
                      {a["project.name"]}
                    </Link>
                  </>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
});
