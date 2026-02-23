export type UploadType =
  | "sample"
  | "genome"
  | "annotation"
  | "tdna";

export type StoreFileInput = {
  uploadType: UploadType;
  uploadId?: string;
  projectId: string;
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
}
