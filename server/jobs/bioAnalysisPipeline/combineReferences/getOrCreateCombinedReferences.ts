import { combinedFastaCache, genomeAssemblies } from "@/db";
import { db } from "@/lib/db";
import { createHash } from "crypto";
import { eq, InferSelectModel } from "drizzle-orm";
import BuildCombinedReference from "./buildCombinedReference";
import storageProvider from "@/lib/storage";

// --------------------------------------------------
// Deterministic ID
// --------------------------------------------------

function combinedRefId(genomeId: string, plasmidId: string) {
  return createHash("sha256")
    .update(`${genomeId}:${plasmidId}`)
    .digest("hex")
    .slice(0, 32);
}

// --------------------------------------------------
// Wait helper (handles concurrency safely)
// --------------------------------------------------

async function waitForCombinedReferenceReady(id: string) {
  const MAX_ATTEMPTS = 30; // 30s
  const INTERVAL_MS = 1000;

  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    const row = await db.query.combinedFastaCache.findFirst({
      where: eq(combinedFastaCache.id, id),
    });

    if (!row) {
      throw new Error(`Combined reference ${id} disappeared`);
    }

    if (row.status === "READY") {
      return row;
    }

    if (row.status === "FAILED") {
      throw new Error(`Combined reference ${id} failed to build`);
    }

    // BUILDING → wait
    await new Promise((r) => setTimeout(r, INTERVAL_MS));
  }

  throw new Error(`Timeout waiting for combined reference ${id}`);
}

// --------------------------------------------------
// Main function
// --------------------------------------------------

export default async function getOrCreateCombinedReference({
  genomeAssemblyDB,
  tdnaAssemblyDB,
  genomeFastaPath,
  plasmidAssemblyPath,
  workspacePath
}: {
  genomeAssemblyDB: InferSelectModel<typeof genomeAssemblies>;
  tdnaAssemblyDB: InferSelectModel<typeof genomeAssemblies>;
  genomeFastaPath: string;
  plasmidAssemblyPath: string;
  workspacePath: string;
}) {

  const id = combinedRefId(genomeAssemblyDB.id, tdnaAssemblyDB.id);
  if (!genomeAssemblyDB.ownerUserId) {
    throw new Error(
      `[getOrCreateCombinedReference Function Call] Genome assembly ${genomeAssemblyDB.id} has no ownerUserId (required for combined reference)`
    );
  }

  const userId = genomeAssemblyDB.ownerUserId;

  // --------------------------------------------------
  // 1️⃣ Try to claim build
  // --------------------------------------------------

  try {
    await db.insert(combinedFastaCache).values({
      id,
      genomeAssemblyId: genomeAssemblyDB.id,
      plasmidAssemblyId: tdnaAssemblyDB.id,
      checksum: id,

      fastaPath: "",
      fastaIndexPath: "",

      cassetteLength: 0,
      originalPlasmidLength: 0,
      backboneStart: 0,
      plasmidRotationOffset: 0,

      status: "BUILDING"
    });

  } catch (err) {
    // --------------------------------------------------
    // Someone else already claimed it
    // --------------------------------------------------

    const existing = await db.query.combinedFastaCache.findFirst({
      where: eq(combinedFastaCache.id, id)
    });

    if (!existing) throw err;

    if (existing.status === "READY") {
      // materialize stored path to a local file and return the local path
      try {
        const localPath = await storageProvider.materializeToLocalPath(existing.fastaPath);
        return {

          ...existing,
          combinedReferencePath: localPath, // <- ALWAYS local path for callers
          storedFastaPath: existing.fastaPath,
          fastaIndexPath: existing.fastaIndexPath,
        };
      } catch (matErr) {
        // If materialization fails, bubble up a clear error
        throw new Error(
          `Failed to materialize combined reference ${id} from storage (${existing.fastaPath}): ${(matErr as Error).message}`
        );
      }
    }

    // BUILDING → wait
    const ready = await waitForCombinedReferenceReady(id);

    // When ready, materialize and return local path
    try {
      const localPath = await storageProvider.materializeToLocalPath(ready.fastaPath);
      return {
        ...ready,
        combinedReferencePath: localPath,
        storedFastaPath: ready.fastaPath,
        fastaIndexPath: ready.fastaIndexPath,
      };
    } catch (matErr) {
      throw new Error(
        `Failed to materialize combined reference ${id} after wait (${ready.fastaPath}): ${(matErr as Error).message}`
      );
    }
  }

  // --------------------------------------------------
  // 2️⃣ We are the builder
  // --------------------------------------------------

  try {
    const combined = await BuildCombinedReference({
      genomeFastaPath,
      assemblyFastaPath: plasmidAssemblyPath,
      workspacePath
    });

    // --------------------------------------------------
    // 3️⃣ Store FASTA
    // --------------------------------------------------

    const storeReferenceResult = await storageProvider.storeFile({
      uploadType: "combined_reference",
      entityId: id,
      userId,
      originalFilename: combined.combinedReferenceName,
      source: {
        kind: "path",
        path: combined.combinedReferencePath,
        sizeBytes: combined.fastaSizeBytes,
      }
    });

    // --------------------------------------------------
    // 4️⃣ Store index
    // --------------------------------------------------

    const combinedIndexName = combined.combinedReferenceName + ".fai";

    const storeIndexResult = await storageProvider.storeFile({
      uploadType: "combined_reference",
      entityId: id,
      userId,
      originalFilename: combinedIndexName,
      source: {
        kind: "path",
        path: combined.combinedIndexPath,
        sizeBytes: combined.indexSizeBytes,
      }
    });

    // --------------------------------------------------
    // 5️⃣ Finalize DB row
    // --------------------------------------------------

    const [updated] = await db
      .update(combinedFastaCache)
      .set({
        fastaPath: storeReferenceResult.storedPath,
        fastaIndexPath: storeIndexResult.storedPath,

        cassetteLength: combined.cassetteLength,
        originalPlasmidLength: combined.originalPlasmidLength,
        backboneStart: combined.backboneStart,
        plasmidRotationOffset: combined.plasmidRotationOffset,

        status: "READY"
      })
      .where(eq(combinedFastaCache.id, id))
      .returning();

    // IMPORTANT: return the local workspace path for immediate use,
    // and leave the DB/persistent paths available on the returned object.
    return {
      ...updated,
      combinedReferencePath: combined.combinedReferencePath, // <- local workspace path
      storedFastaPath: updated.fastaPath,
      fastaIndexPath: updated.fastaIndexPath,
    };

  } catch (err) {
    // --------------------------------------------------
    // 6️⃣ Mark failure (avoid poisoned cache)
    // --------------------------------------------------

    await db
      .update(combinedFastaCache)
      .set({ status: "FAILED" })
      .where(eq(combinedFastaCache.id, id));

    throw err;
  }
}
