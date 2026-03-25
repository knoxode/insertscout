export function buildSamtoolsViewArgs() {
  return ["view", "-bS", "-"];
}

export function buildSamtoolsReadStartArgs(bamPath: string) {
  return ["view", "-F", "4", bamPath];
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

export function buildSamtoolsFaidxArgs(
  fastaPath: string,
  indexPath?: string
) {
  if (indexPath) {
    return ["faidx", fastaPath, "--fai-idx", indexPath];
  }

  return ["faidx", fastaPath];
}

export function buildsamtoolsDropUnmappedArgs(bamPath: string) {
  return ["view", "-F", "4", "-b", bamPath];
}
