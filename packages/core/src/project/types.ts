import type { ProjectStatus } from "@insertscout/db/queries/domain";

export type {
  ProjectAggregate,
  ProjectConfiguration,
  ProjectStatus,
  SampleSummary,
  SampleUploadStatus,
} from "@insertscout/db/queries/domain";

export type ProjectReadiness = {
  isReady: boolean;
  hasSamples: boolean;
  hasGenome: boolean;
  hasTdna: boolean;
};

export type ProjectBase = {
  id: string;
  name: string;
  description: string | null;
  createdAt: Date;
  completedAt: Date;
  status: ProjectStatus;
};
