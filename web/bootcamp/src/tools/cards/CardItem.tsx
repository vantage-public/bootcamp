import { Link } from "react-router";
import { observer } from "@vantage-ui/client/react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CircleCheck, FileText, MessageSquare } from "lucide-react";
import type { Cards } from "@/vantage.gen";
import { usePeople, personOrName, type PersonLite } from "@/lib/people";
import { formatWhen } from "@/lib/format";
import { cn, isBlankHtml } from "@/lib/utils";
import { AvatarStack } from "@/components/Avatar";
import { DueBadge } from "../todos/TodoRow";
import { cardPaths } from "./data";

interface Props {
  card: Cards;
  projectId: string;
  assignees: PersonLite[];
  section: string;
  /** Dragging is off (filtering, or a client). */
  locked?: boolean;
}

/** One card on the board: title, who added it and when, assignees, due date, steps, comments. */
export const SortableCard = observer(function SortableCard({ card, projectId, assignees, section, locked }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: card.id, data: { type: "card", section }, disabled: locked });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} {...attributes} {...listeners} className={cn("touch-none", isDragging && "opacity-40")}>
      <CardFace card={card} projectId={projectId} assignees={assignees} />
    </div>
  );
});

export const CardFace = observer(function CardFace({ card, projectId, assignees, overlay }: { card: Cards; projectId: string; assignees: PersonLite[]; overlay?: boolean }) {
  const { byId } = usePeople();
  const by = personOrName(byId, card.created_by.id, card["created_by.name"]);
  const steps = card.step_count ?? 0;
  const comments = card.comment_count ?? 0;
  const first = by?.name.split(/\s+/);
  const short = first && first.length > 1 ? `${first[0]} ${first[first.length - 1]?.[0]}.` : by?.name;
  return (
    <div className={cn("rounded-md border bg-card px-3 py-2.5 text-left shadow-xs transition hover:border-ring/50", overlay && "rotate-1 shadow-lg")}>
      <div className="flex items-start gap-2">
        <Link to={cardPaths.card(projectId, card.id)} className="min-w-0 flex-1 text-[14px] font-medium leading-snug hover:underline" draggable={false}>
          {card.title}
        </Link>
        {assignees.length > 0 && <AvatarStack people={assignees} max={3} size="sm" />}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
        {short && <span>{`By ${short}${card.created_at ? ` · ${formatWhen(card.created_at)}` : ""}`}</span>}
        {!isBlankHtml(card.notes) && <FileText className="size-3.5" aria-label="Has notes" />}
        {steps > 0 && (
          <span className="inline-flex items-center gap-0.5" title="Steps done">
            <CircleCheck className="size-3.5" />
            {card.steps_done ?? 0}/{steps}
          </span>
        )}
        {comments > 0 && (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground" title={`${comments} comment${comments === 1 ? "" : "s"}`}>
            <MessageSquare className="size-3" />
            {comments}
          </span>
        )}
        <DueBadge due={card.due_on} />
      </div>
    </div>
  );
});
