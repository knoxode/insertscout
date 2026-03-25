export function buildSamtoolsViewArgs() {
    return ["view", "-bS", "-"];
}
export function buildSamtoolsReadStartArgs(bamPath) {
    return ["view", "-F", "4", bamPath];
}
export function buildSamtoolsSortArgs({ outputPath, threads, }) {
    return [
        "sort",
        "-@", threads.toString(),
        "-o", outputPath,
    ];
}
export function buildSamtoolsIndexArgs(bamPath) {
    return ["index", bamPath];
}
export function buildSamtoolsFaidxArgs(fastaPath, indexPath) {
    if (indexPath) {
        return ["faidx", fastaPath, "--fai-idx", indexPath];
    }
    return ["faidx", fastaPath];
}
export function buildsamtoolsDropUnmappedArgs(bamPath) {
    return ["view", "-F", "4", "-b", bamPath];
}
