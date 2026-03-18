import type { Readable } from "stream";

export type UploadType =
  | "sample"
  | "job_artifact"
  | "genome"
  | "annotation"
  | "tdna"
  | "combined_reference"
  ;

export type FileSource =
  | { kind: "path"; path: string; sizeBytes: number }
  | { kind: "stream"; stream: Readable; sizeBytes: number }
  | { kind: "file"; file: File; sizeBytes: number };

export type StoreFileInput = {
  uploadType: UploadType;
  uploadId?: string;
  projectId?: string;
  userId?: string;
  entityId: string;
  jobRunId?: string;
  originalFilename: string;
  source: FileSource;
};

export type StoreFileResult = {
  storedPath: string;
  checksum: string;
};

export interface StorageProvider {
  storeFile(input: StoreFileInput): Promise<StoreFileResult>;
  materializeToLocalPath(storedPath: string): Promise<string>;
  readText(storedPath: string): Promise<string>;
  delete(storedPath: string): Promise<string>;
  getPublicUrl(
    storedPath: string,
    options?: { expiresIn?: number }
  ): Promise<string>;
}

export interface StorageBackend {
  uploadStream(destinationPath: string, stream: Readable, opts?: { mode?: number }): Promise<void>;
  uploadBuffer?(destinationPath: string, buffer: Buffer, opts?: { mode?: number }): Promise<void>;

  // atomic finalize ops
  rename?(fromPath: string, toPath: string): Promise<void>; // preferred for local
  copy?(fromPath: string, toPath: string): Promise<void>; // used by object stores
  delete?(path: string): Promise<void>;

  exists(path: string): Promise<boolean>;
  urlFor?(path: string, opts?: { expiresInSeconds?: number }): Promise<string>;
  getAbsolutePath?(path: string): string;
}
