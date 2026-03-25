import { referenceUploads } from "./../../schema";
export type GenomeFastaFinalizeArgs = {
    type: "GENOME_FASTA";
    uploadId: string;
    metadata: {
        name: string;
        version?: string;
        species?: string;
    };
};
export type GenomeAnnotationFinalizeArgs = {
    type: "GENOME_ANNOTATION";
    uploadId: string;
    metadata: {
        name: string;
        version?: string;
        assemblyId: string;
    };
};
export type TdnaFastaFinalizeArgs = {
    type: "TDNA_FASTA";
    uploadId: string;
    metadata: {
        name: string;
        version?: string;
    };
};
export type FinalizeReferenceArgs = GenomeFastaFinalizeArgs | GenomeAnnotationFinalizeArgs | TdnaFastaFinalizeArgs;
export type ReferenceUploadType = typeof referenceUploads.$inferInsert["type"];
