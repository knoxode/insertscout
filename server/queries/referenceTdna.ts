import { db } from "@/lib/db";
import { genomeAssemblies } from "@/db/schema";
import { eq, or, and } from "drizzle-orm";

export async function getTdnaAssemblies(userId: string) {
  return db
    .select()
    .from(genomeAssemblies)
    .where(
      and(
        eq(genomeAssemblies.kind, "TDNA"),
        or(
          eq(genomeAssemblies.ownerUserId, userId),
          eq(genomeAssemblies.scope, "GLOBAL")
        )
      )
    );
}
