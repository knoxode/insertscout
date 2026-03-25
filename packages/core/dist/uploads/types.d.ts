import { UploadType } from "@insertscout/storage";
export type ValidatedUploadFile = {
    originalName: string;
    extension: string;
    size: number;
    checksum: string;
    file: File;
};
export type FileUploadValidationOptions = {
    maxFiles?: number;
    maxFileSizeBytes?: number;
    allowedExtensions?: string[];
};
export type BaseUploadConfig = {
    files: File[];
    projectId?: string;
    userId: string;
    validate: (files: File[]) => Promise<ValidatedUploadFile[]>;
    storageNamespace: UploadType;
    insertRow: (args: {
        originalName: string;
        size: number;
        checksum: string;
    }) => Promise<{
        id: string;
    }>;
    updateAfterStore: (args: {
        id: string;
        storedPath: string;
    }) => Promise<void>;
    finalize?: (args: {
        id: string;
    }) => Promise<void>;
    revalidate?: string;
};
export type GenomeFastaMeta = {
    name: string;
    version?: string;
    species?: string;
};
export type TdnaFastaMeta = {
    name: string;
    version?: string;
};
export type GenomeAnnotationMeta = {
    name: string;
    version?: string;
    assemblyId: string;
};
