import type { JobHandler } from "../types";
import { withProjectLock } from "../deletion/primitives/projectLock";
import { deleteProjectCore } from "../deletion/workflows/deleteProjectCore";
import { deleteSampleCore } from "../deletion/workflows/deleteSampleCore";


export const deleteProjectHandler: JobHandler<"delete-project"> =
  async ({ payload }) => {
    return withProjectLock(payload.projectId, async () => {
      return deleteProjectCore(payload.projectId);
    });
  };


export const deleteSampleHandler: JobHandler<"delete-sample"> =
  async ({ payload }) => {
    return withProjectLock(payload.sampleId, async () => {
      return deleteSampleCore(payload.sampleId);
    });
  };
