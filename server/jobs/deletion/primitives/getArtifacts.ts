import { artifacts } from "@/db";
import { db } from "@/lib/db";
import { eq, isNull, and } from "drizzle-orm";

export default async function getArtifactRowsForJobRun(jobRunId: string) {
  const rows = await db
    .select({ id: artifacts.id })
    .from(artifacts)
    .where(
      and(
        eq(artifacts.jobRunId, jobRunId),
        isNull(artifacts.deletedAt)
      )
    )
  return rows.map(r => r.id);
}
