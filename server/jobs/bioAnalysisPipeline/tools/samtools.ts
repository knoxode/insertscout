export function buildSamtoolsViewArgs() {
  return ["view", "-bS", "-"];
}

export function buildSamtoolsSortArgs({
  outputPath,
  threads,
}: {
  outputPath: string;
  threads: number;
}) {
  return [
    "sort",
    "-@", threads.toString(),
    "-o", outputPath,
  ];
}

export function buildSamtoolsIndexArgs(bamPath: string) {
  return ["index", bamPath];
}

export function buildsamtoolsDropUnmappedArgs(bamPath: string) {
  return ["view", "-F", "4", "-b", bamPath];
}
