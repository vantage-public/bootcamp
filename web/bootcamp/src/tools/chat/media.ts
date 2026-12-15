// Files on chat lines are served by the API's media route /media/chat/<line id>. The session
// cookie it needs comes from ensureMediaCookie() in lib/mediaCookie.ts.

export const CHAT_MEDIA = "/media/chat/";

export function chatFileUrl(lineId: string): string {
  return CHAT_MEDIA + lineId;
}

export function isImage(contentType: string | null | undefined): boolean {
  return !!contentType && /^image\/(png|jpe?g|gif|webp|avif|svg\+xml)$/i.test(contentType);
}
