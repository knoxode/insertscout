import type { CascadeNode } from "./graph";

import { getJobs } from "../primitives/getJobs";
import getJobRunsForJob from "../primitives/getJobRuns";
import { deleteArtifactById } from "../primitives/artifacts";
import getArtifactRowsForJobRun from "../primitives/getArtifacts";
import { safeDBDelete } from "../primitives/safeDBDelete";
import { jobRuns, jobs, projects } from "@/db";
import { deleteSampleUploadById } from "../primitives/deleteSamples";

type CascadeChild = {
  type: CascadeNode;
  id: string;
};

type Handler = {
  getChildren: (id: string) => Promise<CascadeChild[]>;
  delete: (id: string) => Promise<void>;
};

export const cascadeHandlers: Record<CascadeNode, Handler> = {

  artifact: {
    async getChildren() {
      return [];
    },
    async delete(artifactId) {
      //deletes the DB layer and artifact files
      await deleteArtifactById(artifactId);
    },
  },

  jobRun: {
    async getChildren(jobRunId) {
      const artifactIds = await getArtifactRowsForJobRun(jobRunId);

      return artifactIds.map(id => ({ type: "artifact", id }));
    },
    async delete(jobRunId) {
      const didDelete = await safeDBDelete(jobRuns, jobRuns.id, jobRuns.deletedAt, jobRunId);
      if (!didDelete) return;
    },
  },

  job: {
    async getChildren(jobId) {
      const jobRunIds = await getJobRunsForJob(jobId);
      return jobRunIds.map(id => ({ type: "jobRun", id }));
    },
    async delete(jobId) {
      const didDelete = await safeDBDelete(jobs, jobs.id, jobs.deletedAt, jobId);
      if (!didDelete) return;
    },
  },

  sample: {
    async getChildren(sampleId) {
      const jobIds = await getJobs(sampleId, "sample");
      return jobIds.map(id => ({ type: "job", id }));
    },
    async delete(sampleId) {
      await deleteSampleUploadById(sampleId);
      // delete sample
    },
  },

  project: {
    async getChildren(projectId) {
      const jobIds = await getJobs(projectId, "project");
      return jobIds.map(id => ({ type: "job", id }));
    },
    async delete(projectId) {
      const didDelete = await safeDBDelete(projects, projects.id, projects.deletedAt, projectId);
      if (!didDelete) return;
    },
  },
};
