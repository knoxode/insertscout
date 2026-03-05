import { SplitRead, Junction, AlignmentSegment } from "./types";

function isPlasmidRef(refName: string) {
  return refName === "TI_PLASMID";
}

type RefClass = "genome" | "plasmid";

function getRefClass(seg: AlignmentSegment): RefClass {
  return isPlasmidRef(seg.refName) ? "plasmid" : "genome";
}

export function deriveJunctions(
  splitReads: SplitRead[],
  softClipThreshold = 50
): Junction[] {

  const junctions: Junction[] = [];

  for (const sr of splitReads) {
    const segs = sr.segments;

    // ----------------------------
    // CASE 1: True multi-segment chimera
    // ----------------------------
    if (segs.length >= 2) {
      let prevSeg = segs[0];
      let prevClass = getRefClass(prevSeg);

      for (let i = 1; i < segs.length; i++) {
        const currSeg = segs[i];
        const currClass = getRefClass(currSeg);

        if (prevClass !== currClass) {

          const genomeSeg =
            prevClass === "genome" ? prevSeg : currSeg;

          const type: Junction["type"] =
            prevClass === "genome"
              ? "genome->plasmid"
              : "plasmid->genome";

          const genomeIsLeftOnRead = genomeSeg === prevSeg;
          const breakpointIsAtReadEnd = genomeIsLeftOnRead;

          let genomeCoord: number;

          if (genomeSeg.strand === "+") {
            genomeCoord = breakpointIsAtReadEnd
              ? genomeSeg.refEnd
              : genomeSeg.refStart;
          } else {
            genomeCoord = breakpointIsAtReadEnd
              ? genomeSeg.refStart
              : genomeSeg.refEnd;
          }

          junctions.push({
            readId: sr.readId,
            leftSegment: prevSeg,
            rightSegment: currSeg,
            genomeChr: genomeSeg.refName,
            genomeCoord,
            type,
          });
        }

        prevSeg = currSeg;
        prevClass = currClass;
      }

      continue; // skip soft-clip logic for multi-segment reads
    }

    // ----------------------------
    // CASE 2: Single-segment soft-clipped genome read
    // ----------------------------
    const seg = segs[0];
    if (getRefClass(seg) !== "genome") continue;

    const leftClip = (seg as any).leftClip ?? 0;
    const rightClip = (seg as any).rightClip ?? 0;

    const largeLeft = leftClip >= softClipThreshold;
    const largeRight = rightClip >= softClipThreshold;

    if (!largeLeft && !largeRight) continue;

    let genomeCoord: number;
    let type: Junction["type"];

    if (seg.strand === "+") {
      if (largeRight) {
        genomeCoord = seg.refEnd;
        type = "genome->plasmid";
      } else {
        genomeCoord = seg.refStart;
        type = "plasmid->genome";
      }
    } else {
      if (largeRight) {
        genomeCoord = seg.refStart;
        type = "genome->plasmid";
      } else {
        genomeCoord = seg.refEnd;
        type = "plasmid->genome";
      }
    }

    junctions.push({
      readId: sr.readId,
      leftSegment: seg,
      rightSegment: seg,
      genomeChr: seg.refName,
      genomeCoord,
      type,
    });
  }

  return junctions;
}
