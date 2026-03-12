import fs from "fs/promises";
import { IndexGenomeAnnotationInput, IndexResult } from "./types";
import { loadAnnotation, setIndexProcessing, setIndexCompleted, setIndexFailed } from "./dbTransitions";
import { materialize } from "./materialize";
import { compressGzip } from "./compress";
import { runTabix } from "./tabix";
import { uploadIndexAndGz } from "./upload";

/**
 * High-level orchestrator. Composes small steps.
 */
export async function indexGenomeAnnotationOrchestrator(opts: IndexGenomeAnnotationInput): Promise<IndexResult> {
  const { annotationId } = opts;

  const annotation = await loadAnnotation(annotationId);
  if (!annotation) throw new Error(`annotation ${annotationId} not found`);

  // short-circuit if already indexed
  if (annotation.indexStatus === "COMPLETED" && annotation.indexPath) {
    return { gzPath: annotation.annotationPath, indexPath: annotation.indexPath };
  }

  await setIndexProcessing(annotationId);

  const { tmpDir, localPath } = await materialize(annotation.annotationPath, annotationId);

  const gzLocal = `${localPath}.gz`;
  const tbiLocal = `${gzLocal}.tbi`;

  try {
    await compressGzip(localPath, gzLocal);
    await runTabix(gzLocal, annotation.format);

    const uploaded = await uploadIndexAndGz({ annotationId, gzLocal, tbiLocal });

    await setIndexCompleted(annotationId, uploaded.indexPath);

    return { gzPath: uploaded.gzPath, indexPath: uploaded.indexPath };
  } catch (err: any) {
    await setIndexFailed(annotationId, err instanceof Error ? err.stack ?? err.message : String(err));
    throw err;
  } finally {
    // cleanup
    try {
      await fs.rm(tmpDir, { recursive: true, force: true });
    } catch (e) {
      console.warn("cleanup failed", e);
    }
  }
}
