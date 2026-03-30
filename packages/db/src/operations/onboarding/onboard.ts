import { db } from "../../db";
import { user } from "../../schema";
import { eq } from "drizzle-orm";

export async function checkOnboarding(userId: string): Promise<boolean> {
  const [result] = await db
    .select({
      onboardingCompleted: user.onboardingCompleted,
    })
    .from(user)
    .where(eq(user.id, userId));

  return result?.onboardingCompleted ?? false;
}

export async function markOnboardingCompleted(userId: string) {
  const [result] = await db
    .update(user)
    .set({
      onboardingCompleted: true,
    })
    .where(eq(user.id, userId))
    .returning({
      id: user.id,
      onboardingCompleted: user.onboardingCompleted,
    });

  if (!result) {
    throw new Error("Failed to update onboarding status");
  }

  return result;
}
