// The box at the bottom of the chat: Enter sends, Shift+Enter starts a new line, an emoji
// picker, and a paperclip to attach one file.
import { lazy, Suspense, useRef, useState } from "react";
import { toast } from "sonner";
import { Paperclip, SendHorizontal, Smile, X } from "lucide-react";
import { useDb } from "@/lib/db";
import { errorText } from "@/lib/actions";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { uploadChatFile, MAX_CHAT_FILE } from "./upload";

// The picker is large; load it the first time someone opens it.
const EmojiPicker = lazy(() => import("emoji-picker-react"));

export function Composer({ projectId }: { projectId: string }) {
  const db = useDb();
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);

  async function send() {
    const body = text.trim();
    if ((!body && !file) || sending) return;
    setSending(true);
    try {
      if (file) {
        const r = await uploadChatFile(projectId, file, body);
        if (!r.ok) {
          toast.error(r.error);
          return;
        }
      } else {
        const r = await db.chat_lines.create({ project: projectId, body });
        if (!r.ok) {
          toast.error(errorText(r.error));
          return;
        }
      }
      setText("");
      setFile(null);
    } finally {
      setSending(false);
      area.current?.focus();
    }
  }

  function insertEmoji(emoji: string) {
    const el = area.current;
    const at = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? at;
    const next = text.slice(0, at) + emoji + text.slice(end);
    setText(next);
    setEmojiOpen(false);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(at + emoji.length, at + emoji.length);
    });
  }

  const rows = Math.min(6, Math.max(1, text.split("\n").length));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
      className="rounded-lg border bg-card shadow-xs focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20"
    >
      {file && (
        <div className="flex items-center gap-2 border-b px-3 py-1.5 text-sm">
          <Paperclip className="size-3.5 text-muted-foreground" />
          <span className="truncate">{file.name}</span>
          <button type="button" aria-label="Remove the file" onClick={() => setFile(null)} className="ml-auto rounded p-0.5 text-muted-foreground hover:bg-accent">
            <X className="size-3.5" />
          </button>
        </div>
      )}
      <div className="flex items-end gap-1 p-1.5">
        <textarea
          ref={area}
          value={text}
          rows={rows}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void send();
            }
          }}
          placeholder="Write a line… (Shift+Enter for a new line)"
          aria-label="Chat message"
          className="max-h-40 min-h-9 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm placeholder:text-muted-foreground focus:outline-none"
        />
        <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
          <PopoverTrigger asChild>
            <Button type="button" size="icon" variant="ghost" aria-label="Add an emoji" title="Emoji">
              <Smile />
            </Button>
          </PopoverTrigger>
          <PopoverContent side="top" align="end" className="w-auto p-0">
            <Suspense fallback={<p className="p-6 text-sm text-muted-foreground">Loading…</p>}>
              <EmojiPicker onEmojiClick={(e) => insertEmoji(e.emoji)} lazyLoadEmojis previewConfig={{ showPreview: false }} height={380} width={320} />
            </Suspense>
          </PopoverContent>
        </Popover>
        <input
          ref={picker}
          type="file"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            e.target.value = "";
            if (f && f.size > MAX_CHAT_FILE) {
              toast.error("Files in chat must be under 20 MB");
              return;
            }
            setFile(f);
            area.current?.focus();
          }}
        />
        <Button type="button" size="icon" variant="ghost" aria-label="Attach a file" title="Attach a file" onClick={() => picker.current?.click()}>
          <Paperclip />
        </Button>
        <Button type="submit" size="icon" aria-label="Send" title="Send" disabled={sending || (!text.trim() && !file)}>
          <SendHorizontal />
        </Button>
      </div>
    </form>
  );
}
