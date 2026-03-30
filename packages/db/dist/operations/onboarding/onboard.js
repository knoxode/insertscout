import { db } from "../../db";
import { user } from "../../schema";
import { eq } from "drizzle-orm";
export async function markOnboardingCompleted(userId) {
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
