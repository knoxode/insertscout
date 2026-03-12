import { db } from "@/lib/db";
import { projects, sampleUploads, jobs } from "@/db/schema";
import { eq, desc, sql } from "drizzle-orm";
import type { ProjectSummary } from "@/lib/types/overview-page";

/**
 * Get user's projects with sample counts and latest job info.
 * Optionally accepts limit/offset for pagination.
 */
export async function getUserProjects(
  userId: string,
  { limit = 50, offset = 0 } = {}
): Promise<ProjectSummary[]> {
  const rows = await db
    .select({
      id: projects.id,
      name: projects.name,
      description: projects.description,
      createdAt: projects.createdAt,
      status: projects.status,
      // correlated subquery for sample count
      sampleCount: sql`coalesce((select count(*) from ${sampleUploads} where ${sampleUploads.projectId} = ${projects.id}), 0)`,
      // latest job started_at (timestamp or null)
      latestJobStartedAt: sql`(
        select max(${jobs.startedAt})
        from ${jobs}
        where ${jobs.projectId} = ${projects.id}
      )`,
      // latest job status — pick the job whose started_at equals the max started_at for this project
      latestJobStatus: sql<string | null>`(
        select ${jobs.status}
        from ${jobs}
        where ${jobs.projectId} = ${projects.id}
          and ${jobs.startedAt} = (
            select max(${jobs.startedAt})
            from ${jobs}
            where ${jobs.projectId} = ${projects.id}
          )
        limit 1
      )`,
    })
    .from(projects)
    .where(eq(projects.userId, userId))
    .orderBy(desc(projects.createdAt))
    .limit(limit)
    .offset(offset);

  return rows.map((r) => {
    // Drizzle may return numeric/counts as string/BigInt depending on driver;
    // normalize everything to simple JS types here.
    const sampleCountRaw = (r as any).sampleCount;
    const latestStartedRaw = (r as any).latestJobStartedAt;

    let latestJobStartedAt: string | null = null;
    if (latestStartedRaw != null) {
      // latestStartedRaw will be a Date (or string) depending on driver — normalize to ISO
      latestJobStartedAt =
        latestStartedRaw instanceof Date
          ? latestStartedRaw.toISOString()
          : String(latestStartedRaw);
    }

    return {
      id: String(r.id),
      name: String(r.name),
      description: r.description ?? null,
      status: r.status,
      sampleCount: Number(sampleCountRaw ?? 0),
      latestJobStatus: (r as any).latestJobStatus ?? null,
      latestJobStartedAt,
      createdAt: (r.createdAt instanceof Date ? r.createdAt.toISOString() : String(r.createdAt)),
    } as ProjectSummary;
  });
}
