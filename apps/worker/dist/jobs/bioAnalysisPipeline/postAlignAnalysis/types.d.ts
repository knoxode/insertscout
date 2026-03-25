import type { GenomeAssembly } from "@insertscout/db/types";
import { ExtractOpts } from "../types";
import type { InsertionLocus } from "@insertscout/core/analysis/insertion";
export interface AlignmentSegment {
    readId: string;
    readLength: number;
    readStart: number;
    readEnd: number;
    refName: string;
    refLength: number;
    refStart: number;
    refEnd: number;
    leftClip: number;
    rightClip: number;
    strand: "+" | "-";
    mapQ: number;
    cigar?: string;
    alnLen?: number;
    sequence: string;
}
export interface SplitRead {
    readId: string;
    segments: AlignmentSegment[];
}
/**
 * Biological read classification categories.
 */
/**
 * Classification result for a single read.
 */
export type ClassifiedRead = {
    readId: string;
    class: ReadClass;
    alignments: AlignmentSegment[];
    isStructurallyComplex: boolean;
};
export type ReadClass = "genome_only" | "cassette_only" | "backbone_only" | "ambiguous" | "genome_cassette_junction" | "genome_backbone_junction" | "cassette_backbone_internal";
export type DevOptions = {
    enabled?: boolean;
    existingPafPath?: string;
    existingBamPath?: string;
    existingCombinedReferencePath?: string;
    dumpIntermediateJson?: boolean;
    verbose?: boolean;
};
export type InsertionDetectionMode = "plasmid_assembly" | "border_sequence";
export interface RunInsertionPipelineParams {
    genomeAssemblyDB: GenomeAssembly;
    tdnaAssemblyDB?: GenomeAssembly;
    genomeFastaPath: string;
    plasmidAssemblyPath?: string | null;
    readsFastqPath: string;
    workspacePath: string;
    threads: number;
    mode: InsertionDetectionMode;
    extractOpts?: ExtractOpts;
}
export interface RunInsertionPipelineResult {
    combinedReferencePath: string;
    bamPath: string;
    classifiedReads: ClassifiedRead[];
    plasmidRotationOffset: number;
    cassetteLength: number;
    originalPlasmidLength: number;
    backboneStart: number;
    insertionLoci: CollapsedBreakpoint[];
}
export interface Breakpoint {
    readId: string;
    chr: string;
    position: number;
    strand: "+" | "-";
}
export type CollapsedBreakpoint = InsertionLocus;
