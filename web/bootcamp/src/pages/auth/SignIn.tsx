import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { useSession } from "@/lib/session";
import { paths } from "@/lib/paths";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Avatar } from "@/components/Avatar";
import { AuthFrame } from "./AuthFrame";

/** The demo's sample people (tests/seed.surql); clicking one fills the form. */
const DEMO_PASSWORD = "bootcamp123";
const DEMO_PEOPLE = [
  { id: "person:ada", kind: "member" as const, name: "Ada Moreno", email: "ada@bootcamp.test", avatar_color: "#c0504d", role: "Owner of both projects" },
  { id: "person:ben", kind: "member" as const, name: "Ben Okafor", email: "ben@bootcamp.test", avatar_color: "#4f81bd", role: "Team member" },
  { id: "person:clara", kind: "client" as const, name: "Clara Lind", email: "clara@client.test", avatar_color: "#9bbb59", role: "Client: sees only what's shared" },
  { id: "person:dan", kind: "member" as const, name: "Dan Price", email: "dan@bootcamp.test", avatar_color: "#8064a2", role: "Team in one project, client in another" },
];

/** Email and password sign-in (the `sign_in` action). `?next=` returns to where you were. */
export function SignIn() {
  const { me, signIn } = useSession();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const next = params.get("next") || paths.home();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (me) return <Navigate to={next} replace />;

  return (
    <AuthFrame
      title="Sign in"
      subtitle="Welcome back. Pick up where your team left off."
      footer={
        <>
          New here?{" "}
          <Link className="font-medium text-primary hover:underline" to={`${paths.signUp()}${params.toString() ? `?${params}` : ""}`}>
            Create an account
          </Link>
        </>
      }
    >
      <section aria-labelledby="demo-people" className="mb-5 rounded-lg border bg-muted/40 p-3">
        <h2 id="demo-people" className="text-sm font-semibold">
          Try it as one of the demo people
        </h2>
        <p className="mb-2 text-xs text-muted-foreground">
          Pick one to fill in the form, then sign in. Every password is <code>{DEMO_PASSWORD}</code>.
        </p>
        <ul className="grid gap-1.5">
          {DEMO_PEOPLE.map((p) => (
            <li key={p.email}>
              <button
                type="button"
                aria-pressed={email === p.email}
                onClick={() => {
                  setEmail(p.email);
                  setPassword(DEMO_PASSWORD);
                  setError(null);
                }}
                className={`flex w-full items-center gap-2 rounded-md border bg-background px-2 py-1.5 text-left transition-colors hover:border-primary/60 hover:bg-accent ${
                  email === p.email ? "border-primary ring-1 ring-primary" : ""
                }`}
              >
                <Avatar person={p} size="sm" tooltip={false} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{p.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{p.role}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <form
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError(null);
          const r = await signIn(email, password);
          setBusy(false);
          if (!r.ok) setError(r.error);
          else navigate(next, { replace: true });
        }}
      >
        <div className="flex flex-col gap-1">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" autoFocus required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" disabled={busy} className="mt-1">
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </AuthFrame>
  );
}
