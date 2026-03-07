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


export interface RunInsertionPipelineParams {
  genomeFastaPath: string;
  plasmidAssemblyPath: string;
  readsFastqPath: string;
  workspacePath: string;
  threads: number;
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
}
