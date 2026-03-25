import { db } from "../../db";
import { genomeAssemblies } from "../../schema";
import { eq, or, ne, count, ilike, and } from "drizzle-orm";

type PaginationOptions = {
  page?: number;
  pageSize?: number;
  search?: string;
};

export async function getReferenceGenomesPaginated(
  userId: string,
  options?: PaginationOptions
) {
  const page = options?.page ?? 1;
  const pageSize = options?.pageSize ?? 25;
  const search = options?.search ?? null;

  const offset = (page - 1) * pageSize;

  const whereClause = search
    ? and(
      or(
        eq(genomeAssemblies.ownerUserId, userId),
        ne(genomeAssemblies.scope, "PRIVATE")
      ),
      or(
        ilike(genomeAssemblies.name, `%${search}%`),
        ilike(genomeAssemblies.species, `%${search}%`),
        ilike(genomeAssemblies.version, `%${search}%`)
      )
    )
    : or(
      eq(genomeAssemblies.ownerUserId, userId),
      ne(genomeAssemblies.scope, "PRIVATE")
    );

  const [rows, total] = await Promise.all([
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

  if (!total[0]) {
    throw new Error(`[DB - getReferenceGenomes] failed. No totalCount. Likely due to db failure.`);
  }

  return {
    rows,
    totalCount: total[0].count,
    page,
    pageSize,
  };
}

