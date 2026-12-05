import type { UploadType } from "@insertscout/storage";

export type {
  GenomeAnnotationMeta,
  GenomeFastaMeta,
  TdnaFastaMeta,
} from "@insertscout/db/operations/uploads";

export type ValidatedUploadFile = {
  originalName: string;
  extension: string;
  size: number;
  checksum: string;
  file: File;
};

export type FileUploadValidationOptions = {
  maxFiles?: number;
  maxFileSizeBytes?: number;
  allowedExtensions?: string[]; // Normalized with leading dot and lowercased
  fasta?: boolean;
  singleFasta?: boolean;
};

export type BaseUploadConfig = {
  files: File[];
  projectId?: string;
  userId: string;

  validate: (files: File[]) => Promise<ValidatedUploadFile[]>;

  storageNamespace: UploadType;

  insertRow: (args: {
    originalName: string;
    size: number;
    checksum: string;
  }) => Promise<{ id: string }>;

  updateAfterStore: (args: {
    id: string;
    storedPath: string;
  }) => Promise<void>;

  finalize?: (args: { id: string }) => Promise<void>;

  revalidate?: string;
};
