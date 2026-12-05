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
