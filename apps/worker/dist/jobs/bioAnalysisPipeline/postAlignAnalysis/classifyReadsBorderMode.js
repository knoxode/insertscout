import { analyzeAlignmentTopology } from "../generalHelpers/readClassification";
import { containsBorderSeed } from "../generalHelpers/plasmidRelatedHelpers";
export function classifyReadsBorderMode(readMap, opts) {
    const MIN_MAPQ = 30;
    const MIN_CLIP_LENGTH = 20;
    const results = [];
    //For each read, check its alignment segments, so we can classify the read type.
    for (const [readId, segments] of readMap.entries()) {
        //If read somehow has no segments - drop it.
        if (!segments[0]) {
            continue;
        }
        if (segments.length === 0) {
            continue;
        }
        const readSeq = segments[0].sequence ?? "";
        const topology = analyzeAlignmentTopology(segments, opts);
        if (!topology) {
            results.push({
                readId,
                class: "ambiguous",
                alignments: segments,
                isStructurallyComplex: false
            });
            continue;
        }
        const { cleaned, segmentCount, hasReadGap, hasLargeSoftClip } = topology;
        const minMapQAcrossSegments = Math.min(...cleaned.map(s => s.mapQ ?? 0));
        if (minMapQAcrossSegments < MIN_MAPQ) {
            results.push({
                readId,
                class: "genome_only",
                alignments: cleaned,
                isStructurallyComplex: false
            });
            continue;
        }
        const firstSegment = cleaned[0];
        const lastSegment = cleaned[cleaned.length - 1];
        if (!firstSegment || !lastSegment) {
            continue;
        }
        // 🔬 Border detection using full library + mismatch tolerance
        const leftClip = firstSegment.leftClip ?? 0;
        const rightClip = lastSegment.rightClip ?? 0;
        let clippedSeq = "";
        const maxClip = Math.max(leftClip, rightClip);
        // require substantial soft clip before calling border
        if (maxClip >= MIN_CLIP_LENGTH) {
            if (leftClip >= rightClip) {
                clippedSeq = readSeq.slice(0, leftClip);
            }
            else {
                clippedSeq = readSeq.slice(readSeq.length - rightClip);
            }
        }
        const hasBorderSeed = clippedSeq.length > 0 && containsBorderSeed(clippedSeq, 14);
        const isJunction = hasBorderSeed;
        // Debug logging (controlled + per-read only)
        if (segments.some(s => s.leftClip > 0 || s.rightClip > 0)) {
            console.log("READ:", readId);
            const firstSegment = cleaned[0];
            const lastSegment = cleaned[cleaned.length - 1];
            if (!firstSegment || !lastSegment) {
                continue;
            }
            // 🔬 Border detection using full library + mismatch tolerance
            const leftClip = firstSegment.leftClip ?? 0;
            const rightClip = lastSegment.rightClip ?? 0;
            if (leftClip > 0) {
                const leftSeq = readSeq.slice(0, leftClip);
                console.log("LEFT CLIP LENGTH:", leftClip);
                console.log("LEFT CLIP SEQ:", leftSeq);
            }
            if (rightClip > 0) {
                const rightSeq = readSeq.slice(readSeq.length - rightClip);
                console.log("RIGHT CLIP LENGTH:", rightClip);
                console.log("RIGHT CLIP SEQ:", rightSeq);
            }
            console.log({
                hasBorderSeed,
                isJunction
            });
            console.log("--------------------------------------------------");
        }
        const readClass = isJunction
            ? "genome_cassette_junction"
            : "genome_only";
        const isStructurallyComplex = segmentCount > 2 ||
            (hasReadGap && hasLargeSoftClip);
        results.push({
            readId,
            class: readClass,
            alignments: cleaned,
            isStructurallyComplex
        });
    }
    return results;
}
