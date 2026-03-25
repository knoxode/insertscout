import { spawn } from "child_process";
export async function sortGFFwithGFF3sort(inputPath, outputPath) {
    const cmd = `gff3sort "${inputPath}" > "${outputPath}"`;
    console.info("[sort] sorting GFF3 with gff3sort");
    console.info("[sort] command:", cmd);
    return new Promise((resolve, reject) => {
        const p = spawn("bash", ["-c", cmd]);
        p.stderr.on("data", (d) => console.error("[sort stderr]", d.toString()));
        p.on("close", (code) => {
            if (code === 0) {
                resolve();
            }
            else {
                reject(new Error(`gff3sort failed with code ${code}`));
            }
        });
    });
}
