import { ProjectAggregate, SampleSummary, ProjectReadiness } from "@/src/server/projects/types";

export type ProjectReadinessResult = ProjectReadiness & {
  blockingReasons: string[];
};

export function computeProjectReadiness(
  project: ProjectAggregate,
  samples: SampleSummary[],
): ProjectReadinessResult {
  const readySamples = samples.filter(
    (s) => s.status === "READY" && !s.deletedAt,
  );

  const hasSamples = readySamples.length > 0;
  const hasGenome = !!project.configuration.genomeAssemblyId;
  const hasTdna = !!project.configuration.tdnaAssemblyId;

  const blockingReasons: string[] = [];

  if (!hasSamples) {
    blockingReasons.push("At least one READY sample is required.");
  }

  if (!hasGenome) {
    blockingReasons.push("A genome assembly must be selected.");
  }

  if (!hasTdna) {
    blockingReasons.push("A T-DNA assembly must be selected.");
  }

  const isReady = blockingReasons.length === 0;

  return {
    isReady,
    hasSamples,
    hasGenome,
    hasTdna,
    blockingReasons,
  };
}

