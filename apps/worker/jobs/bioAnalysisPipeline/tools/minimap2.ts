export function buildMinimap2Args({
  referencePath,
  fastqPath,
  threads
}: {
  referencePath: string;
  fastqPath: string;
  threads: number;
}) {
  return [
    "-ax", "map-ont",
    "--secondary=yes",
    "--eqx",                // preserves exact match vs mismatch in CIGAR
    "-A", "2",
    "-B", "4",
    "-O", "6,24",
    "-E", "2,1",
    "-k", "9",
    "-w", "2",
    "-I", process.env.MINIMAP2_MAX_INDEX ?? "1G",
    "-t", threads.toString(),
    referencePath,
    fastqPath,
  ];
}
/**
 * Permissive PAF alignment for short soft-clipped tails. The primary
 * alignment uses a chaining score that can hide a 20-50 bp genomic flank;
 * rescue lowers it so short flanks can still be placed.
 */
export function buildMinimap2RescueArgs({
  referencePath,
  queryFastaPath,
  threads,
}: {
  referencePath: string;
  queryFastaPath: string;
  threads: number;
}) {
  return [
    "-x", "map-ont",
    "-c",
    "--secondary=no",
    "-A", "2",
    "-B", "4",
    "-O", "6,24",
    "-E", "2,1",
    "-k", "9",
    "-w", "2",
    "-m", "20",
    "-I", process.env.MINIMAP2_MAX_INDEX ?? "1G",
    "-t", threads.toString(),
    referencePath,
    queryFastaPath,
  ];
}

export function buildMinmap2ToPAFArgs({
  referencePath,
  fastqPath,
  threads
}: {
  referencePath: string;
  fastqPath: string;
  threads: number;
}) {
  return [
    "-x", "map-ont",
    "-c",
    "--secondary=yes",
    "-A", "2",
    "-B", "4",
    "-O", "6,24",
    "-E", "2,1",
    "-k", "9",
    "-w", "2",
    "-I", process.env.MINIMAP2_MAX_INDEX ?? "1G",
    "-t", threads.toString(),
    referencePath,
    fastqPath,
  ];
}
