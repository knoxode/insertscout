export type JunctionType = "genome->plasmid" | "plasmid->genome";

export interface Junction {
  readId: string;
  leftSegment: AlignmentSegment;
  rightSegment: AlignmentSegment;
  genomeChr: string;
  genomeCoord: number;
  type: JunctionType;
}

export interface JunctionCluster {
  id: string;
  chr: string;
  type: JunctionType;
  start: number;
  end: number;
  consensus: number;
  junctions: Junction[];
  support: number;
  reads: string[];
}

export interface AlignmentSegment {
  readId: string;
  readLength: number;
  readStart: number;
  readEnd: number;

  refName: string;
  refLength: number;
  refStart: number;
  refEnd: number;

  strand: "+" | "-";
  mapQ: number;

  cigar?: string;
  alnLen?: number;
}

export interface SplitRead {
  readId: string;
  segments: AlignmentSegment[];
}

export type StructuralClassification =
  | SimpleInsertionClassification
  | ComplexInsertionClassification;

export type SimpleInsertionClassification =
  | {
    kind: "simple";
    orientation: "forward" | "reverse";
    copyStructure: "single";
    completeness: "full" | "partial" | "missing-borders";
    description?: string;
  }
  | {
    kind: "simple";
    orientation: "forward" | "reverse";
    copyStructure: "tandem-direct" | "tandem-inverted";
    completeness: "full" | "partial";
  }
  | {
    kind: "simple";
    orientation: "forward" | "reverse";
    copyStructure: "rearranged";
    description: string;
  };

export type ComplexInsertionClassification =
  | {
    kind: "complex";
    topology: "tandem-multicopy";
    copyCount: number;
    orientationPattern: "uniform" | "mixed";
  }
  | { kind: "complex"; topology: "nested" }
  | { kind: "complex"; topology: "inverted-concatemer" }
  | { kind: "complex"; topology: "ambiguous"; reason: string }
  | { kind: "complex"; topology: "genomic-rearrangement" };

export interface InsertionEvent {
  id: string;
  chr: string;
  leftClusterId: string;
  rightClusterId: string;
  leftCoord: number;
  rightCoord: number;
  leftSupport: number;
  rightSupport: number;
  spanningReads: string[];
  inferredInsertSize?: number;
  insertedSequence?: string;
  insertedLength?: number;
  structure?: StructuralClassification;
  structureDetails?: {
    cassetteCoveredIntervals: {
      start: number;
      end: number;
      length: number;
    }[];
    deletions: {
      start: number;
      end: number;
      length: number;
    }[];
    coveredLength: number;
    cassetteLength: number;
    copyEstimate: number;
    tandemType: string;
    contiguous: boolean;
    touchesLB: boolean;
    touchesRB: boolean;
    containsBackbone: boolean;
    spanningReads: number;
  };
}

export interface BoundaryEdge {
  chr: string;
  leftClusterId: string;
  rightClusterId: string;
  leftCoord: number;
  rightCoord: number;
  genomicSpan: number;
  score: number;
  spanningReads: string[];
}

export type DevOptions = {
  enabled?: boolean;
  existingPafPath?: string;
  existingBamPath?: string;
  existingCombinedReferencePath?: string;
  existingCassetteLength?: number;
  dumpIntermediateJson?: boolean;
  verbose?: boolean;
  minSupport?: number;
  rotatedPlasmidSequence?: string;
  backboneStart?: number;
};
