import type { Breakpoint, CollapsedBreakpoint } from "./types";
/**
 * Collapse raw breakpoints into loci by chr+strand, merging positions that are within
 * maxMergeDistance (inclusive). Representative position is the median of member positions.
 */
export function collapseBreakpoints(
  raw: Breakpoint[],
  maxMergeDistance = 50
): CollapsedBreakpoint[] {
  if (!raw || raw.length === 0) return [];

  // Cassette and backbone junctions are different biological findings even
  // when they land at the same coordinate, so keep them in separate groups.
  const groups = new Map<string, Breakpoint[]>();
  for (const b of raw) {
    const key = `${b.chr}::${b.strand}::${b.kind}`;
    const arr = groups.get(key) ?? [];
    arr.push(b);
    groups.set(key, arr);
  }

  const loci: CollapsedBreakpoint[] = [];

  for (const [key, hits] of groups.entries()) {
    // sort by position ascending
    hits.sort((a, b) => a.position - b.position);

    // sliding cluster
    const firstHit = hits[0];
    if (!firstHit) continue;

    let cluster: Breakpoint[] = [firstHit];

    const flushCluster = () => {
      if (cluster.length === 0) return;
      const chr = cluster[0]!.chr;
      const strand = cluster[0]!.strand as "+" | "-";
      const kind = cluster[0]!.kind;
      const positions = cluster.map((c) => c.position).sort((a, b) => a - b);

      // median representative
      const n = positions.length;
      if (n === 0) return;

      // median representative
      const mid = Math.floor((n - 1) / 2);
      const left = positions[mid];
      const right = positions[Math.floor(n / 2)];

      if (left === undefined || right === undefined) return;

      const rep =
        n % 2 === 1 ? left : Math.floor((left + right) / 2);

      // dedupe supporting reads (in case a read contributes >1 identical breakpoint)
      const supportingReads = Array.from(new Set(cluster.map((c) => c.readId)));
      const rescuedSupport = new Set(
        cluster.filter((c) => c.rescued).map((c) => c.readId),
      ).size;

      loci.push({
        chr,
        strand,
        position: rep,
        positions,
        supportingReads,
        support: supportingReads.length,
        kind,
        rescued: rescuedSupport > 0,
        rescuedSupport,
      });

      cluster = [];
    };

    for (let i = 1; i < hits.length; i++) {
      const prev = cluster[cluster.length - 1];
      const cur = hits[i];
      if (!prev || !cur) continue;
      if (Math.abs(cur.position - prev.position) <= maxMergeDistance) {
        cluster.push(cur);
      } else {
        flushCluster();
        cluster = [cur];
      }
    }
    flushCluster();
  }

  // deterministic ordering
  loci.sort((a, b) => {
    if (a.chr < b.chr) return -1;
    if (a.chr > b.chr) return 1;
    if (a.strand < b.strand) return -1;
    if (a.strand > b.strand) return 1;
    return a.position - b.position;
  });

  return loci;
}
