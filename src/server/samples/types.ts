export type SampleUploadStatus =
  | "UPLOADING"
  | "READY"
  | "FAILED"
  | "DELETING"
  | "DELETED";

export type SampleAggregate = {
  id: string;
  projectId: string;
  status: SampleUploadStatus;
  deletedAt: Date | null;
};

export class SampleTransitionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SampleTransitionError";
  }
}
