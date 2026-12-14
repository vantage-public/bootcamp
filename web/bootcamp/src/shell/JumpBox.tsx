import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { Search } from "lucide-react";
import { paths } from "@/lib/paths";

/**
 * The jump/search box in the top bar. For now Enter opens /search?q=…; chunk 09 (search) owns
 * this file and the search page and can turn it into a live jump menu. Cmd/Ctrl+J focuses it.
 */
export function JumpBox() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        navigate(paths.search(q.trim()));
      }}
      className="relative w-[min(26rem,50vw)]"
    >
      <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        ref={ref}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Jump to a project or find anything…"
        aria-label="Jump or search"
        className="h-9 w-full rounded-md border bg-card pl-8 pr-14 text-sm shadow-xs placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20"
      />
      <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border bg-muted px-1.5 text-[10px] text-muted-foreground">⌘J</kbd>
    </form>
  );
}
