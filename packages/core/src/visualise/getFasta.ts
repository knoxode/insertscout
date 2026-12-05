import { findCombinedReference, findSimpleReference } from "@insertscout/db/queries/primitives"
import { storageProvider } from "@insertscout/storage";

type UrlBuilder = (key: string) => Promise<string>;

export async function resolveFastaUrls({
  genomeAssemblyId,
  plasmidAssemblyId,
  urlFor
}: {
  genomeAssemblyId: string
  plasmidAssemblyId: string | null
  urlFor?: UrlBuilder
}) {
  const toUrl = urlFor ?? ((key: string) => storageProvider.getPublicUrl(key));

  // ----------------------------------------
  // Combined reference case
  // ----------------------------------------
  if (plasmidAssemblyId) {
    const result = await findCombinedReference(genomeAssemblyId, plasmidAssemblyId);

    if (!result) {
      throw new Error(`Combined Reference not found for references: ${genomeAssemblyId}, ${plasmidAssemblyId}`)
    }

    return {
      fastaUrl: await toUrl(result.fastaPath),
      faiUrl: await toUrl(result.fastaIndexPath),
      faiPath: result.fastaIndexPath
    }
  }

  // ----------------------------------------
  // Genome-only case
  // ----------------------------------------

  const result = await findSimpleReference(genomeAssemblyId);

  if (!result) {
    throw new Error("Genome assembly not found")
  }

  if (!result.indexPath) {
    throw new Error("Genome assembly index missing")
  }

  return {
    fastaUrl: await toUrl(result.fastaPath),
    faiUrl: await toUrl(result.indexPath),
    faiPath: result.indexPath
  }
}

