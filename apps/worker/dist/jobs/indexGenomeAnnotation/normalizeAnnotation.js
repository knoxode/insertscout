import fs from "fs";
import { spawn } from "child_process";
import { updateAnnotationPath } from "@insertscout/db/operations/genomeAnnotations";
import { ensureGffHeader } from "./ensureGffHeader";
import readline from "readline";
/**
 * Remove invalid UTF-8 and control characters
 * while preserving tabs/newlines required for GFF3.
 */
export async function sanitizeAnnotation(input, output) {
    const reader = readline.createInterface({
        input: fs.createReadStream(input),
        crlfDelay: Infinity,
    });
    const writer = fs.createWriteStream(output);
    let currentLine = null;
    for await (const raw of reader) {
        const line = raw
            .replace(/\0/g, "")
            .replace(/[^\x09\x20-\x7E\u00A0-\uFFFF]/g, "");
        const tabCount = (line.match(/\t/g) || []).length;
        // new valid GFF row
        if (tabCount >= 8 || line.startsWith("#")) {
            if (currentLine)
                writer.write(currentLine + "\n");
            currentLine = line;
        }
        else {
            // continuation of previous attribute field
            if (currentLine)
                currentLine += " " + line.trim();
        }
    }
    if (currentLine)
        writer.write(currentLine + "\n");
    writer.end();
}
/**
 * Run external command helper
 */
function runCommand(cmd, args) {
    return new Promise((resolve, reject) => {
        const p = spawn(cmd, args, { stdio: "inherit" });
        p.on("error", reject);
        p.on("close", (code) => {
            if (code === 0)
                resolve();
            else
                reject(new Error(`${cmd} ${args.join(" ")} failed (${code})`));
        });
    });
}
/**
 * Normalize an annotation file before indexing.
 *
 * Responsibilities:
 * - convert GTF → GFF3
 * - sanitize invalid UTF-8 / control characters
 * - normalize GFF3 header
 * - update DB if canonical format changes
 */
export async function normalizeAnnotation(opts) {
    const { annotationId, localPath, format, remotePath } = opts;
    /**
     * GTF → GFF3 conversion
     */
    if (format === "GTF") {
        const gff3Local = localPath.replace(/\.gtf$/i, ".gff3");
        await runCommand("gt", [
            "gtf_to_gff3",
            localPath,
            "-o",
            gff3Local,
        ]);
        const newRemotePath = remotePath.replace(/\.gtf$/i, ".gff3");
        await updateAnnotationPath(annotationId, newRemotePath, "GFF3");
        return {
            path: gff3Local,
            format: "GFF3",
        };
    }
    /**
     * Sanitize + Normalize GFF3
     */
    if (format === "GFF3") {
        const sanitized = `${localPath}.sanitized`;
        const normalized = `${localPath}.normalized`;
        // remove invalid unicode/control characters
        await sanitizeAnnotation(localPath, sanitized);
        // ensure GFF3 header exists
        await ensureGffHeader(sanitized, normalized);
        return {
            path: normalized,
            format,
        };
    }
    /**
     * Other formats (BED etc.)
     */
    return {
        path: localPath,
        format,
    };
}
