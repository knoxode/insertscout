import fs from "fs";
import path from "path";
import { spawnTool } from "server/jobs/bioAnalysisPipeline/tools";
import { buildMinmap2ToPAFArgs } from "../tools/minimap2";

export interface RunAlignmentPAFParams {
  fastqPath: string;
  referencePath: string;
  outputPath: string;
  threads: number;
}

export interface RunAlignmentPAFResult {
  pafPath: string;
}

export async function runAlignmentPAF({
  fastqPath,
  referencePath,
  outputPath,
  threads
}: RunAlignmentPAFParams): Promise<RunAlignmentPAFResult> {

  const pafPath = path.join(outputPath, "alignment.paf");

  return new Promise((resolve, reject) => {
    const outStream = fs.createWriteStream(pafPath);

    const proc = spawnTool(
      "minimap2",
      buildMinmap2ToPAFArgs({
        referencePath,
        fastqPath,
        threads
      })
    );

    proc.stdout.pipe(outStream);

    proc.stderr.on("data", (chunk) => {
      // optional: log minimap2 progress
      process.stderr.write(chunk);
    });

    proc.on("close", (code) => {
      if (code !== 0) {
        return reject(new Error("minimap2 PAF alignment failed"));
      }
      resolve({ pafPath });
    });

    proc.on("error", reject);
  });
}
