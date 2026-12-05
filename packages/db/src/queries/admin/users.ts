import { desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "../../db";
import { jobs, projects, user } from "../../schema";

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  role: string;
  roles: string[];
  createdAt: Date;
  projectCount: number;
  jobCount: number;
};

type AdminUsersOptions = {
  page?: number;
  pageSize?: number;
  search?: string;
};

export async function getAdminUsers({
  page = 1,
  pageSize = 25,
  search = "",
}: AdminUsersOptions = {}) {
  const offset = (page - 1) * pageSize;
  const filters = search
    ? or(ilike(user.name, `%${search}%`), ilike(user.email, `%${search}%`))
    : undefined;

  const [rows, total] = await Promise.all([
    db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        roles: user.roles,
        createdAt: user.createdAt,
        projectCount: sql<number>`count(distinct ${projects.id})`,
        jobCount: sql<number>`count(distinct ${jobs.id})`,
      })
      .from(user)
      .leftJoin(projects, eq(projects.userId, user.id))
      .leftJoin(jobs, eq(jobs.projectId, projects.id))
      .where(filters)
      .groupBy(user.id)
      .orderBy(desc(user.createdAt))
      .limit(pageSize)
      .offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(user).where(filters),
  ]);

  return {
    rows: rows.map((row) => ({
      ...row,
      projectCount: Number(row.projectCount),
      jobCount: Number(row.jobCount),
    })),
    totalCount: Number(total[0]?.count ?? 0),
    page,
    pageSize,
  };
}
