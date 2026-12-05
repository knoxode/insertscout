import { spawn } from "child_process";
import { logger } from "../../worker/logger";

export async function sortGFFwithGFF3sort(
  inputPath: string,
  outputPath: string
): Promise<void> {
  const cmd = `gff3sort "${inputPath}" > "${outputPath}"`;

  logger.info("Sorting GFF3 with gff3sort");
  logger.debug({ command: cmd }, "gff3sort command");

  return new Promise((resolve, reject) => {
    const p = spawn("bash", ["-c", cmd]);

    p.stderr.on("data", (d) =>
      logger.error({ stderr: d.toString() }, "gff3sort wrote to stderr")
    );

    p.on("close", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`gff3sort failed with code ${code}`));
      }
    });
  });
}
