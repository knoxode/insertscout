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

export class ProjectTransitionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProjectTransitionError";
  }
}
