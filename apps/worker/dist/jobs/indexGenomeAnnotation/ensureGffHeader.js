import fs from "fs";
import fsPromises from "fs/promises";
import readline from "readline";
import path from "path";
/**
 * Ensure the first directive of a GFF3 file is:
 *
 *   ##gff-version 3
 *
 * Behavior:
 * - Detect existing version directives (##gff-version, ##gff-3, etc.)
 * - Normalize them to "##gff-version 3"
 * - Move the directive to the top of the header
 * - Preserve other comment lines
 * - Stream the rest of the file unchanged
 */
export async function ensureGffHeader(inputPath, outputPath) {
    await fsPromises.mkdir(path.dirname(outputPath), { recursive: true });
    const input = fs.createReadStream(inputPath, { encoding: "utf8" });
    const rl = readline.createInterface({ input, crlfDelay: Infinity });
    const output = fs.createWriteStream(outputPath, { encoding: "utf8" });
    let headerWritten = false;
    const comments = [];
    let versionSeen = false;
    for await (const lineRaw of rl) {
        const line = lineRaw.replace(/\r$/, "");
        /**
         * Still in header section
         */
        if (!headerWritten && line.startsWith("#")) {
            const lower = line.toLowerCase();
            if (lower.startsWith("##gff-version") ||
                lower.startsWith("##gff-") ||
                lower.startsWith("#gff-")) {
                versionSeen = true;
                continue; // skip original variant
            }
            comments.push(line);
            continue;
        }
        /**
         * First non-comment line → emit header
         */
        if (!headerWritten) {
            output.write("##gff-version 3\n");
            for (const c of comments) {
                output.write(c + "\n");
            }
            headerWritten = true;
        }
        output.write(line + "\n");
    }
    /**
     * Edge case: file contained only comments
     */
    if (!headerWritten) {
        output.write("##gff-version 3\n");
        for (const c of comments) {
            output.write(c + "\n");
        }
    }
    await new Promise((resolve) => {
        output.end(resolve);
    });
}
