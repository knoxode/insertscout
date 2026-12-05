import type { CascadeResult } from "@insertscout/core/jobs/types";
import type { CascadeNode } from "./graph";
import { cascadeHandlers } from "./handlers";



export async function cascadeDelete(
  node: CascadeNode,
  id: string
): Promise<CascadeResult> {
  const handler = cascadeHandlers[node];

  if (!handler) {
    throw new Error(`No handler for node ${node}`);
  }

  // 1. recurse into children
  const children = await handler.getChildren(id);

  const result: CascadeResult = {
    deletedProjects: 0,
    deletedSamples: 0,
    deletedJobs: 0,
    deletedJobRuns: 0,
    deletedArtifacts: 0,
  };

  for (const child of children) {
    const childResult = await cascadeDelete(child.type, child.id);

    // accumulate
    result.deletedProjects += childResult.deletedProjects;
    result.deletedSamples += childResult.deletedSamples;
    result.deletedJobs += childResult.deletedJobs;
    result.deletedJobRuns += childResult.deletedJobRuns;
    result.deletedArtifacts += childResult.deletedArtifacts;
  }

  // 2. delete self
  await handler.delete(id);

  // 3. increment self count
  switch (node) {
    case "project":
      result.deletedProjects++;
      break;
    case "sample":
      result.deletedSamples++;
      break;
    case "job":
      result.deletedJobs++;
      break;
    case "jobRun":
      result.deletedJobRuns++;
      break;
    case "artifact":
      result.deletedArtifacts++;
      break;
  }

  return result;
}
