export declare class ProjectTransitionError extends Error {
    constructor(message: string);
}
export declare function startAnalysis(projectId: string): Promise<string[]>;
export declare function requestProjectDeletion(projectId: string): Promise<void>;
