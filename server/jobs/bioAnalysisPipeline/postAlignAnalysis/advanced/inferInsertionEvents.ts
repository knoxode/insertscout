import { JunctionCluster, InsertionEvent } from "./../types";

export type InferOpts = {
  maxPairDistance?: number; // maximum genomic distance between paired clusters (bp)
  requireSpanningReads?: boolean; // if true, only accept pairs with at least one spanning read
  minSpanningReads?: number; // if requireSpanningReads true, minimal spanning read count
};

export function inferInsertionEvents(
  clusters: JunctionCluster[],
  opts: InferOpts = {}
): InsertionEvent[] {
  const maxPairDistance = opts.maxPairDistance ?? 10000;
  const requireSpanningReads = opts.requireSpanningReads ?? false;
  const minSpanningReads = opts.minSpanningReads ?? 1;

  // separate left (genome->plasmid) and right (plasmid->genome)
  const leftClusters = clusters.filter(c => c.type === "genome->plasmid");
  const rightClusters = clusters.filter(c => c.type === "plasmid->genome");

  // index right clusters by chr for faster lookup
  const rightByChr = new Map<string, JunctionCluster[]>();
  for (const rc of rightClusters) {
    if (!rightByChr.has(rc.chr)) rightByChr.set(rc.chr, []);
    rightByChr.get(rc.chr)!.push(rc);
  }
  // sort right clusters by start to facilitate nearest search
  for (const arr of rightByChr.values()) arr.sort((a, b) => a.start - b.start);

  const events: InsertionEvent[] = [];

  for (const lc of leftClusters) {
    const chr = lc.chr;
    const candidates = rightByChr.get(chr);
    if (!candidates || candidates.length === 0) continue;

    // use cluster center for distance calc (could use median)
    const lCenter = Math.round((lc.start + lc.end) / 2);

    // find candidate right clusters within maxPairDistance of left center
    // linear scan (clusters usually few); for large numbers optimize with binary search
    let best: { rc: JunctionCluster; dist: number } | null = null;

    for (const rc of candidates) {
      const rCenter = Math.round((rc.start + rc.end) / 2);
      const dist = Math.abs(rCenter - lCenter);
      if (dist > maxPairDistance) continue;
      if (!best || dist < best.dist) best = { rc, dist };
    }

    if (!best) continue;

    const rc = best.rc;

    // compute spanning reads as intersection of read lists
    const spanningReads = lc.reads.filter(rid => rc.reads.includes(rid));

    if (requireSpanningReads && spanningReads.length < minSpanningReads) continue;

    const ev: InsertionEvent = {
      id: `${chr}:${lc.start}-${rc.end}`,
      chr,
      leftClusterId: lc.id,
      rightClusterId: rc.id,
      leftCoord: Math.round((lc.start + lc.end) / 2),
      rightCoord: Math.round((rc.start + rc.end) / 2),
      leftSupport: lc.support,
      rightSupport: rc.support,
      spanningReads,
      inferredInsertSize: Math.round((rc.start + rc.end) / 2 - (lc.start + lc.end) / 2),
    };

    events.push(ev);
  }

  return events;
}
