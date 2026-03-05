import { Junction, JunctionCluster, JunctionType } from "./types";

export type ClusterOpts = {
  clusterWindow?: number; // bp
  minSupport?: number;    // min unique reads
  maxJunctionsPerCluster?: number;
};

export function clusterJunctions(
  junctions: Junction[],
  opts: ClusterOpts = {}
): JunctionCluster[] {

  const clusterWindow = opts.clusterWindow ?? 50;
  const minSupport = opts.minSupport ?? 2;
  const maxJunctionsPerCluster = opts.maxJunctionsPerCluster ?? 200;

  // group by chr + breakpoint type (genome->plasmid OR plasmid->genome)
  const byKey = new Map<string, Junction[]>();
  for (const j of junctions) {
    const key = `${j.genomeChr}::${j.type}`;
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key)!.push(j);
  }

  const clusters: JunctionCluster[] = [];

  for (const [key, arr] of byKey.entries()) {
    const [chr, typeStr] = key.split("::");
    const type = typeStr as JunctionType;

    // Sort by genomic coordinate
    arr.sort((a, b) => a.genomeCoord - b.genomeCoord);

    let curJunctions: Junction[] = [];
    let curReads = new Set<string>(); //readId that was associated with each junction held in a set.

    const finalizeCluster = () => {
      if (curReads.size >= minSupport) {
        const coords = curJunctions
          .map(j => j.genomeCoord)
          .sort((a, b) => a - b);

        const median =
          coords[Math.floor(coords.length / 2)];

        clusters.push({
          id: `${chr}:${median}:${type}`,
          chr,
          type,
          start: coords[0],
          end: coords[coords.length - 1],
          consensus: median,
          junctions: [...curJunctions],
          support: curReads.size,
          reads: [...curReads],
        });
      }
    };

    // For junction type found on a chromosome
    for (const j of arr) {
      //Adds the current junction to the curJunctions array.
      if (curJunctions.length === 0) {
        curJunctions = [j];
        curReads = new Set([j.readId]);
        continue;
      }

      // compute current median
      const coords = curJunctions
        .map(x => x.genomeCoord)
        .sort((a, b) => a - b);
      const median =
        coords[Math.floor(coords.length / 2)];

      if (Math.abs(j.genomeCoord - median) <= clusterWindow) {
        curJunctions.push(j);
        curReads.add(j.readId);

        if (curJunctions.length > maxJunctionsPerCluster) {
          curJunctions.length = maxJunctionsPerCluster;
        }
      } else {
        finalizeCluster();
        curJunctions = [j];
        curReads = new Set([j.readId]);
      }
    }

    if (curJunctions.length > 0) {
      finalizeCluster();
    }
  }
  return clusters;
}
