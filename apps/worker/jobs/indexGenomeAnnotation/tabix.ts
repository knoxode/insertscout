import { spawn } from "child_process";
import { serializeError } from "@insertscout/logger";
import { logger } from "../../worker/logger";

export async function runTabix(gzPath: string, format: string) {
  const preset = format === "BED" ? "bed" : "gff";

  logger.info({ gzPath, format, preset }, "Starting tabix");

  return new Promise<void>((resolve, reject) => {
    const p = spawn("tabix", ["-p", preset, gzPath], {
      stdio: ["ignore", "pipe", "pipe"],
    });

    logger.debug(
      { pid: p.pid, command: `tabix -p ${preset} ${gzPath}` },
      "Spawned tabix",
    );

    let stderr = "";
    let stdout = "";

    p.stdout?.on("data", (d) => {
      const s = d.toString();
      stdout += s;
      logger.debug({ stdout: s.trim() }, "tabix stdout");
    });

    p.stderr?.on("data", (d) => {
      const s = d.toString();
      stderr += s;
      logger.error({ stderr: s.trim() }, "tabix stderr");
    });

    p.on("error", (err) => {
      logger.error({ err: serializeError(err) }, "tabix spawn error");
      reject(err);
    });

    p.on("close", (code, signal) => {
      logger.debug({ code, signal }, "tabix process closed");

      if (code === 0) {
        resolve();
      } else {
        reject(
          new Error(
            `tabix exited with code ${code}, signal ${signal}, stderr: ${stderr}`
          )
        );
      }
    });
  });
}
