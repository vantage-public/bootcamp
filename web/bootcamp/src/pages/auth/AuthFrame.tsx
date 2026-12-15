import type { ReactNode } from "react";
import { Wordmark } from "@/shell/Wordmark";
import { openAbout } from "@/SplashGate";

/** The centred card the sign-in, sign-up and invite screens share. */
export function AuthFrame({ title, subtitle, children, footer }: { title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-start bg-background px-4 pt-[12vh]">
      <Wordmark size="lg" className="mb-6" />
      <div className="w-full max-w-sm rounded-lg border bg-card p-6 shadow-sm">
        <h1 className="text-lg font-semibold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
        <div className="mt-5">{children}</div>
      </div>
      {footer && <div className="mt-4 text-sm text-muted-foreground">{footer}</div>}
      <button type="button" onClick={openAbout} className="mt-6 text-xs text-muted-foreground hover:text-foreground hover:underline">
        About Bootcamp
      </button>
    </div>
  );
}
