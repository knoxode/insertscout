import { db } from "@/lib/db";
import { projects, sampleUploads, jobs } from "@/db/schema";
import {
  eq,
  desc,
  ilike,
  and,
  countDistinct,
  max,
  sql,
  isNull
} from "drizzle-orm";

import type { ProjectSummary } from "@/lib/types/overview-page";

type PaginationOptions = {
  page?: number;
  pageSize?: number;
  search?: string;
  includeDeleted?: boolean;
};

export async function getUserProjects(
  userId: string,
  options?: PaginationOptions
) {
  const page = options?.page ?? 1;
  const pageSize = options?.pageSize ?? 25;
  const search = options?.search ?? null;
  const offset = (page - 1) * pageSize;


  const includeDeleted = options?.includeDeleted === true;

  const filters = [
    eq(projects.userId, userId),
    !includeDeleted ? isNull(projects.deletedAt) : undefined,
    search ? ilike(projects.name, `%${search}%`) : undefined,
  ].filter(Boolean);

  const whereClause = and(...filters);

  const latestJobs = db
    .select({
      projectId: jobs.projectId,
      status: jobs.status,
      startedAt: jobs.startedAt,
    })
    .from(jobs)
    .orderBy(jobs.projectId, desc(jobs.startedAt))
    .as("latest_jobs");

  const [rows, total] = await Promise.all([
    db
      .select({
        id: projects.id,
        name: projects.name,
        description: projects.description,
        createdAt: projects.createdAt,
        status: projects.status,

        sampleCount: countDistinct(sampleUploads.id),

        latestJobStartedAt: max(jobs.startedAt),

        latestJobStatus: sql<string | null>`
          (
            select ${jobs.status}
            from ${jobs}
            where ${jobs.projectId} = ${projects.id}
            order by ${jobs.startedAt} desc
            limit 1
          )
        `,
      })
      .from(projects)
      .leftJoin(sampleUploads, eq(sampleUploads.projectId, projects.id))
      .leftJoin(jobs, eq(jobs.projectId, projects.id))
      .where(whereClause)
      .groupBy(projects.id)
      .orderBy(desc(projects.createdAt))
      .limit(pageSize)
      .offset(offset),

    db
      .select({ count: sql<number>`count(*)` })
      .from(projects)
      .where(whereClause),
  ]);

  const mapped: ProjectSummary[] = rows.map((r) => {
    const latestStartedRaw = r.latestJobStartedAt;

    return {
      id: String(r.id),
      name: String(r.name),
      description: r.description ?? null,
      status: r.status,
      sampleCount: Number(r.sampleCount ?? 0),
      latestJobStatus: r.latestJobStatus ?? null,
      latestJobStartedAt:
        latestStartedRaw instanceof Date
          ? latestStartedRaw.toISOString()
          : latestStartedRaw
            ? String(latestStartedRaw)
            : null,
      createdAt:
        r.createdAt instanceof Date
          ? r.createdAt.toISOString()
          : String(r.createdAt),
    };
  });

  return {
    rows: mapped,
    totalCount: total[0].count,
    page,
    pageSize,
  };
}
