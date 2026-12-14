import { useState } from "react";
import { Check, Copy, UserPlus } from "lucide-react";
import { runAction, type ActionResults } from "@/lib/actions";
import { inviteLink } from "@/lib/paths";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

type Result = ActionResults["invite_person"];

const RESULT_TEXT: Record<Result["result"], string> = {
  member_added: "They already have an account, so they're in the project now.",
  already_member: "They're already in this project.",
  invited: "Invitation ready. They join when they sign up with this email, or when they open the link below.",
  already_invited: "They were invited before and haven't joined yet. Here's the same link again.",
};

/** "Invite people": email + member/client, through the invite_person action; shows the link to copy. */
export function InviteDialog({ projectId, projectName }: { projectId: string; projectName: string | null | undefined }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"member" | "client">("member");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(Result & { email: string }) | null>(null);
  const [copied, setCopied] = useState(false);

  function reset() {
    setEmail("");
    setError(null);
    setResult(null);
    setCopied(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <UserPlus /> Invite people
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite people to {projectName ?? "this project"}</DialogTitle>
          <DialogDescription>Teammates see everything. Clients see only what's marked visible to clients.</DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError(null);
            setCopied(false);
            const r = await runAction("invite_person", { project: projectId, email, role });
            setBusy(false);
            if (!r.ok) setError(r.error);
            else setResult({ ...r.value, email: email.trim().toLowerCase() });
          }}
        >
          <div className="flex flex-col gap-1">
            <Label htmlFor="invite-email">Email address</Label>
            <Input id="invite-email" type="email" autoFocus required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
          </div>
          <div className="flex gap-2" role="radiogroup" aria-label="Role">
            {(["member", "client"] as const).map((r) => (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={role === r}
                onClick={() => setRole(r)}
                className={cn("flex-1 rounded-md border px-3 py-2 text-left text-sm", role === r ? "border-primary bg-accent" : "hover:bg-accent/50")}
              >
                <div className="font-medium">{r === "member" ? "Team member" : "Client"}</div>
                <div className="text-xs text-muted-foreground">{r === "member" ? "Sees and does everything" : "Sees client-visible items only"}</div>
              </button>
            ))}
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          {result && (
            <div className="rounded-md border bg-muted/50 p-3 text-sm" role="status">
              <p>
                <span className="font-medium">{result.email}</span>: {RESULT_TEXT[result.result]}
              </p>
              {result.token && (
                <div className="mt-2 flex gap-1.5">
                  <Input readOnly value={inviteLink(result.token)} className="h-7 font-mono text-xs" onFocus={(e) => e.currentTarget.select()} aria-label="Invite link" />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await navigator.clipboard.writeText(inviteLink(result.token!));
                      setCopied(true);
                    }}
                  >
                    {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy"}
                  </Button>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Done
            </Button>
            <Button type="submit" disabled={busy || !email.trim()}>
              {busy ? "Inviting…" : result ? "Invite another" : "Send invitation"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
