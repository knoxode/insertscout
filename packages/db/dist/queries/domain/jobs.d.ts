export declare function findJobsWithSamples(projectId: string): Promise<{
    sampleUpload: {
        id: string;
        userId: string;
        projectId: string;
        originalFilename: string;
        storedPath: string;
        fileSizeBytes: number;
        checksum: string;
        status: "FAILED" | "READY" | "UPLOADING" | "DELETING" | "DELETED";
        createdAt: Date;
        retentionExpiresAt: Date;
        deletionRequestedAt: Date | null;
        deletedAt: Date | null;
    };
    id: string;
    sampleUploadId: string;
    projectId: string;
    status: "RUNNING" | "FAILED" | "COMPLETED" | "RETRYING" | "PENDING";
    tdnaAssemblyId: string | null;
    genomeAssemblyId: string;
    annotationId: string | null;
    parametersJson: unknown;
    priority: number;
    createdAt: Date;
    startedAt: Date | null;
    deletedAt: Date | null;
    finishedAt: Date | null;
}[]>;
