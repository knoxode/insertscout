import { reverseComplement } from "../generalHelpers/dnaStringHandlers";
export const BORDER_LIBRARY = [
    // pTiC58 (nopaline)
    // The vast majority of used plasmids use an extremely similar type
    {
        type: "RB",
        name: "RB_nopaline_CS58",
        sequence: "TGACAGGATATATTGGCGGGTAAAC"
    },
    {
        type: "LB",
        name: "LB_nopaline_CS58",
        sequence: "TGGCAGGATATATTGTGGTGTAAAC"
    }
];
export function hamming(a, b) {
    let mm = 0;
    for (let i = 0; i < a.length; i++) {
        if (a[i] !== b[i])
            mm++;
    }
    return mm;
}
export function circularDiff(a, b, L) {
    return ((b - a) % L + L) % L;
}
export function extractArc(seq, start, length) {
    const L = seq.length;
    const end = (start + length) % L;
    if (start < end)
        return seq.slice(start, end);
    return seq.slice(start) + seq.slice(0, end);
}
export function findBorderHits(seq, maxMismatches) {
    const hits = [];
    const L = seq.length;
    const upperSeq = seq.toUpperCase();
    for (const motif of BORDER_LIBRARY) {
        const motifSeq = motif.sequence.toUpperCase();
        const rc = reverseComplement(motifSeq);
        const m = motifSeq.length;
        for (let i = 0; i <= L - m; i++) {
            const window = upperSeq.slice(i, i + m);
            const mmF = hamming(window, motifSeq);
            if (mmF <= maxMismatches) {
                hits.push({
                    position: i,
                    strand: "+",
                    mismatches: mmF,
                    sequence: window,
                    type: motif.type,
                    variant: motif.name
                });
            }
            const mmR = hamming(window, rc);
            if (mmR <= maxMismatches) {
                hits.push({
                    position: i,
                    strand: "-",
                    mismatches: mmR,
                    sequence: window,
                    type: motif.type,
                    variant: motif.name
                });
            }
        }
    }
    return hits;
}
export function containsBorderSeed(seq, k = 14) {
    const upperSeq = seq.toUpperCase();
    for (const motif of BORDER_LIBRARY) {
        const motifSeq = motif.sequence.toUpperCase();
        const rc = reverseComplement(motifSeq);
        //Checks if a sequence contains a substring of length k (in either orientation)
        for (let i = 0; i <= motifSeq.length - k; i++) {
            const seedF = motifSeq.slice(i, i + k);
            const seedR = rc.slice(rc.length - i - k, rc.length - i);
            if (upperSeq.includes(seedF) || upperSeq.includes(seedR)) {
                return true;
            }
        }
    }
    return false;
}
/**
 * Merge/normalize intervals [start,end)
 */
export function mergeIntervals(intervals) {
    if (intervals.length === 0)
        return [];
    intervals.sort((a, b) => a[0] - b[0]);
    const out = [];
    const first = intervals[0];
    if (!first)
        return [];
    let [curS, curE] = first;
    for (let i = 1; i < intervals.length; i++) {
        const first = intervals[i];
        if (!first)
            return [];
        const [s, e] = first;
        if (s <= curE)
            curE = Math.max(curE, e);
        else {
            out.push([curS, curE]);
            curS = s;
            curE = e;
        }
    }
    out.push([curS, curE]);
    return out;
}
/**
 * Clip intervals to cassette range [0, cassetteLength)
 */
export function clipToCassette(intervals, cassetteLength) {
    const out = [];
    for (const [s, e] of intervals) {
        const cs = Math.max(0, Math.min(s, cassetteLength));
        const ce = Math.max(0, Math.min(e, cassetteLength));
        if (ce > cs)
            out.push([cs, ce]);
    }
    return mergeIntervals(out);
}
/**
 * Build coverage intervals on cassette from plasmid segments.
 * Segments may extend into backbone (we clip).
 */
export function coverageOnCassette(segs, cassetteLength) {
    const raw = segs.map(s => [s.start, s.end]);
    return clipToCassette(raw, cassetteLength);
}
/**
 * Turn merged intervals into deletion gaps relative to full cassette
 */
export function gapsFromCoverage(merged, cassetteLength) {
    const gaps = [];
    let cur = 0;
    for (const [s, e] of merged) {
        if (s > cur) {
            gaps.push({ start: cur, end: s, length: s - cur });
        }
        cur = Math.max(cur, e);
    }
    if (cur < cassetteLength)
        gaps.push({ start: cur, end: cassetteLength, length: cassetteLength - cur });
    return gaps;
}
/**
 * Extract inserted sequence (concatenate fragments in read-order)
 * spits back the concatenation (with reverse complement applied for '-' strand fragments)
 */
export function extractInsertedSequence(segs, plasmidSeq) {
    const ordered = [...segs].sort((a, b) => a.start - b.start);
    let seq = "";
    for (const s of ordered) {
        // guard boundaries
        const a = Math.max(0, Math.min(plasmidSeq.length, s.start));
        const b = Math.max(0, Math.min(plasmidSeq.length, s.end));
        if (b <= a)
            continue;
        let frag = plasmidSeq.slice(a, b);
        if (s.strand === "-")
            frag = reverseComplement(frag);
        seq += frag;
    }
    return seq;
}
export function classifyPlasmidSegment(seg, structure) {
    if (seg.refName !== "TI_PLASMID")
        return null;
    const { cassetteStart, cassetteEnd } = structure;
    const overlapsCassette = seg.refStart < cassetteEnd &&
        seg.refEnd > cassetteStart;
    if (overlapsCassette) {
        return "cassette";
    }
    return "backbone";
}
