export function sanitizeSegment(s: string) {
  return String(s ?? "")
    .replace(/[^a-zA-Z0-9-_\.]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 200);
}
