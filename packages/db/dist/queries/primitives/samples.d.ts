export default function getSamplesForProject(projectId: string, userId: string): Promise<{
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
}[]>;
