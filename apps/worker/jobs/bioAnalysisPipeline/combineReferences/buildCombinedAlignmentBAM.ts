import fs from "fs";
import path from "path";
import { spawnTool } from "../tools";
import { buildMinimap2Args } from "../tools/minimap2";

export interface RunAlignmentBAMParams {
  fastqPath: string;
  referencePath: string;
  outputPath: string;
  threads: number;
}

export interface RunAlignmentBAMResult {
  bamPath: string;
}

export async function runAlignmentBAM({
  fastqPath,
  referencePath,
  outputPath,
  threads
}: RunAlignmentBAMParams): Promise<RunAlignmentBAMResult> {

  await fs.promises.mkdir(outputPath, { recursive: true });

  const bamPath = path.join(outputPath, "alignment.sorted.bam");

  // --------------------------------------------------
  // 1️⃣ Stream minimap2 → samtools sort
  // --------------------------------------------------

  await new Promise<void>((resolve, reject) => {

    const minimap = spawnTool(
      "minimap2",
      buildMinimap2Args({
        referencePath,
        fastqPath,
        threads
      })
    );

    const sort = spawnTool("samtools", [
      "sort",
      "-@",
      threads.toString(),
      "-o",
      bamPath
    ]);

    // Pipe minimap2 stdout directly into samtools sort
    minimap.stdout.pipe(sort.stdin);

    let minimapStderr = "";
    minimap.stderr.on("data", d => {
      const s = d.toString();
      minimapStderr += s;
      process.stderr.write(s);
    });
    sort.stderr.on("data", d => process.stderr.write(d));

    let minimapDone = false;
    let sortDone = false;

    const maybeResolve = () => {
      if (minimapDone && sortDone) resolve();
    };

    minimap.on("close", (code, signal) => {
      if (code !== 0) {
        return reject(new Error(`minimap2 failed with code ${code}, signal=${signal}\n${minimapStderr}`));
      }
      minimapDone = true;
      maybeResolve();
    });

    sort.on("close", code => {
      if (code !== 0) {
        return reject(new Error(`samtools sort failed with code ${code}`));
      }
      sortDone = true;
      maybeResolve();
    });

    minimap.on("error", reject);
    sort.on("error", reject);
  });

  // --------------------------------------------------
  // 2️⃣ Index BAM
  // --------------------------------------------------

  await new Promise<void>((resolve, reject) => {

    const proc = spawnTool("samtools", [
      "index",
      bamPath
    ]);

    proc.on("close", code => {
      if (code !== 0) {
        return reject(new Error(`samtools index failed with code ${code}`));
      }
      resolve();
    });

    proc.on("error", reject);
  });

  return { bamPath };
}
