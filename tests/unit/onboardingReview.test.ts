import { describe, expect, it } from "bun:test";

import { isOnboardingReview } from "../../apps/web/src/lib/onboarding/review";

describe("isOnboardingReview", () => {
  it("recognises the review query parameter", () => {
    expect(isOnboardingReview({ get: (key) => (key === "review" ? "1" : null) })).toBe(true);
  });

  it("does not treat other values as review mode", () => {
    expect(isOnboardingReview({ get: () => "true" })).toBe(false);
    expect(isOnboardingReview({ get: () => "0" })).toBe(false);
    expect(isOnboardingReview({ get: () => null })).toBe(false);
  });
});
