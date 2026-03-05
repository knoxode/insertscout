import type { JunctionCluster } from "../../types.ts";

export function buildClusterMap(clusters: JunctionCluster[] | Map<string, JunctionCluster>) {
  if (clusters instanceof Map) return clusters;
  const m = new Map<string, JunctionCluster>();
  for (const c of clusters) m.set(c.id, c);
  return m;
}


export function extractPlasmidSegments(cluster: JunctionCluster) {
  const segs: { start: number; end: number; strand: "+" | "-" }[] = [];

  for (const j of cluster.junctions) {
    const plasmidSeg =
      j.type === "genome->plasmid"
        ? j.rightSegment
        : j.leftSegment;

    if (!plasmidSeg) continue;

    if (plasmidSeg.refEnd > plasmidSeg.refStart) {
      segs.push({
        start: plasmidSeg.refStart,
        end: plasmidSeg.refEnd,
        strand: plasmidSeg.strand
      });
    }
  }

  return segs;
}

export function majorityStrand(segs: { strand: "+" | "-" }[]) {
  let plus = 0, minus = 0;
  for (const s of segs) {
    if (s.strand === "+") plus++;
    else minus++;
  }
  if (plus === 0 && minus === 0) return null;
  return plus >= minus ? "+" : "-";
}

export function isContiguous(
  segs: { start: number; end: number }[],
  gapThreshold: number
) {
  if (segs.length <= 1) return true;

  const sorted = [...segs].sort((a, b) => a.start - b.start);
  let prevEnd = sorted[0].end;

  for (let i = 1; i < sorted.length; i++) {
    const gap = sorted[i].start - prevEnd;
    if (gap > gapThreshold) return false;
    prevEnd = Math.max(prevEnd, sorted[i].end);
  }

  return true;
}
