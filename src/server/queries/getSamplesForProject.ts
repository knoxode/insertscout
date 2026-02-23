import { db } from "@/src/lib/db";
import { sampleUploads } from "@/src/db/schema";
import { and, eq, isNull, desc } from "drizzle-orm";

export default async function getSamplesForProject(
  projectId: string,
  userId: string
) {
  return await db
    .select()
    .from(sampleUploads)
    .where(
      and(
        eq(sampleUploads.projectId, projectId),
        eq(sampleUploads.userId, userId),
        isNull(sampleUploads.deletedAt)
      )
    )
    .orderBy(desc(sampleUploads.createdAt));
}
