import { db } from "@insertscout/db";
import { genomeAnnotations } from "@insertscout/db/schema";
import { eq, or } from "drizzle-orm";

export async function getReferenceAnnotations(userId: string) {
  return db
    .select()
    .from(genomeAnnotations)
    .where(
      or(
        eq(genomeAnnotations.ownerUserId, userId),
        eq(genomeAnnotations.scope, "GLOBAL")
      )
    );
}
