import DOMPurify from "dompurify";
import { cn } from "@/lib/utils";

/** Shows stored HTML. Cleaned again here as a second guard (the server already sanitises on save). */
export function RichTextView({ html, className }: { html: string | null | undefined; className?: string }) {
  if (!html) return null;
  const clean = DOMPurify.sanitize(html, { USE_PROFILES: { html: true } });
  return <div className={cn("rich-text text-sm", className)} dangerouslySetInnerHTML={{ __html: clean }} />;
}
