import type { FileUploadValidationOptions, ValidatedUploadFile } from "./types";
export declare class FileUploadValidationError extends Error {
    constructor(message: string);
}
export declare const DEFAULT_OPTIONS: Required<FileUploadValidationOptions>;
export declare const SAMPLE_UPLOAD_OPTIONS: Required<FileUploadValidationOptions>;
export declare const GENOME_UPLOAD_OPTIONS: Required<FileUploadValidationOptions>;
export declare const ANNOTATION_UPLOAD_OPTIONS: Required<FileUploadValidationOptions>;
export declare function validateFileUploadBase(files: File[], opts: FileUploadValidationOptions): Promise<ValidatedUploadFile[]>;
export declare function validateSampleUploads(files: File[], options?: Partial<FileUploadValidationOptions>): Promise<ValidatedUploadFile[]>;
export declare function validateGenomeUpload(files: File[], options?: Partial<FileUploadValidationOptions>): Promise<ValidatedUploadFile[]>;
export declare function validateAnnotationUploads(files: File[], options?: Partial<FileUploadValidationOptions>): Promise<ValidatedUploadFile[]>;
