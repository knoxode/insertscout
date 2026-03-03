export type UploadType =
  | "sample"
  | "genome"
  | "annotation"
  | "tdna"
  ;

export type StoreFileInput = {
  uploadType: UploadType;
  uploadId?: string;
  projectId?: string;
  userId?: string;
  entityId: string;
  originalFilename: string;
  file: File;
};

export type StoreFileResult = {
  storedPath: string;
  checksum: string;
};

export interface StorageProvider {
  storeFile(input: StoreFileInput): Promise<StoreFileResult>;

  storeJobFile(
    jobId: string,
    filename: string,
    file: File
  ): Promise<StoreFileResult>;
}

export interface StorageBackend {
  uploadStream(destinationPath: string, stream: NodeJS.ReadableStream, opts?: { mode?: number }): Promise<void>;
  uploadBuffer?(destinationPath: string, buffer: Buffer, opts?: { mode?: number }): Promise<void>;

  // atomic finalize ops
  rename?(fromPath: string, toPath: string): Promise<void>; // preferred for local
  copy?(fromPath: string, toPath: string): Promise<void>; // used by object stores
  delete?(path: string): Promise<void>;

  exists?(path: string): Promise<boolean>;
  urlFor?(path: string, opts?: { expiresInSeconds?: number }): Promise<string>;
}
