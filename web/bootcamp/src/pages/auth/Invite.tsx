import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useSession } from "@/lib/session";
import { paths } from "@/lib/paths";
import { Button } from "@/components/ui/button";
import { AuthFrame } from "./AuthFrame";

/**
 * /invite/:token. Signed in: accept it (accept_invitation) and open the project.
 * Signed out: sign up with the token, or sign in and come back here.
 */
export function Invite() {
  const { token = "" } = useParams();
  const { me, acceptInvitation } = useSession();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const tried = useRef(false);

  useEffect(() => {
    if (!me || tried.current) return;
    tried.current = true;
    void acceptInvitation(token).then((r) => {
      if (r.ok) navigate(paths.project(r.value), { replace: true });
      else setError(r.error);
    });
  }, [me, token, acceptInvitation, navigate]);

  if (me) {
    return (
      <AuthFrame title={error ? "This invitation can't be used" : "Joining the project…"}>
        {error ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
            <Button asChild variant="outline">
              <Link to={paths.home()}>Go to your projects</Link>
            </Button>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">One moment.</p>
        )}
      </AuthFrame>
    );
  }

  const back = encodeURIComponent(paths.invite(token));
  return (
    <AuthFrame title="You're invited" subtitle="Someone added you to a project on Bootcamp. Create an account to join, or sign in if you already have one.">
      <div className="flex flex-col gap-2">
        <Button asChild>
          <Link to={`${paths.signUp()}?invite=${encodeURIComponent(token)}`}>Create an account and join</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to={`${paths.signIn()}?next=${back}`}>I already have an account</Link>
        </Button>
      </div>
    </AuthFrame>
  );
}
