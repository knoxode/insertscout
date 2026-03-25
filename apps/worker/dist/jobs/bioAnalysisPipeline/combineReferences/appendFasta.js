import fs from "fs";
import readline from "readline";
import { once } from "events";
export default async function appendFasta(inputPath, genomicRef, outputStream) {
    // attach error handler early so errors are not lost
    const onOutputError = (err) => {
        // best-effort: destroy to free file handles
        try {
            outputStream.destroy(err);
        }
        catch (_) { }
    };
    outputStream.once("error", onOutputError);
    // Create read stream and attach handlers
    const readStream = fs.createReadStream(inputPath, { highWaterMark: 64 * 1024 });
    readStream.once("error", (err) => {
        // if the read fails, tear down the output as well
        try {
            outputStream.destroy(err);
        }
        catch (_) { }
    });
    const rl = readline.createInterface({ input: readStream, crlfDelay: Infinity });
    let headerCount = 0;
    // helper to write respecting backpressure
    const writeLine = async (line) => {
        const ok = outputStream.write(line);
        if (!ok) {
            // await the 'drain' event once, then continue
            await once(outputStream, "drain");
        }
    };
    try {
        for await (const line of rl) {
            if (line.startsWith(">")) {
                headerCount++;
                if (!genomicRef) {
                    if (headerCount > 1) {
                        // destroy streams before throwing so no file handles linger
                        rl.close();
                        readStream.destroy();
                        throw new Error("Plasmid FASTA must contain exactly one contig.");
                    }
                    await writeLine(">TI_PLASMID\n");
                    continue;
                }
            }
            await writeLine(line + "\n");
        }
        if (!genomicRef && headerCount === 0) {
            throw new Error("Plasmid FASTA contains no contigs.");
        }
    }
    finally {
        // cleanup: remove our early error handler on the output stream
        outputStream.removeListener("error", onOutputError);
        // readline/readStream will close automatically on iteration end; if we aborted, ensure destruction
    }
}
