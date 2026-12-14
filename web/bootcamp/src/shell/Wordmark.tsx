import { cn } from "@/lib/utils";

/** Bootcamp's own mark: a tent-and-peak glyph and the name. */
export function Wordmark({ className, size = "md" }: { className?: string; size?: "md" | "lg" }) {
  const box = size === "lg" ? "size-9" : "size-7";
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <svg viewBox="0 0 32 32" className={box} aria-hidden>
        <rect width="32" height="32" rx="8" fill="var(--primary)" />
        <path d="M7 23 L13.5 11 L18 18.5 L20.5 15 L25 23 Z" fill="#f4efe6" />
      </svg>
      <span className={cn("font-bold tracking-tight", size === "lg" ? "text-2xl" : "text-lg")}>Bootcamp</span>
    </span>
  );
}
