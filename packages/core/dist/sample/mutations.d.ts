export declare function updateSampleMetadata(sampleId: string, data: {
    originalFilename?: string;
}): Promise<void>;
export declare function finalizeSampleDeletion(sampleId: string): Promise<void>;
