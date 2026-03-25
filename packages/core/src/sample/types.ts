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

