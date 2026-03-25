import fs from "fs/promises";
import path from "path";
import os from "os";
import { storageProvider } from "@insertscout/storage";

/**
 * materialize annotationPath to a stable local path inside a temp dir.
 * returns { tmpDir, localPath } where caller is responsible for cleanup.
 */
export async function materialize(annotationPath: string, annotationId: string) {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), `annotation-${annotationId}-`));
  const localPath = path.join(tmpDir, path.basename(annotationPath));
  const materialized = storageProvider.getLocalPath(annotationPath);
  await fs.copyFile(materialized, localPath);
  return { tmpDir, localPath };
}
