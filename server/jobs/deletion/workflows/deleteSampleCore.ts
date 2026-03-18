import { cascadeDelete } from "../cascade/executor";
import { withProjectLock } from "../primitives/projectLock";

export async function deleteSampleCore(sampleId: string) {
  return await withProjectLock(sampleId, async () => {
    const results = await cascadeDelete("sample", sampleId);
    return {
      deletedSamples: results.deletedSamples,
      deletedJobs: results.deletedJobs,
      deletedJobRuns: results.deletedJobRuns,
      deletedArtifacts: results.deletedArtifacts,
    }
  });
}
