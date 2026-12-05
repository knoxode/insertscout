import { cascadeDelete } from "../cascade/executor";

export async function deleteSample(sampleId: string) {
  return cascadeDelete("sample", sampleId);
}
