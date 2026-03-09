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

  // group by chr::strand
  const groups = new Map<string, Breakpoint[]>();
  for (const b of raw) {
    const key = `${b.chr}::${b.strand}`;
    const arr = groups.get(key) ?? [];
    arr.push(b);
    groups.set(key, arr);
  }

  const loci: CollapsedBreakpoint[] = [];

  for (const [key, hits] of groups.entries()) {
    // sort by position ascending
    hits.sort((a, b) => a.position - b.position);

    // sliding cluster
    let cluster: Breakpoint[] = [hits[0]];

    const flushCluster = () => {
      if (cluster.length === 0) return;
      const chr = cluster[0].chr;
      const strand = cluster[0].strand as "+" | "-";
      const positions = cluster.map((c) => c.position).sort((a, b) => a - b);

      // median representative
      const n = positions.length;
      const mid = Math.floor((n - 1) / 2);
      const rep =
        n % 2 === 1
          ? positions[mid]
          : Math.floor((positions[mid] + positions[mid + 1]) / 2);

      // dedupe supporting reads (in case a read contributes >1 identical breakpoint)
      const supportingReads = Array.from(new Set(cluster.map((c) => c.readId)));

      loci.push({
        chr,
        strand,
        position: rep,
        positions,
        supportingReads,
        support: supportingReads.length
      });

      cluster = [];
    };

    for (let i = 1; i < hits.length; i++) {
      const prev = cluster[cluster.length - 1];
      const cur = hits[i];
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
