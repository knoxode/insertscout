import { db } from "@/src/lib/db";
import { genomeAssemblies } from "@/src/db/schema";
import { eq, or, ne } from "drizzle-orm";

export async function getReferenceGenomes(userId: string) {
  return db
    .select()
    .from(genomeAssemblies)
    .where(
      or(
        eq(genomeAssemblies.ownerUserId, userId),
        ne(genomeAssemblies.scope, "PRIVATE")
      )
    )
    .orderBy(genomeAssemblies.createdAt);
}
