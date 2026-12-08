import { db } from "../../db";
import { genomeAssemblies } from "../../schema";
import { eq, or, and, count, ilike, isNull } from "drizzle-orm";

type PaginationOptions = {
  page?: number;
  pageSize?: number;
  search?: string;
};

export async function getTdnaAssemblies(
  userId: string,
  options?: PaginationOptions
) {
  const page = options?.page ?? 1;
  const pageSize = options?.pageSize ?? 25;
  const search = options?.search ?? null;

  const offset = (page - 1) * pageSize;

  const baseVisibility = and(
    eq(genomeAssemblies.kind, "TDNA"),
    isNull(genomeAssemblies.deletedAt),
    or(
      eq(genomeAssemblies.ownerUserId, userId),
      eq(genomeAssemblies.scope, "GLOBAL")
    )
  );

  const whereClause = search
    ? and(
      baseVisibility,
      or(
        ilike(genomeAssemblies.name, `%${search}%`),
        ilike(genomeAssemblies.species, `%${search}%`),
        ilike(genomeAssemblies.version, `%${search}%`)
      )
    )
    : baseVisibility;

  const [rows, [total = { count: 0 }]] = await Promise.all([
    db
      .select()
      .from(genomeAssemblies)
      .where(whereClause)
      .orderBy(genomeAssemblies.createdAt)
      .limit(pageSize)
      .offset(offset),

    db
      .select({ count: count() })
      .from(genomeAssemblies)
      .where(whereClause),
  ]);
  if (total.count === 0) {
    return {
      rows,
      totalCount: 0,
      page,
      pageSize,
    };
  }
  return {
    rows,
    totalCount: total.count,
    page,
    pageSize,
  };
}

