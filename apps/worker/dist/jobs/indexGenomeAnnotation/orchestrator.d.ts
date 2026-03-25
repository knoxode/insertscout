import type { IndexGenomeAnnotationInput, IndexResult } from "@insertscout/core/jobs/types";
/**
 * High-level orchestrator. Composes small steps.
 */
export declare function indexGenomeAnnotationOrchestrator(opts: IndexGenomeAnnotationInput): Promise<IndexResult>;
