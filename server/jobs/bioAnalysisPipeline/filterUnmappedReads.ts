import path from "path";
import { spawnTool } from "./tools";
import {
  buildsamtoolsDropUnmappedArgs,
  buildSamtoolsSortArgs,
  buildSamtoolsIndexArgs
} from "./tools/samtools";

export default async function filterUnmappedReads({
  inputBam,
  outputPath,
  threads
}: {
  inputBam: string;
  outputPath: string;
  threads: number;
}): Promise<{ bamPath: string }> {
  return new Promise((resolve, reject) => {

    const outputBam = path.resolve(outputPath, "unmapped_dropped.sorted.bam");

    //Writes to standard output.
    const dropUnmappedReads = spawnTool("samtools", buildsamtoolsDropUnmappedArgs(inputBam));
    const sortMapped = spawnTool("samtools", buildSamtoolsSortArgs({ outputPath: outputBam, threads }));

    let stderrOutput = "";

    dropUnmappedReads.stderr.on("data", d => stderrOutput += d.toString());
    sortMapped.stderr.on("data", d => stderrOutput += d.toString());

    // Pipe view → sort
    dropUnmappedReads.stdout.pipe(sortMapped.stdin);

    sortMapped.on("close", (code) => {
      if (code !== 0) {
        return reject(
          new Error(`Filtering/sorting failed with code ${code}\n${stderrOutput}`)
        );
      }

      // Only index AFTER sorting completes
      const indexMapped = spawnTool("samtools", buildSamtoolsIndexArgs(outputBam));
      let indexErr = "";

      indexMapped.stderr.on("data", d => indexErr += d.toString());

      indexMapped.on("close", (indexCode) => {
        if (indexCode !== 0) {
          return reject(
            new Error(`Indexing failed with code ${indexCode}\n${indexErr}`)
          );
        }

        resolve({ bamPath: outputBam });
      });

      indexMapped.on("error", reject);
    });

    dropUnmappedReads.on("error", reject);
    sortMapped.on("error", reject);
  });
}
