import { ExtractOpts } from "../types";



export interface AlignmentSegment {
  readId: string;

  readLength: number;
  readStart: number;   // 0-based
  readEnd: number;     // exclusive

  refName: string;
  refLength: number;
  refStart: number;    // 0-based
  refEnd: number;      // exclusive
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
  segments: AlignmentSegment[]; // all segments for this read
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

export type ReadClass =
  | "genome_only"
  | "cassette_only"
  | "backbone_only"
  | "ambiguous"
  | "genome_cassette_junction"
  | "genome_backbone_junction"
  | "cassette_backbone_internal"

export type DevOptions = {
  enabled?: boolean;

  // Optional overrides
  existingPafPath?: string;
  existingBamPath?: string;
  existingCombinedReferencePath?: string;

  dumpIntermediateJson?: boolean;
  verbose?: boolean;
};

export type InsertionDetectionMode =
  | "plasmid_assembly"
  | "border_sequence"

export interface RunInsertionPipelineParams {
  genomeFastaId: string | null;
  tdnaFastaId?: string | null;
  annotationId: string | null;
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

  // Plasmid structural metadata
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

// This is meant to be the final representation of an insertion that was detected - it incorporates
// the supporting reads
export type CollapsedBreakpoint = {
  chr: string;
  strand: "+" | "-";
  position: number; // representative (median) position of the cluster
  positions: number[]; // raw member positions (sorted)
  supportingReads: string[]; // readIds
  support: number; // supportingReads.length
};
