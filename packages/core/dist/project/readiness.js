export function computeProjectReadiness(project, samples) {
    const readySamples = samples.filter((s) => s.status === "READY" && !s.deletedAt);
    const hasSamples = readySamples.length > 0;
    const hasGenome = !!project.configuration.genomeAssemblyId;
    const hasTdna = !!project.configuration.tdnaAssemblyId;
    const blockingReasons = [];
    const warnings = [];
    if (!hasSamples) {
        blockingReasons.push("No samples have been uploaded to this project.");
    }
    if (!hasGenome) {
        blockingReasons.push("A genome assembly must be selected.");
    }
    if (!hasTdna) {
        warnings.push("No Ti Plasmid selected. Insertion inference will be less precise.");
    }
    const isReady = blockingReasons.length === 0;
    return {
        isReady,
        hasSamples,
        hasGenome,
        hasTdna,
        blockingReasons,
        warnings
    };
}
