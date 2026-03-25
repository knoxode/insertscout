import { spawnTool } from "../tools";
import { buildSamtoolsFaidxArgs } from "../tools/samtools";
export default async function indexCombinedReference({ combinedReferencePath, combinedIndexPath }) {
    return new Promise((resolve, reject) => {
        const proc = spawnTool("samtools", buildSamtoolsFaidxArgs(combinedReferencePath, combinedIndexPath));
        let stderr = "";
        proc.stderr.on("data", (data) => { stderr += data.toString(); });
        proc.on("error", (err) => { reject(new Error(`Failed to start samtools: ${err.message}`)); });
        proc.on("close", (code) => {
            if (code === 0) {
                resolve(true);
            }
            else {
                reject(new Error(`samtools faidx exited with code ${code}. ${stderr}`));
            }
        });
    });
}
