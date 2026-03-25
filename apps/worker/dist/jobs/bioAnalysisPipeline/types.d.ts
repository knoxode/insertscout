import type { StorageProvider } from "@insertscout/storage";
import { CollapsedBreakpoint, RunInsertionPipelineResult } from "./postAlignAnalysis/types";
export interface PlasmidStructure {
    cassetteStart: number;
    cassetteEnd: number;
    backboneStart: number;
    plasmidLength: number;
}
export type ExtractOpts = {
    minMapQ?: number;
    minAlignLength?: number;
    minReadGap?: number;
    softClipThreshold?: number;
};
export interface BuildCombinedReferenceParams {
    genomeFastaPath: string;
    assemblyFastaPath: string;
    workspacePath: string;
}
export interface IndexCombinedReferenceParams {
    combinedReferencePath: string;
    combinedIndexPath: string;
}
export interface BuildCombinedReferenceResult {
    combinedReferencePath: string;
    combinedReferenceName: string;
    combinedIndexPath: string;
    fastaSizeBytes: number;
    indexSizeBytes: number;
    plasmidRotationOffset: number;
    cassetteLength: number;
    originalPlasmidLength: number;
    rotatedPlasmidSequence: string;
    backboneStart: number;
}
export type ReadStart = {
    chr: string;
    position: number;
    strand: "+" | "-";
};
export type AnalysisMode = "simple" | "advanced";
export type AnalysisCoordinatorInput = {
    mode: "simple";
    inputBamPath: string;
    workspacePath: string;
    referenceFastaPath: string;
    threads: number;
    options?: Record<string, any>;
} | {
    mode: "advanced";
    inputBamPath: string;
    workspacePath: string;
    referenceFastaPath: string;
    assemblyFastaPath: string;
    threads: number;
    options?: Record<string, any>;
};
export type StructuralMetrics = {
    splitReads: number;
    junctions: number;
    clusters: number;
    simpleInsertions: number;
};
export type JobAnalysisResult = SimpleAnalysisResult | AdvancedAnalysisResult;
export type SimpleAnalysisResult = {
    mode: "simple";
    combinedReferencePath: string;
    bamPath: string;
    insertionLoci: CollapsedBreakpoint[];
    metrics?: Record<string, number>;
};
export type AdvancedAnalysisResult = {
    mode: "advanced";
    combinedReferencePath: string;
    bamPath: string;
    insertionLoci: CollapsedBreakpoint[];
    plasmidStructure: {
        cassetteLength: number;
        backboneStart: number;
        plasmidLength: number;
        plasmidRotationOffset: number;
    };
    structuralMetrics?: StructuralMetrics;
    assemblyMetrics?: Record<string, number>;
};
export type Junction = {
    id: string;
    genome: {
        chr: string;
        pos: number;
        strand: "+" | "-";
    };
    tdna: {
        contig: string;
        pos?: number;
        strand?: "+" | "-";
    };
    orientation: "genome->tdna" | "tdna->genome" | "ambiguous";
    support: {
        readCount: number;
        reads?: string[];
        softClipConsensusLen?: number;
        softClipIdentityPct?: number;
    };
    /**
     * If a mini-contig covers this junction, reference its id
     * (links to the miniContigs array).
     */
    assembledContigId?: string | null;
    score?: number;
};
export type MiniContig = {
    id: string;
    sequence: string;
    length: number;
    coverage?: number;
    assembledFromReads?: string[];
    alignments?: Array<{
        refName: string;
        refStart: number;
        refEnd: number;
        strand: "+" | "-";
        cigar?: string;
        mapq?: number;
    }>;
};
export type PublishJobResultsInput = {
    storageProvider: StorageProvider;
    jobId: string;
    jobRunId: string;
    workspacePath: string;
    results: RunInsertionPipelineResult;
    projectId: string;
};
