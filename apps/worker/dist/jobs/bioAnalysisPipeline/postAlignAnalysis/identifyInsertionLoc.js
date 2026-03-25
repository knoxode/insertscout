import { collapseBreakpoints } from "./collapseBreakpoints";
export function identInsertLoc(readMap, classifiedReads, 
// optional tuning param
maxMergeDistance = 50) {
    const breakpoints = [];
    for (const read of classifiedReads) {
        if (read.class !== "genome_cassette_junction" && read.class !== "genome_backbone_junction") {
            continue;
        }
        const segments = readMap.get(read.readId);
        if (!segments || segments.length === 0)
            continue;
        // Only considering genome alignments here
        const genomeSegments = segments.filter((s) => s.refName !== "TI_PLASMID");
        if (genomeSegments.length === 0)
            continue;
        // Sort by read coordinate
        genomeSegments.sort((a, b) => a.readStart - b.readStart);
        const first = genomeSegments[0];
        const last = genomeSegments[genomeSegments.length - 1];
        if (!first || !last)
            continue;
        const alignedStart = first.readStart;
        const alignedEnd = last.readEnd;
        const leftClip = alignedStart;
        const rightClip = last.readLength - alignedEnd;
        if (leftClip > 0 && rightClip > 0 && first.refName === last.refName) {
            // insertion spanned by read — collapse to single locus
            const midpoint = Math.floor((first.refStart + last.refEnd) / 2);
            breakpoints.push({
                readId: read.readId,
                chr: first.refName,
                position: midpoint,
                strand: first.strand
            });
        }
        else {
            if (leftClip > 0) {
                breakpoints.push({
                    readId: read.readId,
                    chr: first.refName,
                    position: first.refStart,
                    strand: first.strand
                });
            }
            if (rightClip > 0) {
                breakpoints.push({
                    readId: read.readId,
                    chr: last.refName,
                    position: last.refEnd,
                    strand: last.strand
                });
            }
        }
    }
    console.log("IDENTIFIED INSERTION LOCATIONS (raw):");
    console.log("");
    console.log(breakpoints);
    const collapsed = collapseBreakpoints(breakpoints, maxMergeDistance);
    console.log("");
    console.log("IDENTIFIED INSERTION LOCATIONS (collapsed):");
    console.log("");
    console.log(collapsed);
    return collapsed;
}
