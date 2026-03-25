import type { GenomeFastaMeta, GenomeAnnotationMeta, TdnaFastaMeta } from "./types";
import type { ReferenceUploadType } from "@insertscout/db/operations/uploads";
export declare function uploadReference(userId: string, type: ReferenceUploadType, files: File[], metadata: GenomeFastaMeta | GenomeAnnotationMeta | TdnaFastaMeta): Promise<void>;
