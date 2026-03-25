import { readdir } from "fs/promises";
import fs from "fs/promises";
import path from "path";
export async function walkDir(root) {
    const rootAbs = path.resolve(root);
    const results = [];
    async function walk(current) {
        const entries = await readdir(current, { withFileTypes: true });
        for (const entry of entries) {
            const fullPath = path.join(current, entry.name);
            if (entry.isDirectory()) {
                await walk(fullPath);
            }
            else if (entry.isFile()) {
                results.push(fullPath);
            }
            ;
        }
        ;
    }
    ;
    await walk(rootAbs);
    return results;
}
export async function fileFromPath(filePath) {
    const buffer = await fs.readFile(filePath);
    return new File([buffer], path.basename(filePath));
}
