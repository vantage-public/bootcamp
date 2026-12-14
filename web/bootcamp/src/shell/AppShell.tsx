import { Suspense } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { Loading } from "@/components/EmptyState";
import { useSession } from "@/lib/session";
import { paths } from "@/lib/paths";
import { TopBar } from "./TopBar";
import { BottomBar } from "./BottomBar";
import { ConnectionBanner } from "./ConnectionBanner";

/** Signed-in screens: top bar, the page, the bottom bar. Signed out → the sign-in screen. */
export function AppShell() {
  const { me } = useSession();
  const location = useLocation();
  if (!me) return <Navigate to={`${paths.signIn()}?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  return (
    <div className="min-h-screen pb-16">
      <TopBar />
      <ConnectionBanner />
      <main className="pt-2">
        {/* Screens load on first visit; the bars stay while one does. */}
        <Suspense fallback={<Loading className="pt-20" />}>
          <Outlet />
        </Suspense>
      </main>
      <BottomBar />
    </div>
  );
}
