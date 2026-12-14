// Who is signed in, and the sign-in / sign-up / sign-out / invite calls.
//
// The API (`auth: session`) lets a signed-out socket run only sign_in and sign_up. Signing in
// stores the token the action returns and reconnects, so the same socket comes back as that
// person. The token lasts 30 days; a session that ended closes the socket as `refused`
// ("signed out"), and we drop the token and continue signed out.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useConnection } from "@vantage-ui/client/react";
import { db, TOKEN_KEY } from "./db";
import { runAction, type ActionOutcome } from "./actions";

const ME_KEY = "bootcamp.me";

export interface Me {
  /** The person's record id, `person:…`. */
  id: string;
  name: string;
  kind: "member" | "client";
}

interface SessionValue {
  me: Me | null;
  isClient: boolean;
  signIn(email: string, password: string): Promise<ActionOutcome<Me>>;
  signUp(input: { name: string; email: string; password: string; inviteToken?: string }): Promise<ActionOutcome<Me & { projects: number }>>;
  signOut(): Promise<void>;
  /** Accept an invite link while signed in; returns the project id. */
  acceptInvitation(token: string): Promise<ActionOutcome<string>>;
}

const SessionContext = createContext<SessionValue | null>(null);

function readMe(): Me | null {
  try {
    const raw = localStorage.getItem(ME_KEY);
    return raw && localStorage.getItem(TOKEN_KEY) ? (JSON.parse(raw) as Me) : null;
  } catch {
    return null;
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(readMe);
  const connection = useConnection();

  const store = useCallback(async (token: string, who: Me) => {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(ME_KEY, JSON.stringify(who));
    await db.reconnect();
    setMe(who);
  }, []);

  const clear = useCallback(async () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ME_KEY);
    setMe(null);
    await db.reconnect();
  }, []);

  // The server ended the session (expired, signed out elsewhere): continue signed out.
  useEffect(() => {
    if (connection.status === "refused" && localStorage.getItem(TOKEN_KEY)) void clear();
  }, [connection.status, clear]);

  const signIn = useCallback<SessionValue["signIn"]>(
    async (email, password) => {
      const r = await runAction("sign_in", { email, password });
      if (!r.ok) return r;
      const who: Me = { id: r.value.person, name: r.value.name, kind: r.value.kind };
      await store(r.value.token, who);
      return { ok: true, value: who };
    },
    [store],
  );

  const signUp = useCallback<SessionValue["signUp"]>(
    async ({ name, email, password, inviteToken }) => {
      const r = await runAction("sign_up", { name, email, password, ...(inviteToken ? { invite_token: inviteToken } : {}) });
      if (!r.ok) return r;
      const who: Me = { id: r.value.person, name: r.value.name, kind: r.value.kind };
      await store(r.value.token, who);
      return { ok: true, value: { ...who, projects: r.value.projects } };
    },
    [store],
  );

  const signOut = useCallback(async () => {
    await runAction("sign_out", {}).catch(() => undefined);
    await clear();
  }, [clear]);

  const acceptInvitation = useCallback<SessionValue["acceptInvitation"]>(async (token) => {
    const r = await runAction("accept_invitation", { token });
    return r.ok ? { ok: true, value: r.value.project } : r;
  }, []);

  const value = useMemo<SessionValue>(
    () => ({ me, isClient: me?.kind === "client", signIn, signUp, signOut, acceptInvitation }),
    [me, signIn, signUp, signOut, acceptInvitation],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const v = useContext(SessionContext);
  if (!v) throw new Error("useSession outside <SessionProvider>");
  return v;
}

/** The signed-in person; only inside routes behind <RequireSignIn>. */
export function useMe(): Me {
  const { me } = useSession();
  if (!me) throw new Error("useMe needs a signed-in person");
  return me;
}
