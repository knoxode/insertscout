import type { GenomeAssembly } from "../../types";
export type JobExecutionContext = {
    genomeAssembly: GenomeAssembly;
    tdnaAssembly: GenomeAssembly | null;
    fastqPath: string;
    hasTdna: boolean;
    projectId: string;
    userId: string;
    parameters: Record<string, unknown>;
};
export declare function loadJobExecutionContext(jobId: string): Promise<JobExecutionContext>;
