import { db } from "../../db";
import { jobs, sampleUploads, projects } from "../../schema";

import { ilike, isNull, and, eq, countDistinct, desc, sql, max } from "drizzle-orm";

type GetUserProjectsOptions = {
  page?: number;
  pageSize?: number;
  search?: string;
  includeDeleted?: boolean;
};

export async function getUserProjectsRaw(
  userId: string,
  options?: GetUserProjectsOptions
) {
  const page = options?.page ?? 1;
  const pageSize = options?.pageSize ?? 25;
  const search = options?.search ?? null;
  const offset = (page - 1) * pageSize;

  const includeDeleted = options?.includeDeleted === true;

  const filters = [
    eq(projects.userId, userId),
    !includeDeleted ? and(isNull(projects.deletedAt), isNull(projects.deletionRequestedAt)) : undefined,
    search ? ilike(projects.name, `%${search}%`) : undefined,
  ].filter(Boolean);

  const whereClause = and(...filters);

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

  return {
    rows,
    totalCount: Number(total[0]?.count ?? 0),
    page,
    pageSize,
  };
}

