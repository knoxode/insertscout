import { db } from "../../db";
import { genomeAnnotations, genomeAssemblies } from "../../schema";
import { eq, or, ne, and, ilike, count, isNull } from "drizzle-orm";

type PaginationOptions = {
  page?: number;
  pageSize?: number;
  search?: string;
};

export type GenomeAnnotationRow =
  Awaited<ReturnType<typeof getReferenceAnnotationRows>>["rows"][number];

export async function getReferenceAnnotationRows(
  userId: string,
  options?: PaginationOptions
) {
  const page = options?.page ?? 1;
  const pageSize = options?.pageSize ?? 25;
  const search = options?.search?.trim() || null;

  const offset = (page - 1) * pageSize;

  const visibilityRule = and(
    isNull(genomeAnnotations.deletedAt),
    isNull(genomeAssemblies.deletedAt),
    or(
      eq(genomeAnnotations.ownerUserId, userId),
      ne(genomeAnnotations.scope, "PRIVATE")
    )
  );

  const searchRule = search
    ? or(
      ilike(genomeAnnotations.name, `%${search}%`),
      ilike(genomeAnnotations.version, `%${search}%`),
      ilike(genomeAssemblies.name, `%${search}%`)
    )
    : undefined;

  const whereClause = search
    ? and(visibilityRule, searchRule)
    : visibilityRule;

  const [rows, total] = await Promise.all([
    db
      .select({
        id: genomeAnnotations.id,
        name: genomeAnnotations.name,
        version: genomeAnnotations.version,
        format: genomeAnnotations.format,
        provenance: genomeAnnotations.provenance,
        ownerUserId: genomeAnnotations.ownerUserId,
        createdAt: genomeAnnotations.createdAt,

        assemblyId: genomeAssemblies.id,
        assemblyName: genomeAssemblies.name,
        assemblyVersion: genomeAssemblies.version,
      })
      .from(genomeAnnotations)
      .leftJoin(
        genomeAssemblies,
        eq(genomeAnnotations.assemblyId, genomeAssemblies.id)
      )
      .where(whereClause)
      .orderBy(genomeAnnotations.createdAt)
      .limit(pageSize)
      .offset(offset),

    db
      .select({ count: count() })
      .from(genomeAnnotations)
      .leftJoin(
        genomeAssemblies,
        eq(genomeAnnotations.assemblyId, genomeAssemblies.id)
      )
      .where(whereClause),
  ]);

  if (!total[0]) {
    throw new Error(`DB - getReferenceAnnotationRows failed:`)
  }

  return {
    rows,
    totalCount: total[0].count,
    page,
    pageSize,
  };
}
