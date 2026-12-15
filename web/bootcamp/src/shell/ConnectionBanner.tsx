import { useConnection } from "@vantage-ui/client/react";

/** A thin note while the socket reconnects, or when the page is out of date. */
export function ConnectionBanner() {
  const { status, error } = useConnection();
  if (status === "closed") return <div className="bg-amber-100 py-1 text-center text-xs text-amber-900">Reconnecting… changes will be sent when the connection is back.</div>;
  if (status === "protocol_mismatch") return <div className="bg-red-100 py-1 text-center text-xs text-red-900">This page is out of date. Reload it. ({error})</div>;
  return null;
}
