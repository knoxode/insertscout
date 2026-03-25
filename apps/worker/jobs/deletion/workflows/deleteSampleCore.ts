import { cascadeDelete } from "../cascade/executor";
import { withProjectLock } from "../locks/projectLock";

export async function deleteSample(sampleId: string) {
  return withProjectLock(sampleId, async () => {
    return cascadeDelete("sample", sampleId);
  });
}
