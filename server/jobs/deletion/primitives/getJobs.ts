import { db } from "@/lib/db";
import { jobs } from "@/db";
import { and, eq, isNull } from "drizzle-orm";

export type topNode =
  | "project"
  | "sample"

export async function getJobs(id: string, topNode: topNode) {
  if (topNode === "project") {

    const rows = await db
      .select({ id: jobs.id })
      .from(jobs)
      .where(
        and(
          eq(jobs.projectId, id),
          isNull(jobs.deletedAt)
        )
      )

    return rows.map(r => r.id);
  } else if (topNode === "sample") {

    const rows = await db
      .select({ id: jobs.id })
      .from(jobs)
      .where(
        and(
          eq(jobs.sampleUploadId, id),
          isNull(jobs.deletedAt)
        )
      )

    return rows.map(r => r.id);
  } else {
    throw new Error(`getJobs was called with unknown topNode: ${topNode}`)
  }
}
