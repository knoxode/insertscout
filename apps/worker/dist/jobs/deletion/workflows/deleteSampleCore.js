import { cascadeDelete } from "../cascade/executor";
import { withProjectLock } from "../locks/projectLock";
export async function deleteSample(sampleId) {
    return withProjectLock(sampleId, async () => {
        return cascadeDelete("sample", sampleId);
    });
}
