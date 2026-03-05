import fs from "fs";
import path from "path";
import { spawnTool } from "server/jobs/bioAnalysisPipeline/tools";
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

  const samPath = path.join(outputPath, "alignment.sam");
  const bamPath = path.join(outputPath, "alignment.sorted.bam");

  // 1️⃣ Run minimap2 in SAM mode
  await new Promise<void>((resolve, reject) => {

    const outStream = fs.createWriteStream(samPath);

    const proc = spawnTool(
      "minimap2",
      buildMinimap2Args({
        referencePath,
        fastqPath,
        threads
      })
    );

    proc.stdout.pipe(outStream);
    proc.stderr.on("data", chunk => process.stderr.write(chunk));

    proc.on("close", code => {
      if (code !== 0) {
        return reject(new Error("minimap2 SAM alignment failed"));
      }
      resolve();
    });

    proc.on("error", reject);
  });

  // 2️⃣ Convert + sort BAM
  await new Promise<void>((resolve, reject) => {

    const proc = spawnTool("samtools", [
      "sort",
      "-o",
      bamPath,
      samPath
    ]);

    proc.stderr.on("data", chunk => process.stderr.write(chunk));

    proc.on("close", code => {
      if (code !== 0) {
        return reject(new Error("samtools sort failed"));
      }
      resolve();
    });

    proc.on("error", reject);
  });

  // 3️⃣ Index BAM
  await new Promise<void>((resolve, reject) => {

    const proc = spawnTool("samtools", [
      "index",
      bamPath
    ]);

    proc.on("close", code => {
      if (code !== 0) {
        return reject(new Error("samtools index failed"));
      }
      resolve();
    });

    proc.on("error", reject);
  });

  return { bamPath };
}
