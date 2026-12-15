import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { VantageProvider } from "@vantage-ui/client/react";
import { Toaster } from "sonner";
import "./index.css";
import { db } from "@/lib/db";
import { SessionProvider } from "@/lib/session";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ConnectionGate } from "./ConnectionGate";
import { App } from "./App";
import { SplashGate } from "./SplashGate";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* the About splash: on a browser session's first visit, over sign-in or the app */}
    <SplashGate />
    <VantageProvider db={db} fallback={<ConnectionGate />}>
      <ConnectionGate>
        <SessionProvider>
          <TooltipProvider delayDuration={300}>
            <BrowserRouter>
              <App />
            </BrowserRouter>
            <Toaster position="bottom-right" richColors closeButton />
          </TooltipProvider>
        </SessionProvider>
      </ConnectionGate>
    </VantageProvider>
  </StrictMode>,
);
