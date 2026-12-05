import type { GenomeAssembly } from "@insertscout/db/types";
import type { ExtractOpts } from "../types";
import type { InsertionLocus } from "@insertscout/core/analysis/insertion";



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
  /**
   * Required for plasmid_assembly mode; unused in border_sequence mode.
   */
  genomeAssemblyDB?: GenomeAssembly,
  tdnaAssemblyDB?: GenomeAssembly,
  genomeFastaPath: string;
  plasmidAssemblyPath?: string | null;
  readsFastqPath: string;
  workspacePath: string;
  threads: number;
  mode: InsertionDetectionMode;
  extractOpts?: ExtractOpts;
}

export interface ReadDiagnostics {
  /** Reads that had at least one alignment (after MAPQ filtering). */
  readsWithAlignments: number;
  /** Counts keyed by ReadClass. */
  classified: Record<string, number>;
  plasmidMappedReads: number;
  genomeMappedReads: number;
  /** Reads that spanned both references before the salvage pass. */
  primaryChimericReads: number;
  /** Reads with alignments to both the plasmid and the genome after salvage. */
  chimericReads: number;
  /** Reads promoted from a soft-clipped flank by the rescue pass. */
  rescuedReads: number;
}

export interface RunInsertionPipelineResult {
  combinedReferencePath: string;
  bamPath: string;
  classifiedReads: ClassifiedRead[];
  diagnostics: ReadDiagnostics;

  // Plasmid structural metadata
  plasmidRotationOffset: number;
  cassetteLength: number;
  originalPlasmidLength: number;
  backboneStart: number;
  insertionLoci: CollapsedBreakpoint[];
}

export type InsertionLocusKind = "cassette" | "backbone";

export interface Breakpoint {
  readId: string;
  chr: string;
  position: number;
  strand: "+" | "-";
  kind: InsertionLocusKind;
  rescued: boolean;
}

// This is meant to be the final representation of an insertion that was detected - it incorporates
// the supporting reads
export type CollapsedBreakpoint = InsertionLocus;
