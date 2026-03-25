import type { RunInsertionPipelineParams, RunInsertionPipelineResult } from "./types";
export declare function runInsertionPipeline({ genomeAssemblyDB, tdnaAssemblyDB, genomeFastaPath, plasmidAssemblyPath, readsFastqPath, workspacePath, threads, mode, extractOpts }: RunInsertionPipelineParams): Promise<RunInsertionPipelineResult>;
