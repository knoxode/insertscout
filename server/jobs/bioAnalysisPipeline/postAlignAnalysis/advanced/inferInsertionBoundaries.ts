import type { JunctionCluster, BoundaryEdge, InsertionEvent } from "./types";

function intersect(a: string[], b: string[]): string[] {
  const setB = new Set(b);
  return a.filter(x => setB.has(x));
}

export function pairInsertionBoundaries(
  clusters: JunctionCluster[],
  maximumAcceptedInsert = 10000
) {

  const clusterMap = new Map<string, JunctionCluster>();
  for (const c of clusters) {
    clusterMap.set(c.id, c);
  }

  const events: InsertionEvent[] = [];

  // Group by chromosome
  const byChr = new Map<string, JunctionCluster[]>();
  for (const c of clusters) {
    if (!byChr.has(c.chr)) byChr.set(c.chr, []);
    byChr.get(c.chr)!.push(c);
  }

  for (const [chr, chrClusters] of byChr.entries()) {

    const genomeToPlasmid = chrClusters.filter(c => c.type === "genome->plasmid");
    const plasmidToGenome = chrClusters.filter(c => c.type === "plasmid->genome");

    const candidateEdges: BoundaryEdge[] = [];

    // Build candidate pairings
    for (const L of genomeToPlasmid) {
      for (const R of plasmidToGenome) {

        const genomicSpan = Math.abs(R.consensus - L.consensus);
        if (genomicSpan > maximumAcceptedInsert) continue;

        const spanningReads = intersect(L.reads, R.reads);
        const sharedReadCount = spanningReads.length;

        let score = 0;
        score += sharedReadCount * 5;
        score += Math.log1p(L.support);
        score += Math.log1p(R.support);
        score += 1 / (1 + Math.log10(1 + genomicSpan));

        candidateEdges.push({
          chr,
          leftClusterId: L.id,
          rightClusterId: R.id,
          leftCoord: L.consensus,
          rightCoord: R.consensus,
          genomicSpan,
          score,
          spanningReads,
        });
      }
    }

    // Greedy pairing by descending score
    candidateEdges.sort((a, b) => b.score - a.score);

    const usedLeft = new Set<string>();
    const usedRight = new Set<string>();

    for (const e of candidateEdges) {

      if (usedLeft.has(e.leftClusterId)) continue;
      if (usedRight.has(e.rightClusterId)) continue;

      usedLeft.add(e.leftClusterId);
      usedRight.add(e.rightClusterId);

      const L = clusterMap.get(e.leftClusterId)!;
      const R = clusterMap.get(e.rightClusterId)!;

      events.push({
        id: `${chr}-${e.leftCoord}-${e.rightCoord}`,
        chr,
        leftClusterId: e.leftClusterId,
        rightClusterId: e.rightClusterId,
        leftCoord: e.leftCoord,
        rightCoord: e.rightCoord,
        leftSupport: L.support,
        rightSupport: R.support,
        spanningReads: e.spanningReads,
        inferredInsertSize: e.genomicSpan,
      });
    }

    // Emit unpaired genome->plasmid anchors
    for (const L of genomeToPlasmid) {
      if (usedLeft.has(L.id)) continue;

      events.push({
        id: `${chr}-${L.consensus}-singleL`,
        chr,
        leftClusterId: L.id,
        rightClusterId: "",
        leftCoord: L.consensus,
        rightCoord: L.consensus,
        leftSupport: L.support,
        rightSupport: 0,
        spanningReads: [],
        inferredInsertSize: undefined,
      });
    }

    // Emit unpaired plasmid->genome anchors
    for (const R of plasmidToGenome) {
      if (usedRight.has(R.id)) continue;

      events.push({
        id: `${chr}-${R.consensus}-singleR`,
        chr,
        leftClusterId: "",
        rightClusterId: R.id,
        leftCoord: R.consensus,
        rightCoord: R.consensus,
        leftSupport: 0,
        rightSupport: R.support,
        spanningReads: [],
        inferredInsertSize: undefined,
      });
    }
  }

  return {
    simpleInsertions: events,
    allEdges: [],
  };
}
