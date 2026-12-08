import { eq } from "drizzle-orm";
import { db } from "../../db";
import { user } from "../../schema";

export type AccountSettingsPatch = {
  name?: string;
  emailPreference?: "in" | "out";
};

export async function updateAccountSettings(
  userId: string,
  patch: AccountSettingsPatch
) {
  const values: Partial<typeof user.$inferInsert> = {};

  if (patch.name !== undefined) values.name = patch.name;
  if (patch.emailPreference !== undefined) {
    values.userEmailPreference = patch.emailPreference;
  }

  if (Object.keys(values).length === 0) return null;

  const [row] = await db
    .update(user)
    .set(values)
    .where(eq(user.id, userId))
    .returning({
      id: user.id,
      name: user.name,
      emailPreference: user.userEmailPreference,
    });

  return row ?? null;
}
