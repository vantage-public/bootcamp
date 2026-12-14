import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { useSession } from "@/lib/session";
import { paths } from "@/lib/paths";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { AuthFrame } from "./AuthFrame";

/**
 * Create an account (the `sign_up` action). Invitations waiting for the email are claimed;
 * `?invite=<token>` (from an invite link) claims that one too.
 */
export function SignUp() {
  const { me, signUp } = useSession();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const inviteToken = params.get("invite") ?? undefined;
  const next = params.get("next") || paths.home();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (me) return <Navigate to={next} replace />;

  return (
    <AuthFrame
      title="Create your account"
      subtitle={inviteToken ? "You were invited to a project. Make an account to join it." : "One account for every project you're in."}
      footer={
        <>
          Already have an account?{" "}
          <Link className="font-medium text-primary hover:underline" to={`${paths.signIn()}${params.toString() ? `?${params}` : ""}`}>
            Sign in
          </Link>
        </>
      }
    >
      <form
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError(null);
          const r = await signUp({ name, email, password, inviteToken });
          setBusy(false);
          if (!r.ok) setError(r.error);
          else navigate(paths.home(), { replace: true });
        }}
      >
        <div className="flex flex-col gap-1">
          <Label htmlFor="name">Your name</Label>
          <Input id="name" autoComplete="name" autoFocus required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
          <span className="text-xs text-muted-foreground">At least 8 characters.</span>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" disabled={busy} className="mt-1">
          {busy ? "Creating your account…" : "Create account"}
        </Button>
      </form>
    </AuthFrame>
  );
}
