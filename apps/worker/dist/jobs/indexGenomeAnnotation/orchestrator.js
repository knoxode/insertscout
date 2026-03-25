import fs from "fs/promises";
import path from "path";
import { loadAnnotation, setIndexProcessing, setIndexCompleted, setIndexFailed, } from "@insertscout/db/operations/genomeAnnotations";
import { materialize } from "./materialize";
import { normalizeAnnotation } from "./normalizeAnnotation";
import { sortGFFwithGFF3sort } from "./sortUsingGenomeTools";
import { compressGzip } from "./compress";
import { runTabix } from "./tabix";
import { uploadIndexAndGz } from "./upload";
/**
 * High-level orchestrator. Composes small steps.
 */
export async function indexGenomeAnnotationOrchestrator(opts) {
    const { annotationId } = opts;
    console.info("[index orchestrator] start", { annotationId });
    const annotation = await loadAnnotation(annotationId);
    if (!annotation) {
        throw new Error(`annotation ${annotationId} not found`);
    }
    if (!annotation.ownerUserId) {
        throw new Error(`annotation ${annotationId} missing ownerUserId`);
    }
    console.info("[index orchestrator] loaded annotation", {
        annotationId,
        annotationPath: annotation.annotationPath,
        ownerUserId: annotation.ownerUserId,
    });
    /**
     * Extract storage entityId from the existing annotation path
     */
    const entityId = annotation.annotationPath.split("/")[2];
    /**
     * Preserve original filename
     */
    const baseFilename = path.basename(annotation.annotationPath);
    console.info("[index orchestrator] derived identifiers", {
        entityId,
        baseFilename,
    });
    /**
     * Short-circuit if already indexed
     */
    if (annotation.indexStatus === "COMPLETED" && annotation.indexPath) {
        console.info("[index orchestrator] already indexed", {
            annotationId,
            indexPath: annotation.indexPath,
        });
        return {
            gzPath: annotation.annotationPath,
            indexPath: annotation.indexPath,
        };
    }
    await setIndexProcessing(annotationId);
    /**
     * Download annotation
     */
    const { tmpDir, localPath } = await materialize(annotation.annotationPath, annotationId);
    console.info("[index orchestrator] materialized", {
        tmpDir,
        localPath,
    });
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
        console.info("[index orchestrator] normalized", {
            workingPath,
            workingFormat,
        });
        /**
         * Sort
         */
        const sortedPath = `${workingPath}.sorted`;
        await sortGFFwithGFF3sort(workingPath, sortedPath);
        console.info("[index orchestrator] sorted", { sortedPath });
        /**
         * Compress
         */
        const gzLocal = `${sortedPath}.gz`;
        await compressGzip(sortedPath, gzLocal);
        console.info("[index orchestrator] compressed", { gzLocal });
        /**
         * Tabix
         */
        const tbiLocal = `${gzLocal}.tbi`;
        await runTabix(gzLocal, workingFormat);
        console.info("[index orchestrator] indexed", { tbiLocal });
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
        console.info("[index orchestrator] upload complete", uploaded);
        /**
         * Mark complete
         */
        await setIndexCompleted(annotationId, uploaded.indexPath);
        console.info("[index orchestrator] completed", {
            annotationId,
            indexPath: uploaded.indexPath,
        });
        return {
            gzPath: uploaded.gzPath,
            indexPath: uploaded.indexPath,
        };
    }
    catch (err) {
        const message = err instanceof Error ? err.stack ?? err.message : String(err);
        console.error("[index orchestrator] failed", {
            annotationId,
            message,
        });
        await setIndexFailed(annotationId, message);
        throw err;
    }
    finally {
        try {
            await fs.rm(tmpDir, { recursive: true, force: true });
        }
        catch (e) {
            console.warn("[index orchestrator] cleanup failed", e);
        }
    }
}
