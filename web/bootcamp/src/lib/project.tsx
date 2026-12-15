// The project a /projects/:projectKey/* screen belongs to. ProjectLayout loads it once and every
// tool page below reads it with useProject(), instead of loading it again.
import { createContext, useContext } from "react";
import type { Projects } from "@/vantage.gen";

export interface ProjectContextValue {
  /** The project's record id, `project:…`. */
  projectId: string;
  /** The project, once loaded. */
  project: Projects | undefined;
  /** The signed-in person's role in it. */
  role: "owner" | "member" | "client" | null;
  /**
   * A client of this project: hide team-only tools and controls. Use this inside a project, not
   * useSession().isClient (person.kind): one person can be on the team of one project and a
   * client of another.
   */
  isClient: boolean;
  /** An owner or member: may create, invite, move from Basecamp. */
  isTeam: boolean;
}

export const ProjectContext = createContext<ProjectContextValue | null>(null);

export function useProject(): ProjectContextValue {
  const v = useContext(ProjectContext);
  if (!v) throw new Error("useProject outside a /projects/:projectKey route");
  return v;
}
