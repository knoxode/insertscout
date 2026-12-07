/**
 * Single spelling of the domain vocabulary used by the database, API, worker
 * and UI. Status values must stay in sync with the `pgEnum` definitions in
 * `packages/db/src/schema.ts`.
 */

export const JOB_STATUS = [
  "RETRYING",
  "PENDING",
  "RUNNING",
  "FAILED",
  "COMPLETED",
] as const;

export const JOB_RUN_STATUS = ["RUNNING", "FAILED", "COMPLETED"] as const;

export const PROJECT_STATUS = [
  "ARCHIVED",
  "DRAFT",
  "ANALYSIS_RUNNING",
  "ANALYSIS_COMPLETE",
  "ANALYSIS_FAILED",
] as const;

export const SAMPLE_UPLOAD_STATUS = [
  "UPLOADING",
  "READY",
  "FAILED",
  "DELETING",
  "DELETED",
] as const;

export const REFERENCE_PROVENANCE = ["SYSTEM", "USER", "EXTERNAL"] as const;

export const REFERENCE_SCOPE = ["GLOBAL", "PRIVATE"] as const;

export const USER_ROLE = ["user", "admin", "developer"] as const;

export const ARTIFACT_TYPE = [
  "BAM",
  "BAI",
  "INSERTION_JSON",
  "MANIFEST",
  "LOG",
  "OTHER",
] as const;

export const ANNOTATION_FORMAT = ["GTF", "GFF3", "BED"] as const;

export const REFERENCE_UPLOAD_TYPE = [
  "GENOME_FASTA",
  "GENOME_ANNOTATION",
  "TDNA_FASTA",
] as const;

export type JobStatus = (typeof JOB_STATUS)[number];
export type JobRunStatus = (typeof JOB_RUN_STATUS)[number];
export type ProjectStatus = (typeof PROJECT_STATUS)[number];
export type SampleUploadStatus = (typeof SAMPLE_UPLOAD_STATUS)[number];
export type ReferenceProvenance = (typeof REFERENCE_PROVENANCE)[number];
export type ReferenceScope = (typeof REFERENCE_SCOPE)[number];
export type UserRole = (typeof USER_ROLE)[number];
export type ArtifactType = (typeof ARTIFACT_TYPE)[number];
export type AnnotationFormat = (typeof ANNOTATION_FORMAT)[number];
export type ReferenceUploadType = (typeof REFERENCE_UPLOAD_TYPE)[number];

/** Human-readable labels; the enum values themselves are not UI copy. */
export const STATUS_LABEL: Record<
  JobStatus | JobRunStatus | ProjectStatus | SampleUploadStatus,
  string
> = {
  RETRYING: "Retrying",
  PENDING: "Pending",
  RUNNING: "Running",
  FAILED: "Failed",
  COMPLETED: "Completed",
  ARCHIVED: "Archived",
  DRAFT: "In Preparation",
  ANALYSIS_RUNNING: "Analysis Running",
  ANALYSIS_COMPLETE: "Analysis Complete",
  ANALYSIS_FAILED: "Analysis Failed",
  UPLOADING: "Uploading",
  READY: "Ready",
  DELETING: "Deleting",
  DELETED: "Deleted",
};

export const PROVENANCE_LABEL: Record<ReferenceProvenance, string> = {
  SYSTEM: "System",
  USER: "User",
  EXTERNAL: "External",
};

export const ROLE_LABEL: Record<UserRole, string> = {
  user: "User",
  admin: "Admin",
  developer: "Developer",
};

export const SCOPE_LABEL: Record<ReferenceScope, string> = {
  GLOBAL: "Global",
  PRIVATE: "Private",
};

export const ENTITY_LABEL = {
  project: "Project",
  sample: "Sample",
  job: "Job",
  run: "Run",
  genome: "Genome Assembly",
  annotation: "Genome Annotation",
  tdna: "T-DNA Construct",
} as const;
