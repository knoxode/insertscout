import { db } from "../../db";
import { genomeAnnotations } from "../../schema";
import { eq, or } from "drizzle-orm";

export async function findAnnotationsNeedingIndexing() {
  return db.query.genomeAnnotations.findMany({
    where: or(
      eq(genomeAnnotations.indexStatus, "PENDING"),
      eq(genomeAnnotations.indexStatus, "FAILED")
    ),
  });
}
