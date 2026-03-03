import { spawnTool } from "./tools";
import { buildMinimap2Args } from "./tools/minimap2";
import {
  buildSamtoolsIndexArgs,
  buildSamtoolsSortArgs,
  buildSamtoolsViewArgs,
} from "./tools/samtools";
import path from "path";

export async function runAlignment({
  fastqPath,
  referencePath,
  outputPath,
  threads,
}: {
  fastqPath: string;
  referencePath: string;
  outputPath: string;
  threads: number;
}): Promise<{ bamPath: string }> {
  return new Promise((resolve, reject) => {

    const outputBam = path.resolve(outputPath, "aligned.sorted.bam");
    const absFastq = path.resolve(fastqPath);
    const absReference = path.resolve(referencePath);
    // A nice way of writing out the full command to be called (within JS)
    const minimap = spawnTool("minimap2", buildMinimap2Args({ referencePath: absFastq, fastqPath: absReference, threads }));
    const samView = spawnTool("samtools", buildSamtoolsViewArgs());
    const samSort = spawnTool("samtools", buildSamtoolsSortArgs({ outputPath: outputBam, threads }));

    let stderrOutput = "";

    minimap.stderr.on("data", d => stderrOutput += d.toString());
    samView.stderr.on("data", d => stderrOutput += d.toString());
    samSort.stderr.on("data", d => stderrOutput += d.toString());

    // First real callback - minimap command is called and it's stdout is piped into stdin of samView.
    minimap.stdout.pipe(samView.stdin);
    // Same but for samViews stdout piping into samSorts stdin
    samView.stdout.pipe(samSort.stdin);

    samSort.on("close", (code) => {
      if (code !== 0) {
        return reject(
          new Error(`Alignment failed with code ${code}\n${stderrOutput}`)
        );
      }

      const index = spawnTool(
        "samtools",
        buildSamtoolsIndexArgs(outputBam)
      );

      let indexErr = "";

      index.stderr.on("data", d => indexErr += d.toString());

      index.on("close", (indexCode) => {
        if (indexCode !== 0) {
          return reject(
            new Error(`Indexing failed with code ${indexCode}\n${indexErr}`)
          );
        }

        resolve({ bamPath: outputBam });
      });

      index.on("error", reject);
    });

    minimap.on("error", reject);
    samView.on("error", reject);
    samSort.on("error", reject);
  });
}
