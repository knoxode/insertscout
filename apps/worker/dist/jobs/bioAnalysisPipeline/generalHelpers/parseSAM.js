import { parseCigar } from "./parseCigar";
import { spawn } from "node:child_process";
import readline from "readline";
/**
 * Parse a single SAM line into one or more AlignmentSegments.
 * Includes supplementary alignments from SA:Z tag.
 */
function parseSamLine(line, opts) {
    if (!line || line.startsWith("@"))
        return null;
    const fields = line.split("\t");
    if (fields.length < 11)
        return null;
    const [qname, flagStr, rname, posStr, mapqStr, cigar, , , , // RNEXT, PNEXT, TLEN
    seq // SEQ (field 9)
    ] = fields;
    if (seq === undefined || qname === undefined || rname === undefined) {
        throw new Error(`Invalid SAM line: missing SEQ field: ${line}`);
    }
    const flag = Number(flagStr);
    const mapQ = Number(mapqStr);
    // ----------------------------
    // Basic filtering
    // ----------------------------
    if (flag & 0x4)
        return null; // unmapped
    if (flag & 0x100)
        return null; // secondary (drop)
    if (!cigar || cigar === "*")
        return null;
    if (mapQ < opts.minMapQ)
        return null;
    const refStart = Number(posStr) - 1;
    const { readStart, readEnd, readLength, leftClip, rightClip } = parseCigar(cigar);
    const refConsumed = cigar
        .match(/(\d+)([MDN=X])/g)
        ?.reduce((sum, op) => {
        const m = op.match(/(\d+)([MDN=X])/);
        return m ? sum + Number(m[1]) : sum;
    }, 0) ?? 0;
    const refEnd = refStart + refConsumed;
    const alnLen = readEnd - readStart;
    if (alnLen < opts.minAlignLength)
        return null;
    const strand = (flag & 0x10) ? "-" : "+";
    const segments = [];
    // ----------------------------
    // Primary (or supplementary) record
    // ----------------------------
    segments.push({
        readId: qname,
        readLength,
        readStart,
        readEnd,
        refName: rname,
        refLength: 0,
        refStart,
        refEnd,
        strand,
        mapQ,
        cigar,
        alnLen,
        leftClip,
        rightClip,
        sequence: seq
    });
    // ----------------------------
    // Parse SA tag if present
    // ----------------------------
    const optionalFields = fields.slice(11);
    const saTag = optionalFields.find(f => f.startsWith("SA:Z:"));
    if (saTag) {
        const saEntries = saTag
            .replace("SA:Z:", "")
            .split(";")
            .filter(Boolean);
        for (const entry of saEntries) {
            const [rnameSA, posSA, strandSA, cigarSA, mapQSA] = entry.split(",");
            if (!rnameSA || !posSA || !cigarSA)
                continue;
            const mapQNum = Number(mapQSA ?? 0);
            if (mapQNum < opts.minMapQ)
                continue;
            const refStartSA = Number(posSA) - 1;
            const { readStart: rs, readEnd: re, readLength: rl, leftClip: lc, rightClip: rc } = parseCigar(cigarSA);
            const refConsumedSA = cigarSA
                .match(/(\d+)([MDN=X])/g)
                ?.reduce((sum, op) => {
                const m = op.match(/(\d+)([MDN=X])/);
                return m ? sum + Number(m[1]) : sum;
            }, 0) ?? 0;
            const refEndSA = refStartSA + refConsumedSA;
            const alnLenSA = re - rs;
            if (alnLenSA < opts.minAlignLength)
                continue;
            segments.push({
                readId: qname,
                readLength: rl,
                readStart: rs,
                readEnd: re,
                refName: rnameSA,
                refLength: 0,
                refStart: refStartSA,
                refEnd: refEndSA,
                strand: strandSA === "-" ? "-" : "+",
                mapQ: mapQNum,
                cigar: cigarSA,
                alnLen: alnLenSA,
                leftClip: lc,
                rightClip: rc,
                sequence: seq
            });
        }
    }
    return segments;
}
/**
 * Stream BAM via samtools view and group segments by read ID.
 */
export async function streamSamSegments(bamPath, opts) {
    const readMap = new Map();
    const samtools = spawn("samtools", ["view", bamPath]);
    const rl = readline.createInterface({
        input: samtools.stdout,
        crlfDelay: Infinity,
    });
    for await (const line of rl) {
        const segs = parseSamLine(line, opts);
        if (!segs)
            continue;
        for (const seg of segs) {
            if (!readMap.has(seg.readId)) {
                readMap.set(seg.readId, []);
            }
            readMap.get(seg.readId).push(seg);
        }
    }
    return readMap;
}
