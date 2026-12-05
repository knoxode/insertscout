import { db } from "../../db";
import { combinedFastaCache, genomeAssemblies } from "../../schema";
import { eq, and, or } from "drizzle-orm";
import type { StorageAPICombinedReferenceLookup } from "./types";

export async function findGenomeAssemblyById(id: string) {
  return db.query.genomeAssemblies.findFirst({
    where: eq(genomeAssemblies.id, id),
  });
}

export async function findCombinedReference(
  genomeAssemblyId: string,
  plasmidAssemblyId: string
) {
  const [result] = await db.select().from(combinedFastaCache).where(
    and(
      eq(combinedFastaCache.genomeAssemblyId, genomeAssemblyId),
      eq(combinedFastaCache.plasmidAssemblyId, plasmidAssemblyId),
      eq(combinedFastaCache.status, "READY")
    )
  );
  return result;
}

export async function findCombinedReferenceUserValidated(
  combinedAssemblyId: string,
  userId: string
): Promise<StorageAPICombinedReferenceLookup> {
  const [result] = await db
    .select({
      fastaPath: combinedFastaCache.fastaPath,
      ownerId: genomeAssemblies.ownerUserId,
      status: combinedFastaCache.status,
    })
    .from(combinedFastaCache)
    .innerJoin(genomeAssemblies, eq(genomeAssemblies.id, combinedFastaCache.genomeAssemblyId))
    .where(
      and(
        eq(combinedFastaCache.id, combinedAssemblyId),
        eq(combinedFastaCache.status, "READY")
      )
    )
    .limit(1);

  console.debug(
    `[DB - findCombinedReferenceUserValidated]: lookup id=${combinedAssemblyId} user=${userId}\n` +
    `result=${JSON.stringify(result, null, 2)}`
  );

  if (!result) {
    return {
      ok: false,
      reason: "NOT_FOUND",
      message: `[DB - findCombinedReferenceUserValidated]: No combined reference found for combinedAssemblyId: ${combinedAssemblyId}`,
    };
  }

  if (result.ownerId !== userId) {
    return {
      ok: false,
      reason: "UNAUTHORIZED",
      message: `[DB - findCombinedReferenceUserValidated]: ownership mismatch\nrequesting user id=${userId}, returned owner id=${result.ownerId}`,
    };
  }

  if (!result.fastaPath) {
    return {
      ok: false,
      reason: "NOT_FOUND",
      message: `[DB - findCombinedReferenceUserValidated]: Combined reference exists but fastaPath is missing`,
    };
  }

  return {
    ok: true,
    path: result.fastaPath,

  };
}

export async function findCombinedReferenceIndexUserValidated(
  combinedAssemblyId: string,
  userId: string
): Promise<StorageAPICombinedReferenceLookup> {
  const [result] = await db
    .select({
      faiPath: combinedFastaCache.fastaIndexPath,
      ownerId: genomeAssemblies.ownerUserId,
      status: combinedFastaCache.status,
    })
    .from(combinedFastaCache)
    .innerJoin(genomeAssemblies, eq(genomeAssemblies.id, combinedFastaCache.genomeAssemblyId))
    .where(
      and(
        eq(combinedFastaCache.id, combinedAssemblyId),
        eq(combinedFastaCache.status, "READY")
      )
    )
    .limit(1);

  console.debug(
    `[DB - findCombinedReferenceIndexUserValidated]: lookup id=${combinedAssemblyId} user=${userId}\n` +
    `result=${JSON.stringify(result, null, 2)}`
  );

  if (!result) {
    return {
      ok: false,
      reason: "NOT_FOUND",
      message: `[DB - findCombinedReferenceIndexUserValidated]: No combined reference found for combinedAssemblyId: ${combinedAssemblyId}`,
    };
  }

  if (result.ownerId !== userId) {
    return {
      ok: false,
      reason: "UNAUTHORIZED",
      message: `[DB - findCombinedReferenceIndexUserValidated]: ownership mismatch\nrequesting user id=${userId}, returned owner id=${result.ownerId}`,
    };
  }

  if (!result.faiPath) {
    return {
      ok: false,
      reason: "NOT_FOUND",
      message: `[DB - findCombinedReferenceIndexUserValidated]: Combined reference exists but fastaIndexPath is missing`,
    };
  }

  return {
    ok: true,
    path: result.faiPath,

  };
}

export async function findSimpleReference(
  genomeAssemblyId: string
) {
  const [result] = await db.select().from(genomeAssemblies).where(
    eq(genomeAssemblies.id, genomeAssemblyId)
  );
  return result;
}

/**
 * Resolve a stored reference path (FASTA or FAI) to an assembly the requesting
 * user is allowed to read. Global assemblies are readable by everyone; private
 * assemblies are only readable by their owner.
 */
export async function findReferenceAssemblyByPathUserValidated(
  storedPath: string,
  userId: string
) {
  const [result] = await db
    .select({
      id: genomeAssemblies.id,
      fastaPath: genomeAssemblies.fastaPath,
      indexPath: genomeAssemblies.indexPath,
      ownerUserId: genomeAssemblies.ownerUserId,
      scope: genomeAssemblies.scope,
    })
    .from(genomeAssemblies)
    .where(
      and(
        or(
          eq(genomeAssemblies.fastaPath, storedPath),
          eq(genomeAssemblies.indexPath, storedPath)
        ),
        or(
          eq(genomeAssemblies.ownerUserId, userId),
          eq(genomeAssemblies.scope, "GLOBAL")
        )
      )
    )
    .limit(1);

  return result;
}


export async function findSimpleReferenceUserValidated(
  genomeAssemblyId: string,
  userId: string
) {
  const [result] = await db.select().from(genomeAssemblies).where(
    and(

      eq(genomeAssemblies.id, genomeAssemblyId),
      or(
        eq(genomeAssemblies.ownerUserId, userId),
        eq(genomeAssemblies.scope, "GLOBAL")
      )
    )
  );
  return result;
}
