import type { SampleUploadStatus } from "@insertscout/db/queries/domain";

export type { SampleUploadStatus } from "@insertscout/db/queries/domain";

export type SampleAggregate = {
  id: string;
  projectId: string;
  status: SampleUploadStatus;
  deletedAt: Date | null;
};
