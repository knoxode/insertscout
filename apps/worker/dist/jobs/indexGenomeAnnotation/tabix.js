import { spawn } from "child_process";
export async function runTabix(gzPath, format) {
    const preset = format === "BED" ? "bed" : "gff";
    console.info("[tabix] starting", {
        gzPath,
        format,
        preset,
    });
    return new Promise((resolve, reject) => {
        const p = spawn("tabix", ["-p", preset, gzPath], {
            stdio: ["ignore", "pipe", "pipe"],
        });
        console.info("[tabix] spawned process", {
            pid: p.pid,
            command: `tabix -p ${preset} ${gzPath}`,
        });
        let stderr = "";
        let stdout = "";
        p.stdout?.on("data", (d) => {
            const s = d.toString();
            stdout += s;
            console.info("[tabix stdout]", s.trim());
        });
        p.stderr?.on("data", (d) => {
            const s = d.toString();
            stderr += s;
            console.error("[tabix stderr]", s.trim());
        });
        p.on("error", (err) => {
            console.error("[tabix] spawn error", err);
            reject(err);
        });
        p.on("close", (code, signal) => {
            console.info("[tabix] process closed", {
                code,
                signal,
            });
            if (code === 0) {
                resolve();
            }
            else {
                reject(new Error(`tabix exited with code ${code}, signal ${signal}, stderr: ${stderr}`));
            }
        });
    });
}
