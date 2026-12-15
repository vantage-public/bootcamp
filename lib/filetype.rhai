// The content type a stored file keeps (upload.content_type, chat_line.content_type).
//
// The media routes send this type with files they answer as downloads, so a type the browser
// could run (text/html, image/svg+xml, application/xhtml+xml, anything XML or script) is never
// stored: only the allowlist below is kept, everything else becomes application/octet-stream.
// Used by start_upload, move_from_basecamp and chat uploads.
//
//   import "filetype" as filetype;
//   let ct = filetype::safe_content_type(args.content_type);

fn safe_content_type(ct) {
  if ct == () { return "application/octet-stream"; }
  let t = `${ct}`.to_lower();
  // Drop parameters ("text/plain; charset=utf-8" → "text/plain").
  let i = t.index_of(";");
  if i >= 0 { t = t.sub_string(0, i); }
  t.trim();
  let safe = ["image/png", "image/jpeg", "image/gif", "image/webp", "image/avif", "application/pdf",
    "text/plain", "video/mp4", "audio/mpeg"];
  if safe.contains(t) { t } else { "application/octet-stream" }
}
