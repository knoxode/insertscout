import readSingleFastaSequence from "./generalHelpers/readSingleStringFasta";
import { findBorderHits, circularDiff } from "./generalHelpers/plasmidRelatedHelpers";
export async function detectCassetteFromFasta(fastaPath) {
    const now = () => new Date().toISOString();
    const log = (msg) => console.log(`${now()} [detectCassetteFromFasta] ${msg}`);
    const maxMismatches = 2;
    const minCassette = 100;
    const maxCassette = 100000;
    log(`Reading FASTA: ${fastaPath}`);
    const seq = await readSingleFastaSequence(fastaPath);
    const L = seq.length;
    log(`Sequence length: ${L}`);
    const hits = findBorderHits(seq, maxMismatches);
    log(`Raw border hits found: ${hits.length}`);
    if (hits.length > 0) {
        for (const h of hits) {
            log(`Hit → pos=${h.position}, strand=${h.strand}, mismatches=${h.mismatches}`);
        }
    }
    if (hits.length < 2) {
        log(`FAIL: <2 border hits`);
        throw new Error(`Expected ≥2 border hits; found ${hits.length}`);
    }
    let best = null;
    for (let i = 0; i < hits.length; i++) {
        for (let j = i + 1; j < hits.length; j++) {
            const a = hits[i];
            const b = hits[j];
            if (!a || !b)
                continue;
            if (a.type === b.type)
                continue;
            const len1 = circularDiff(a.position, b.position, L);
            const len2 = L - len1;
            const shortLen = Math.min(len1, len2);
            if (shortLen < minCassette || shortLen > maxCassette) {
                log(`Pair rejected (length out of bounds): ${shortLen}`);
                continue;
            }
            const score = (a.mismatches + b.mismatches) * 10 +
                shortLen / L;
            log(`Pair candidate: (${a.position}, ${b.position}) ` +
                `shortLen=${shortLen}, score=${score}`);
            if (!best || score < best.score) {
                best = {
                    LB: a,
                    RB: b,
                    cassetteLength: shortLen,
                    shortArcFromAtoB: len1 <= len2,
                    score,
                };
            }
        }
    }
    if (!best) {
        log("FAIL: No biologically plausible border pair found.");
        throw new Error("No biologically plausible border pair found.");
    }
    log(`Selected pair → LB=${best.LB.position}, RB=${best.RB.position}, ` +
        `cassetteLength=${best.cassetteLength}`);
    const { LB, RB, cassetteLength, shortArcFromAtoB } = best;
    const cassetteStart = shortArcFromAtoB
        ? LB.position
        : RB.position;
    const rotatedSequence = seq.slice(cassetteStart) + seq.slice(0, cassetteStart);
    log(`Rotation offset: ${cassetteStart}`);
    return {
        originalLength: L,
        rotationOffset: cassetteStart,
        rotatedSequence,
        LB,
        RB,
        cassette: {
            start: 0,
            end: cassetteLength,
            length: cassetteLength,
            sequence: rotatedSequence.slice(0, cassetteLength),
        },
        backbone: {
            start: cassetteLength,
            end: L,
            length: L - cassetteLength,
        },
    };
}
