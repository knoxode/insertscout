import { db } from "../../db";
import { combinedFastaCache, genomeAssemblies, projects } from "../../schema";
import { eq, and, or } from "drizzle-orm";
export async function findGenomeAssemblyById(id) {
    return db.query.genomeAssemblies.findFirst({
        where: eq(genomeAssemblies.id, id),
    });
}
export async function findCombinedReference(genomeAssemblyId, plasmidAssemblyId) {
    const [result] = await db.select().from(combinedFastaCache).where(and(eq(combinedFastaCache.genomeAssemblyId, genomeAssemblyId), eq(combinedFastaCache.plasmidAssemblyId, plasmidAssemblyId), eq(combinedFastaCache.status, "READY")));
    return result;
}
export async function findCombinedReferenceUserValidated(combinedAssemblyId, userId) {
    const [result] = await db
        .select({
        fastaPath: combinedFastaCache.fastaPath,
        ownerId: genomeAssemblies.ownerUserId,
        status: combinedFastaCache.status,
    })
        .from(combinedFastaCache)
        .innerJoin(genomeAssemblies, eq(genomeAssemblies.kind, "TDNA"))
        .innerJoin(projects, eq(projects.genomeAssemblyId, combinedFastaCache.genomeAssemblyId))
        .where(and(eq(combinedFastaCache.id, combinedAssemblyId), eq(combinedFastaCache.status, "READY")))
        .limit(1);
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
            message: `[DB - findCombinedReferenceUserValidated]: ${userId} does not match owner`,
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
export async function findCombinedReferenceIndexUserValidated(combinedAssemblyId, userId) {
    const [result] = await db
        .select({
        faiPath: combinedFastaCache.fastaIndexPath,
        ownerId: genomeAssemblies.ownerUserId,
        status: combinedFastaCache.status,
    })
        .from(combinedFastaCache)
        .innerJoin(genomeAssemblies, eq(genomeAssemblies.kind, "TDNA"))
        .innerJoin(projects, eq(projects.genomeAssemblyId, combinedFastaCache.genomeAssemblyId))
        .where(and(eq(combinedFastaCache.id, combinedAssemblyId), eq(combinedFastaCache.status, "READY")))
        .limit(1);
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
            message: `[DB - findCombinedReferenceUserValidated]: ${userId} does not match owner`,
        };
    }
    if (!result.faiPath) {
        return {
            ok: false,
            reason: "NOT_FOUND",
            message: `[DB - findCombinedReferenceUserValidated]: Combined reference exists but fastaPath is missing`,
        };
    }
    return {
        ok: true,
        path: result.faiPath,
    };
}
export async function findSimpleReference(genomeAssemblyId) {
    const [result] = await db.select().from(genomeAssemblies).where(eq(genomeAssemblies.id, genomeAssemblyId));
    return result;
}
export async function findSimpleReferenceUserValidated(genomeAssemblyId, userId) {
    const [result] = await db.select().from(genomeAssemblies).where(and(eq(genomeAssemblies.id, genomeAssemblyId), or(eq(genomeAssemblies.ownerUserId, userId), eq(genomeAssemblies.scope, "GLOBAL"))));
    return result;
}
