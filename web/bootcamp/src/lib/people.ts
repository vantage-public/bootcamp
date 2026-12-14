// Everyone the signed-in person can see (themselves and the people they share a project with),
// loaded once as one collection and looked up by id. Use it for avatars and names instead of
// loading a person per row.
import { useCollection } from "@vantage-ui/client/react";
import type { People } from "@/vantage.gen";
import { useDb } from "./db";

export interface PersonLite {
  id: string;
  name: string;
  avatar_color: string | null;
  kind: "member" | "client" | null;
  title?: string | null;
}

/** Call inside an `observer` component. Returns a lookup by person id and the list. */
export function usePeople() {
  const db = useDb();
  const { items, loadState } = useCollection(db.people.sort("name", "asc"));
  const byId = new Map<string, People>();
  for (const p of items) byId.set(p.id, p);
  return { people: items, byId, loading: loadState === "loading" || loadState === "idle" };
}

/** A person from the directory, or a stand-in made from a name only. */
export function personOrName(byId: Map<string, People>, id: string | null | undefined, name?: string | null): PersonLite | null {
  if (id) {
    const p = byId.get(id);
    if (p) return { id: p.id, name: p.name ?? "Someone", avatar_color: p.avatar_color, kind: p.kind, title: p.title };
  }
  if (id || name) return { id: id ?? "", name: name ?? "Someone", avatar_color: null, kind: null };
  return null;
}

/** The members of one project as people, from its memberships (one query). */
export function useProjectMembers(projectId: string | null | undefined) {
  const db = useDb();
  const { items, loadState } = useCollection(db.memberships.where({ project: projectId ?? "" }).sort("created_at", "asc"));
  const { byId } = usePeople();
  const members: (PersonLite & { role: string | null })[] = items.map((m) => {
    const pid = m.person.id ?? "";
    const p = personOrName(byId, pid, m["person.name"]);
    return { ...(p ?? { id: pid, name: "Someone", avatar_color: null, kind: null }), role: m.role };
  });
  return { members, loading: loadState === "loading" || loadState === "idle" };
}
