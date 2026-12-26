// Only allow redirects to pages inside our own site
export function safeRedirect(raw: string | null) {
  return raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
}
