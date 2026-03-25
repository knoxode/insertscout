import { basename } from "path";
import { walkDir } from "../workerHelpers/walkdir";
import { Readable } from "stream";
import { stat } from "fs/promises";
import { classifyArtifact } from "./utils/classifyArtifact";
export async function publishJobResults({ storageProvider, jobId, jobRunId, workspacePath, results, projectId, }) {
    const jobArtifacts = await walkDir(workspacePath);
    const published = [];
    // 1: Upload primary artifacts
    for (const artifact of jobArtifacts) {
        const name = basename(artifact);
        if (name.startsWith("combinedReference.fasta"))
            continue;
        const stats = await stat(artifact);
        console.info("[publishJobResults] uploading artifact", {
            jobId,
            jobRunId,
            projectId,
            path: artifact,
            size: stats.size,
        });
        const storeResult = await storageProvider.storeFile({
            uploadType: "job_artifact",
            entityId: jobId,
            jobRunId,
            projectId,
            originalFilename: basename(artifact),
            source: { kind: "path", path: artifact, sizeBytes: stats.size }
        });
        published.push({
            type: classifyArtifact(basename(artifact)),
            path: storeResult.storedPath,
            sizeBytes: stats.size,
        });
    }
    ;
    // 3: Upload insertion Loci JSON
    const insertionJson = JSON.stringify(results.insertionLoci, null, 2);
    const insertionBuffer = Buffer.from(insertionJson);
    console.info("[publishJobResults] uploading insertionLoci.json", { jobId, jobRunId, size: insertionBuffer.length });
    const insertionStoreResult = await storageProvider.storeFile({
        uploadType: "job_artifact",
        entityId: jobId,
        jobRunId,
        projectId,
        originalFilename: "insertionLoci.json",
        source: { kind: "stream", stream: Readable.from(insertionBuffer), sizeBytes: insertionBuffer.length },
    });
    published.push({
        type: classifyArtifact("insertionLoci.json"),
        path: insertionStoreResult.storedPath,
        sizeBytes: insertionBuffer.length
    });
    // 4: Upload manifest LAST
    const bamFilename = basename(results.bamPath);
    const baiFilename = `${bamFilename}.bai`;
    const manifest = {
        jobId,
        createdAt: new Date().toISOString(),
        files: {
            bam: bamFilename,
            index: baiFilename,
            insertionLoci: "insertionLoci.json",
        },
    };
    const manifestJson = JSON.stringify(manifest, null, 2);
    const manifestBuffer = Buffer.from(manifestJson);
    console.info("[publishJobResults] uploading manifest.json", { jobId, jobRunId, size: manifestBuffer.length });
    const manifestStoreResult = await storageProvider.storeFile({
        uploadType: "job_artifact",
        entityId: jobId,
        jobRunId,
        projectId,
        originalFilename: "manifest.json",
        source: {
            kind: "stream",
            stream: Readable.from(manifestBuffer),
            sizeBytes: manifestBuffer.length,
        },
    });
    published.push({
        type: classifyArtifact("manifest.json"),
        path: manifestStoreResult.storedPath,
        sizeBytes: manifestBuffer.length
    });
    return published;
}
