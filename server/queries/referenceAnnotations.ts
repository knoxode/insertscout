import { db } from "@/lib/db";
import { genomeAnnotations } from "@/db/schema";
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
