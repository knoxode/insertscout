export type SampleUploadStatus =
  | "UPLOADING"
  | "READY"
  | "FAILED"
  | "DELETING"
  | "DELETED";

export type SampleSummary = {
  id: string;
  status: SampleUploadStatus;
  deletedAt: Date | null;
};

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
  status:
  | "ARCHIVED"
  | "DRAFT"
  | "ANALYSIS_RUNNING"
  | "ANALYSIS_COMPLETE"
  | "ANALYSIS_FAILED";
};

export type ProjectStatus =
  | "DRAFT"
  | "ANALYSIS_RUNNING"
  | "ANALYSIS_COMPLETE"
  | "ANALYSIS_FAILED"
  | "ARCHIVED";

export type ProjectConfiguration = {
  genomeAssemblyId: string | null;
  tdnaAssemblyId: string | null;
  annotationId: string | null;
  parametersJson: Record<string, unknown>;
};

export type ProjectAggregate = {
  id: string;
  status: ProjectStatus;
  configuration: ProjectConfiguration;
};
