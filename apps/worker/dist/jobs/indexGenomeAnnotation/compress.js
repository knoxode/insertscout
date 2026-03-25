import { spawn } from "child_process";
import fs from "fs";
export async function compressGzip(localPath, gzPath) {
    try {
        await spawnWithOutput("bgzip", ["-c", localPath], gzPath);
        console.info("[compress] bgzip successful");
    }
    catch (err) {
        console.warn("[compress] bgzip failed, falling back to gzip", err);
        await spawnWithOutput("gzip", ["-c", localPath], gzPath);
        console.info("[compress] gzip fallback successful");
    }
}
function spawnWithOutput(command, args, outputPath) {
    return new Promise((resolve, reject) => {
        const p = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"] });
        const outStream = fs.createWriteStream(outputPath);
        p.stdout?.pipe(outStream);
        let stderr = "";
        p.stderr?.on("data", (d) => {
            const s = d.toString();
            stderr += s;
            console.error(`[${command} stderr]`, s.trim());
        });
        p.on("error", (err) => reject(err));
        p.on("close", (code) => {
            outStream.close();
            if (code === 0) {
                resolve();
            }
            else {
                reject(new Error(`${command} exited with ${code}: ${stderr}`));
            }
        });
    });
}
