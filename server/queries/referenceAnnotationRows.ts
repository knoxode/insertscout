import { db } from "@/lib/db";
import { genomeAnnotations, genomeAssemblies } from "@/db/schema";
import { eq, or, ne } from "drizzle-orm";

export async function getReferenceAnnotationRows(userId: string) {
  return db
    .select({
      // annotation fields
      id: genomeAnnotations.id,
      name: genomeAnnotations.name,
      version: genomeAnnotations.version,
      format: genomeAnnotations.format,
      provenance: genomeAnnotations.provenance,
      createdAt: genomeAnnotations.createdAt,

      // assembly fields
      assemblyId: genomeAssemblies.id,
      assemblyName: genomeAssemblies.name,
      assemblyVersion: genomeAssemblies.version,
    })
    .from(genomeAnnotations)
    .leftJoin(
      genomeAssemblies,
      eq(genomeAnnotations.assemblyId, genomeAssemblies.id)
    )
    .where(
      or(
        eq(genomeAnnotations.ownerUserId, userId),
        ne(genomeAnnotations.scope, "PRIVATE")
      )
    )
    .orderBy(genomeAnnotations.createdAt);
}

export type GenomeAnnotationRow =
  Awaited<ReturnType<typeof getReferenceAnnotationRows>>[number];
