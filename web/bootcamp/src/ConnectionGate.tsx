import type { ReactNode } from "react";
import { useConnection } from "@vantage-ui/client/react";

/**
 * Waits for the first connection. A refused token is not an error here: SessionProvider
 * drops it and reconnects signed out. Only an outdated page stops the app.
 */
export function ConnectionGate({ children }: { children?: ReactNode }) {
  const { status, error } = useConnection();
  if (status === "protocol_mismatch") return <p role="alert" className="p-6">This page is out of date. Reload it. ({error})</p>;
  return children ?? <p className="p-6 text-sm text-muted-foreground">Connecting…</p>;
}
