import type { JobHandler } from "@insertscout/core/jobs/types";
import { withProjectLock } from "../deletion/locks/projectLock";
import { deleteProject } from "../deletion/workflows/deleteProjectCore";
import { deleteSample } from "../deletion/workflows/deleteSampleCore";


export const deleteProjectHandler: JobHandler<"delete-project"> =
  async ({ payload }) => {
    return withProjectLock(payload.projectId, async () => {
      return deleteProject(payload.projectId);
    });
  };


export const deleteSampleHandler: JobHandler<"delete-sample"> =
  async ({ payload }) => {
    return withProjectLock(payload.sampleId, async () => {
      return deleteSample(payload.sampleId);
    });
  };
