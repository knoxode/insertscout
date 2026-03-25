import { findCombinedReference, findSimpleReference } from "@insertscout/db/queries/primitives";
import { storageProvider } from "@insertscout/storage";
export async function resolveFastaUrls({ genomeAssemblyId, plasmidAssemblyId }) {
    // ----------------------------------------
    // Combined reference case
    // ----------------------------------------
    if (plasmidAssemblyId) {
        const result = await findCombinedReference(genomeAssemblyId, plasmidAssemblyId);
        if (!result) {
            throw new Error(`Combined Reference not found for references: ${genomeAssemblyId}, ${plasmidAssemblyId}`);
        }
        return {
            fastaUrl: await storageProvider.getPublicUrl(result.fastaPath),
            faiUrl: await storageProvider.getPublicUrl(result.fastaIndexPath)
        };
    }
    // ----------------------------------------
    // Genome-only case
    // ----------------------------------------
    const result = await findSimpleReference(genomeAssemblyId);
    if (!result) {
        throw new Error("Genome assembly not found");
    }
    if (!result.indexPath) {
        throw new Error("Genome assembly index missing");
    }
    return {
        fastaUrl: await storageProvider.getPublicUrl(result.fastaPath),
        faiUrl: await storageProvider.getPublicUrl(result.indexPath)
    };
}
