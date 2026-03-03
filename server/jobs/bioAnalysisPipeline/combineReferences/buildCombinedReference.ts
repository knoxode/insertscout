import fs from "fs";
import path from "path";
import type { BuildCombinedReferenceParams, BuildCombinedReferenceResult } from "./../types";
import appendFasta from "./appendFasta";
import indexCombinedReference from "./indexCombinedReference";

export default async function BuildCombinedReference({

  genomeFastaPath,
  assemblyFastaPath,
  workspacePath
}: BuildCombinedReferenceParams): Promise<BuildCombinedReferenceResult> {
  const combinedReferencePath = path.join(workspacePath, "combinedReference.fasta");
  const combinedIndexPath = combinedReferencePath + ".fai";
  const out = fs.createWriteStream(combinedReferencePath);

  try {
    await appendFasta(genomeFastaPath, true, out);
    await appendFasta(assemblyFastaPath, false, out);

    //Write contents of out to combinedReferencePath
    new Promise<void>((resolve, reject) => {
      out.on("error", reject);
      out.end(() => resolve());
    });

    await indexCombinedReference({ combinedReferencePath, combinedIndexPath });


    return ({ combinedReferencePath, combinedIndexPath });
  } catch (err) {
    try { out.destroy(); } catch (_) { }
    throw err;
  }
}
