import { sanitizeSegment } from "../utils";
import { uploadWithChecksum } from "./uploadWithChecksum";
import { finalizeUpload } from "./finalizeUpload";
import { TMP_SUFFIX } from "../constants";
import crypto from "crypto";
import type { StorageBackend } from "@/lib/storage/types";

export async function storeJobFile(
  backend: StorageBackend,
  jobId: string,
  filename: string,
  file: File
): Promise<{ storedPath: string; checksum: string }> {
  const safeJobId = sanitizeSegment(jobId);
  const safeFilename = filename.replace(/[^a-zA-Z0-9._-]/g, "");

  const destFinal = `jobs/${safeJobId}/${safeFilename}`;
  const destTemp = `${destFinal}${TMP_SUFFIX}-${crypto
    .randomBytes(6)
    .toString("hex")}`;

  const { checksum } = await uploadWithChecksum(
    backend,
    file,
    destTemp
  );

  await finalizeUpload(backend, destTemp, destFinal);

  return { storedPath: destFinal, checksum };
}
