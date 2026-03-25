export type SampleFastqMeta = {
    name: string;
};
export declare function uploadSample(userId: string, projectId: string, files: File[]): Promise<{
    id: string;
    status: string;
}[]>;
