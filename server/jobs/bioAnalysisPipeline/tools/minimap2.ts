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
    "-A", "2",
    "-B", "4",
    "-O", "6,24",
    "-E", "2,1",
    "-k", "9",
    "-w", "2",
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
    "--secondary=no",
    "-A", "2",
    "-B", "4",
    "-O", "6,24",
    "-E", "2,1",
    "-k", "9",
    "-w", "2",
    "-t", threads.toString(),
    referencePath,
    fastqPath,
  ];
}
