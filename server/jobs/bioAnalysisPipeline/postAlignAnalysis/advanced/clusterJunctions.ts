import { Junction, JunctionCluster, JunctionType } from "./../types";

export type ClusterOpts = {
  clusterWindow?: number; // bp
  minSupport?: number;    // min unique reads
  maxJunctionsPerCluster?: number;
};

export function clusterJunctions(
  junctions: Junction[],
  opts: ClusterOpts = {}
): JunctionCluster[] {
  const clusterWindow = opts.clusterWindow ?? 500;
  const minSupport = opts.minSupport ?? 2;
  const maxJunctionsPerCluster = opts.maxJunctionsPerCluster ?? 400;

  // group by chr + type
  const byKey = new Map<string, Junction[]>();
  for (const j of junctions) {
    const key = `${j.genomeChr}::${j.type}`;
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key)!.push(j);
  }

  const clusters: JunctionCluster[] = [];

  for (const [key, arr] of byKey.entries()) {
    // parse chr and type back
    const [chr, typeStr] = key.split("::");
    const type = typeStr as JunctionType;

    arr.sort((a, b) => a.genomeCoord - b.genomeCoord);

    let cur: JunctionCluster | null = null;

    for (const j of arr) {
      if (!cur) {
        cur = {
          id: `${chr}:${j.genomeCoord}:${type}`,
          chr,
          type,
          start: j.genomeCoord,
          end: j.genomeCoord,
          junctions: [j],
          support: 1,
          reads: [j.readId],
        };
        continue;
      }

      if (j.genomeCoord <= cur.end + clusterWindow) {
        cur.junctions.push(j);
        cur.end = Math.max(cur.end, j.genomeCoord);
        cur.start = Math.min(cur.start, j.genomeCoord);
        if (!cur.reads.includes(j.readId)) {
          cur.reads.push(j.readId);
          cur.support = cur.reads.length;
        }

        if (cur.junctions.length > maxJunctionsPerCluster) {
          cur.junctions.length = maxJunctionsPerCluster;
        }
        continue;
      }

      // finalize cur
      if (cur.support >= minSupport) clusters.push(cur);

      // start new cluster
      cur = {
        id: `${chr}:${j.genomeCoord}:${type}`,
        chr,
        type,
        start: j.genomeCoord,
        end: j.genomeCoord,
        junctions: [j],
        support: 1,
        reads: [j.readId],
      };
    }

    if (cur && cur.support >= minSupport) clusters.push(cur);
  }

  return clusters;
}
