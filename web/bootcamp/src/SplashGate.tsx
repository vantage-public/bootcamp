import { Suspense, lazy, useEffect, useState } from "react";

// Decides whether the About splash shows: on a browser session's first visit (sessionStorage),
// before or after sign-in, and again from "About Bootcamp" in the avatar menu. The splash itself
// (Splash.tsx, splash.css, about.ts) is a separate chunk, loaded only when it opens.

const SEEN = "bootcamp.splash.seen";
const EVENT = "bootcamp:about";

const Splash = lazy(() => import("./Splash").then((m) => ({ default: m.Splash })));

export const openAbout = () => window.dispatchEvent(new Event(EVENT));

export function SplashGate() {
  const [open, setOpen] = useState(() => sessionStorage.getItem(SEEN) !== "1");
  useEffect(() => {
    const again = () => setOpen(true);
    window.addEventListener(EVENT, again);
    return () => window.removeEventListener(EVENT, again);
  }, []);
  if (!open) return null;
  return (
    <Suspense fallback={null}>
      <Splash
        onClose={() => {
          sessionStorage.setItem(SEEN, "1");
          setOpen(false);
        }}
      />
    </Suspense>
  );
}
