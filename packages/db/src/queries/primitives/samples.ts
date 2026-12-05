import { db } from "../../db";
import { sampleUploads } from "../../schema";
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

export async function findSampleUploadOwnedByUser(
  sampleId: string,
  userId: string
) {
  return db.query.sampleUploads.findFirst({
    where: (table, { and, eq }) =>
      and(eq(table.id, sampleId), eq(table.userId, userId)),
  });
}

