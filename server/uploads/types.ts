import { UploadType } from "@/lib/storage/types";
import { referenceUploads } from "@/db/schema";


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
};

export type GenomeFastaFinalizeArgs = {
  type: "GENOME_FASTA";
  uploadId: string;
  metadata: {
    name: string;
    version?: string;
    species?: string;
  };
};

export type GenomeAnnotationFinalizeArgs = {
  type: "GENOME_ANNOTATION";
  uploadId: string;
  metadata: {
    name: string;
    version?: string;
    assemblyId: string;
  };
};

export type TdnaFastaFinalizeArgs = {
  type: "TDNA_FASTA";
  uploadId: string;
  metadata: {
    name: string;
    version?: string;
  };
};
/* ============================================================
   Discriminated Union for Finalization Arguments
   ============================================================ */
export type FinalizeReferenceArgs =
  | GenomeFastaFinalizeArgs
  | GenomeAnnotationFinalizeArgs
  | TdnaFastaFinalizeArgs;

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


export type GenomeFastaMeta = {
  name: string;
  version?: string;
  species?: string;
};

export type TdnaFastaMeta = {
  name: string;
  version?: string;
  // no species
};

export type GenomeAnnotationMeta = {
  name: string;
  version?: string;
  assemblyId: string;
};
// DB enum-derived type
export type ReferenceUploadType =
  typeof referenceUploads.$inferInsert["type"];

