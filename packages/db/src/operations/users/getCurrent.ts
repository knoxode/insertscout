import type { InferSelectModel } from "drizzle-orm";
import { eq } from "drizzle-orm";
import { user } from "@insertscout/db/schema";
import { db } from "@insertscout/db";

type DbUser = InferSelectModel<typeof user>;

export async function getCurrentUserDB(userId: string): Promise<DbUser> {
  const [u] = await db.select()
    .from(user)
    .where(eq(user.id, userId));

  if (!u) {
    throw new Error(`User doesn't exist in DB.`);
  }

  return {
    ...u,
    image: u.image ?? null,
  } as DbUser;
}


