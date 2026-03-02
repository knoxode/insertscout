import { spawnTool } from "./tools";
import { buildMinimap2Args } from "./tools/minimap2";
import {
  buildSamtoolsIndexArgs,
  buildSamtoolsSortArgs,
  buildSamtoolsViewArgs,
} from "./tools/samtools";

export async function runAlignment({
  fastqPath,
  referencePath,
  outputBam,
  threads,
}: {
  fastqPath: string;
  referencePath: string;
  outputBam: string;
  threads: number;
}) {
  return new Promise((resolve, reject) => {
    const minimap = spawnTool("minimap2", buildMinimap2Args({ referencePath, fastqPath, threads }));
    const samView = spawnTool("samtools", buildSamtoolsViewArgs());
    const samSort = spawnTool("samtools", buildSamtoolsSortArgs({ outputPath: outputBam, threads }));

    let stderrOutput = "";

    minimap.stderr.on("data", d => stderrOutput += d.toString());
    samView.stderr.on("data", d => stderrOutput += d.toString());
    samSort.stderr.on("data", d => stderrOutput += d.toString());

    minimap.stdout.pipe(samView.stdin);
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
