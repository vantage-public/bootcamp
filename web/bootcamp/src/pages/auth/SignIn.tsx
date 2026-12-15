import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { useSession } from "@/lib/session";
import { paths } from "@/lib/paths";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { AuthFrame } from "./AuthFrame";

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
