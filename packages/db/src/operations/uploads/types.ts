import type { referenceUploads } from "./../../schema";

export type GenomeFastaMeta = {
  name: string;
  version?: string;
  species?: string;
};

export type TdnaFastaMeta = {
  name: string;
  version?: string;
};

export type GenomeAnnotationMeta = {
  name: string;
  version?: string;
  assemblyId: string;
};

export type GenomeFastaFinalizeArgs = {
  type: "GENOME_FASTA";
  uploadId: string;
  metadata: GenomeFastaMeta;
};

export type GenomeAnnotationFinalizeArgs = {
  type: "GENOME_ANNOTATION";
  uploadId: string;
  metadata: GenomeAnnotationMeta;
};

export type TdnaFastaFinalizeArgs = {
  type: "TDNA_FASTA";
  uploadId: string;
  metadata: TdnaFastaMeta;
};

export type FinalizeReferenceArgs =
  | GenomeFastaFinalizeArgs
  | GenomeAnnotationFinalizeArgs
  | TdnaFastaFinalizeArgs;

export type ReferenceUploadType =
  typeof referenceUploads.$inferInsert["type"];
