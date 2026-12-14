import { useEffect } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import { Bold, Italic, Strikethrough, List, ListOrdered, Quote, Link2, Heading2, Code } from "lucide-react";
import { cn } from "@/lib/utils";

interface EditorProps {
  /** HTML. */
  value: string;
  onChange(html: string): void;
  placeholder?: string;
  autoFocus?: boolean;
  className?: string;
  /** Cmd/Ctrl+Enter. */
  onSubmit?(): void;
}

/** Rich text input (TipTap), stored as HTML. The server cleans the HTML on save. */
export function RichTextEditor({ value, onChange, placeholder = "Write something…", autoFocus, className, onSubmit }: EditorProps) {
  const editor = useEditor({
    extensions: [StarterKit, Link.configure({ openOnClick: false, autolink: true }), Placeholder.configure({ placeholder })],
    content: value,
    autofocus: autoFocus ? "end" : false,
    editorProps: {
      attributes: { class: "rich-text px-3 py-2 text-sm" },
      handleKeyDown: (_view, event) => {
        if (onSubmit && event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
          onSubmit();
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? "" : editor.getHTML()),
  });

  // An outside reset (after saving a comment) clears the editor.
  useEffect(() => {
    if (editor && value === "" && !editor.isEmpty) editor.commands.clearContent();
  }, [editor, value]);

  return (
    <div className={cn("rounded-md border bg-card shadow-xs focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20", className)}>
      {editor && <Toolbar editor={editor} />}
      <EditorContent editor={editor} />
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const btn = (active: boolean, onClick: () => void, Icon: typeof Bold, label: string) => (
    <button
      type="button"
      title={label}
      aria-label={label}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn("rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground", active && "bg-accent text-foreground")}
    >
      <Icon className="size-3.5" />
    </button>
  );
  return (
    <div className="flex flex-wrap items-center gap-0.5 border-b px-1.5 py-1">
      {btn(editor.isActive("bold"), () => editor.chain().focus().toggleBold().run(), Bold, "Bold")}
      {btn(editor.isActive("italic"), () => editor.chain().focus().toggleItalic().run(), Italic, "Italic")}
      {btn(editor.isActive("strike"), () => editor.chain().focus().toggleStrike().run(), Strikethrough, "Strikethrough")}
      {btn(editor.isActive("heading", { level: 2 }), () => editor.chain().focus().toggleHeading({ level: 2 }).run(), Heading2, "Heading")}
      <span className="mx-1 h-4 w-px bg-border" />
      {btn(editor.isActive("bulletList"), () => editor.chain().focus().toggleBulletList().run(), List, "Bulleted list")}
      {btn(editor.isActive("orderedList"), () => editor.chain().focus().toggleOrderedList().run(), ListOrdered, "Numbered list")}
      {btn(editor.isActive("blockquote"), () => editor.chain().focus().toggleBlockquote().run(), Quote, "Quote")}
      {btn(editor.isActive("code"), () => editor.chain().focus().toggleCode().run(), Code, "Code")}
      {btn(editor.isActive("link"), () => {
        if (editor.isActive("link")) {
          editor.chain().focus().unsetLink().run();
          return;
        }
        const url = window.prompt("Link to");
        if (url) editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
      }, Link2, "Link")}
    </div>
  );
}
