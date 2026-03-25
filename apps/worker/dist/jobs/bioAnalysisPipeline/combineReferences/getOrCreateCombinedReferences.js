import { claimCombinedReference, waitForCombinedReferenceReady, markCombinedReferenceReady, markCombinedReferenceFailed, } from "@insertscout/db/operations/combinedReference";
import { createHash } from "crypto";
import BuildCombinedReference from "./buildCombinedReference";
import { storageProvider } from "@insertscout/storage";
// --------------------------------------------------
function combinedRefId(genomeId, plasmidId) {
    return createHash("sha256")
        .update(`${genomeId}:${plasmidId}`)
        .digest("hex")
        .slice(0, 32);
}
// --------------------------------------------------
export default async function getOrCreateCombinedReference({ genomeAssemblyDB, tdnaAssemblyDB, genomeFastaPath, plasmidAssemblyPath, workspacePath, }) {
    const id = combinedRefId(genomeAssemblyDB.id, tdnaAssemblyDB.id);
    if (!genomeAssemblyDB.ownerUserId) {
        throw new Error(`Genome assembly missing ownerUserId`);
    }
    const userId = genomeAssemblyDB.ownerUserId;
    const claim = await claimCombinedReference({
        id,
        genomeAssemblyId: genomeAssemblyDB.id,
        plasmidAssemblyId: tdnaAssemblyDB.id,
    });
    // ----------------------------
    // Already ready
    // ----------------------------
    if (claim.kind === "ready") {
        const localPath = storageProvider.getLocalPath(claim.row.fastaPath);
        return {
            ...claim.row,
            combinedReferencePath: localPath,
            storedFastaPath: claim.row.fastaPath,
            fastaIndexPath: claim.row.fastaIndexPath,
        };
    }
    // ----------------------------
    // Someone else building
    // ----------------------------
    if (claim.kind === "building") {
        const ready = await waitForCombinedReferenceReady(id);
        const localPath = storageProvider.getLocalPath(ready.fastaPath);
        return {
            ...ready,
            combinedReferencePath: localPath,
            storedFastaPath: ready.fastaPath,
            fastaIndexPath: ready.fastaIndexPath,
        };
    }
    // ----------------------------
    // We are the builder
    // ----------------------------
    try {
        const combined = await BuildCombinedReference({
            genomeFastaPath,
            assemblyFastaPath: plasmidAssemblyPath,
            workspacePath,
        });
        const storedRef = await storageProvider.storeFile({
            uploadType: "combined_reference",
            entityId: id,
            userId,
            originalFilename: combined.combinedReferenceName,
            source: {
                kind: "path",
                path: combined.combinedReferencePath,
                sizeBytes: combined.fastaSizeBytes,
            },
        });
        const storedIndex = await storageProvider.storeFile({
            uploadType: "combined_reference",
            entityId: id,
            userId,
            originalFilename: combined.combinedReferenceName + ".fai",
            source: {
                kind: "path",
                path: combined.combinedIndexPath,
                sizeBytes: combined.indexSizeBytes,
            },
        });
        const updated = await markCombinedReferenceReady(id, {
            fastaPath: storedRef.storedPath,
            fastaIndexPath: storedIndex.storedPath,
            cassetteLength: combined.cassetteLength,
            originalPlasmidLength: combined.originalPlasmidLength,
            backboneStart: combined.backboneStart,
            plasmidRotationOffset: combined.plasmidRotationOffset,
        });
        return {
            ...updated,
            combinedReferencePath: combined.combinedReferencePath,
            storedFastaPath: updated.fastaPath,
            fastaIndexPath: updated.fastaIndexPath,
        };
    }
    catch (err) {
        await markCombinedReferenceFailed(id);
        throw err;
    }
}
