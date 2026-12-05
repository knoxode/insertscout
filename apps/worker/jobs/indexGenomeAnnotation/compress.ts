import { spawn } from "child_process";
import fs from "fs";
import { serializeError } from "@insertscout/logger";
import { logger } from "../../worker/logger";

export async function compressGzip(localPath: string, gzPath: string) {
  try {
    await spawnWithOutput("bgzip", ["-c", localPath], gzPath);
    logger.info("Compressed with bgzip");
  } catch (err) {
    logger.warn(
      { err: serializeError(err) },
      "bgzip failed; falling back to gzip",
    );
    await spawnWithOutput("gzip", ["-c", localPath], gzPath);
    logger.info("Compressed with gzip fallback");
  }
}

function spawnWithOutput(
  command: string,
  args: string[],
  outputPath: string
): Promise<void> {
  return new Promise((resolve, reject) => {
    const p = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"] });

    const outStream = fs.createWriteStream(outputPath);
    p.stdout?.pipe(outStream);

    let stderr = "";

    p.stderr?.on("data", (d) => {
      const s = d.toString();
      stderr += s;
      logger.error(
        { command, stderr: s.trim() },
        "Compression command wrote to stderr",
      );
    });

    p.on("error", (err) => reject(err));

    p.on("close", (code) => {
      outStream.close();

      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${command} exited with ${code}: ${stderr}`));
      }
    });
  });
}
