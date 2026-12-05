import fs from "fs/promises";
import path from "path";
import type { IndexGenomeAnnotationInput, IndexResult } from "@insertscout/core/jobs/types";
import { serializeError } from "@insertscout/logger";

import {
  loadAnnotation,
  setIndexProcessing,
  setIndexCompleted,
  setIndexFailed,
} from "@insertscout/db/operations/genomeAnnotations";
import { materialize } from "./materialize";
import { normalizeAnnotation } from "./normalizeAnnotation";
import { sortGFFwithGFF3sort } from "./sortUsingGenomeTools";
import { compressGzip } from "./compress";
import { runTabix } from "./tabix";
import { uploadIndexAndGz } from "./upload";
import { logger } from "../../worker/logger";

/**
 * High-level orchestrator. Composes small steps.
 */
export async function indexGenomeAnnotationOrchestrator(
  opts: IndexGenomeAnnotationInput
): Promise<IndexResult> {
  const { annotationId } = opts;

  logger.info({ annotationId }, "Index orchestrator started");

  const annotation = await loadAnnotation(annotationId);
  if (!annotation) {
    throw new Error(`annotation ${annotationId} not found`);
  }

  if (!annotation.ownerUserId) {
    throw new Error(`annotation ${annotationId} missing ownerUserId`);
  }

  logger.info(
    {
      annotationId,
      annotationPath: annotation.annotationPath,
      ownerUserId: annotation.ownerUserId,
    },
    "Loaded annotation",
  );

  /**
   * Extract storage entityId from the existing annotation path
   */
  const entityId = annotation.annotationPath.split("/")[2];

  /**
   * Preserve original filename
   */
  const baseFilename = path.basename(annotation.annotationPath);

  logger.info({ entityId, baseFilename }, "Derived identifiers");

  /**
   * Short-circuit if already indexed
   */
  if (annotation.indexStatus === "COMPLETED" && annotation.indexPath) {
    logger.info(
      { annotationId, indexPath: annotation.indexPath },
      "Annotation already indexed",
    );

    return {
      gzPath: annotation.annotationPath,
      indexPath: annotation.indexPath,
    };
  }

  await setIndexProcessing(annotationId);

  /**
   * Download annotation
   */
  const { tmpDir, localPath } = await materialize(
    annotation.annotationPath,
    annotationId
  );

  logger.info({ tmpDir, localPath }, "Materialized annotation");

  try {
    /**
     * Normalize format
     */
    const normalized = await normalizeAnnotation({
      annotationId,
      localPath,
      format: annotation.format,
      remotePath: annotation.annotationPath,
    });

    const workingPath = normalized.path;
    const workingFormat = normalized.format;

    logger.info({ workingPath, workingFormat }, "Normalized annotation");

    /**
     * Sort
     */
    const sortedPath = `${workingPath}.sorted`;
    await sortGFFwithGFF3sort(workingPath, sortedPath);

    logger.info({ sortedPath }, "Sorted annotation");

    /**
     * Compress
     */
    const gzLocal = `${sortedPath}.gz`;
    await compressGzip(sortedPath, gzLocal);

    logger.info({ gzLocal }, "Compressed annotation");

    /**
     * Tabix
     */
    const tbiLocal = `${gzLocal}.tbi`;
    await runTabix(gzLocal, workingFormat);

    logger.info({ tbiLocal }, "Indexed annotation");

    /**
     * Upload
     */

    if (!entityId) {
      throw new Error(`[WORKER - indexGenomeAnnotationOrchestrator]: Somehow entityId is undefined.`);
    }

    const uploaded = await uploadIndexAndGz({
      entityId,
      userId: annotation.ownerUserId,
      baseFilename,
      gzLocal,
      tbiLocal,
    });

    logger.info(uploaded, "Uploaded annotation index");

    /**
     * Mark complete
     */
    await setIndexCompleted(annotationId, uploaded.indexPath);

    logger.info(
      { annotationId, indexPath: uploaded.indexPath },
      "Annotation indexing completed",
    );

    return {
      gzPath: uploaded.gzPath,
      indexPath: uploaded.indexPath,
    };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.stack ?? err.message : String(err);

    logger.error(
      { annotationId, err: serializeError(err) },
      "Annotation indexing failed",
    );

    await setIndexFailed(annotationId, message);
    throw err;
  } finally {
    try {
      await fs.rm(tmpDir, { recursive: true, force: true });
    } catch (e) {
      logger.warn(
        { err: serializeError(e) },
        "Annotation index cleanup failed",
      );
    }
  }
}
