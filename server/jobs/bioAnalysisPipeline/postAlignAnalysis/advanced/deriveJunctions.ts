import { SplitRead, Junction, AlignmentSegment } from "./../types";

function isPlasmidRef(refName: string) {
  return refName === "TI_PLASMID"; // change if your plasmid contig name differs
}

export function deriveJunctions(splitReads: SplitRead[]): Junction[] {
  const junctions: Junction[] = [];

  for (const sr of splitReads) {
    const segs = sr.segments;
    if (segs.length < 2) continue;

    // walk adjacent pairs
    for (let i = 0; i < segs.length - 1; i++) {
      const A = segs[i];
      const B = segs[i + 1];

      // If the refName is the same, it's not a ref-switching junction
      if (A.refName === B.refName) continue;

      const AisPlasmid = isPlasmidRef(A.refName);
      const BisPlasmid = isPlasmidRef(B.refName);

      // Only care about genome <-> plasmid boundaries (not genome->otherGenome)
      if (AisPlasmid === BisPlasmid) continue;

      // genome side segment and plasmid side segment
      let genomeSeg: AlignmentSegment;
      let plasmidSeg: AlignmentSegment;
      let type: Junction["type"];

      if (!AisPlasmid && BisPlasmid) {
        // genome -> plasmid
        genomeSeg = A;
        plasmidSeg = B;
        type = "genome->plasmid";
      } else if (AisPlasmid && !BisPlasmid) {
        // plasmid -> genome
        genomeSeg = B;
        plasmidSeg = A;
        type = "plasmid->genome";
      } else {
        // should not happen due to check above
        continue;
      }

      // Determine genome coordinate: depends on read adjacency orientation.
      // On the read, A comes before B. If genome is on A side, A.readEnd <= B.readStart implies genome is left.
      // But since we set genomeSeg accordingly, we need to figure where genome sits on the read.
      // Check read positions:
      const genomeIsLeftOnRead =
        genomeSeg.readEnd <= plasmidSeg.readStart;

      const genomeCoord = genomeIsLeftOnRead ? genomeSeg.refEnd : genomeSeg.refStart;

      const junction: Junction = {
        readId: sr.readId,
        leftSegment: A,
        rightSegment: B,
        genomeChr: genomeSeg.refName,
        genomeCoord,
        type,
      };

      junctions.push(junction);
    }
  }

  return junctions;
}
