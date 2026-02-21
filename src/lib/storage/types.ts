export type UploadType =
  | "sample"
  | "reference_assembly"
  | "reference_annotation";

export type StoreFileInput = {
  uploadType: UploadType;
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
