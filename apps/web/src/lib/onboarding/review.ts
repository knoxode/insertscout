/**
 * Review mode replays the onboarding slides without marking onboarding as
 * complete or resetting an existing completion. Kept pure so the URL contract
 * can be tested without a Next.js router.
 */
export function isOnboardingReview(params: {
  get(name: string): string | null;
}): boolean {
  return params.get("review") === "1";
}
