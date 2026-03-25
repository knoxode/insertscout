import fs from "fs";
import readline from "readline";
export default async function readSingleFastaSequence(path) {
    const rl = readline.createInterface({
        input: fs.createReadStream(path),
        crlfDelay: Infinity,
    });
    let sequence = "";
    let headerCount = 0;
    for await (const line of rl) {
        if (!line)
            continue;
        if (line.startsWith(">")) {
            headerCount++;
            if (headerCount > 1) {
                throw new Error("Multiple FASTA entries detected. Expected a single plasmid sequence.");
            }
            continue;
        }
        sequence += line.trim();
    }
    if (!sequence.length) {
        throw new Error("No sequence found in FASTA file.");
    }
    return sequence.toUpperCase();
}
