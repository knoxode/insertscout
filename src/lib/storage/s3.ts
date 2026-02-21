
import { StorageProvider } from "@/src/lib/storage/types";
export const s3StorageProvider: StorageProvider = {
  async storeFile({ projectId, uploadId, file }) {
    // Stream to S3
    // Compute checksum
    // Return S3 object key
  },
};
