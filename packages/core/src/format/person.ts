/**
 * First word of a display name, used in greetings and email salutations.
 */
export function firstName(
  name?: string | null,
  fallback = "there",
): string {
  const first = name?.trim().split(/\s+/)[0];
  return first && first.length > 0 ? first : fallback;
}
