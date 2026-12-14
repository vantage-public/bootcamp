// The one API client for the page. It connects to /v1/ws on the page's own origin (no URL)
// and sends the stored session token in `hello` on every connect.
import { createVantage } from "@vantage-ui/client";
import { useVantage } from "@vantage-ui/client/react";
import { schema, type Schema } from "@/vantage.gen";

export const TOKEN_KEY = "bootcamp.token";

export const db = createVantage<Schema>({
  schema,
  token: () => localStorage.getItem(TOKEN_KEY) ?? undefined,
});

export type Db = typeof db;

/** The typed client inside components. */
export const useDb = () => useVantage<Schema>();
