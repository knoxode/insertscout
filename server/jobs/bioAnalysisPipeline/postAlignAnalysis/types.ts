export interface AlignmentSegment {
  readId: string;

  readLength: number;
  readStart: number;   // 0-based
  readEnd: number;     // exclusive

  refName: string;
  refLength: number;
  refStart: number;    // 0-based
  refEnd: number;      // exclusive

  strand: "+" | "-";
  mapQ: number;

  cigar?: string;
  alnLen?: number;
}


export interface SplitRead {
  readId: string;
  segments: AlignmentSegment[]; // all segments for this read
}

export type JunctionType = "genome->plasmid" | "plasmid->genome";

export interface Junction {
  readId: string;
  leftSegment: AlignmentSegment;
  rightSegment: AlignmentSegment;
  // genome side chromosome and coordinate (0-based). coordinate = genome.refEnd if genome on left else genome.refStart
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
  junctions: Junction[]; // member junctions (trimmed to maxReadsPerCluster)
  support: number; // number of unique reads supporting cluster
  reads: string[]; // unique readIds (optional)
}

export interface BoundaryEdge {
  chr: string;
  leftClusterId: string;   // cluster id for genome->plasmid (left) edge
  rightClusterId: string;  // cluster id for plasmid->genome (right) edge
  leftCoord: number;
  rightCoord: number;
  genomicSpan: number;
  score: number;
  spanningReads: string[]; // reads that support both clusters (i.e. span insertion)
}

export interface InsertionEvent {
  id: string;
  chr: string;
  leftClusterId: string;   // cluster id for genome->plasmid (left) edge
  rightClusterId: string;  // cluster id for plasmid->genome (right) edge
  leftCoord: number;
  rightCoord: number;
  leftSupport: number;
  rightSupport: number;
  spanningReads: string[]; // reads that support both clusters (i.e. span insertion)
  inferredInsertSize?: number; // rightCoord - leftCoord (genomic span)
  structure?: StructuralClassification;
}

export type StructuralClassification = | SimpleInsertionClassification | ComplexInsertionClassification;

export type SimpleInsertionClassification =
  | {
    kind: "simple";
    orientation: "forward" | "reverse";
    copyStructure: "single";
    completeness: "full" | "truncated-left" | "truncated-right" | "truncated-both";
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
  | {
    kind: "complex";
    topology: "nested";
  }
  | {
    kind: "complex";
    topology: "inverted-concatemer";
  }
  | {
    kind: "complex";
    topology: "ambiguous";
    reason: string;
  }
  | {
    kind: "complex";
    topology: "genomic-rearrangement";
  };

export type SimpleCallOptions = {
  // If provided, used to decide whether an insertion covers the full plasmid.
  expectedPlasmidLength?: number;

  // Fraction of expectedPlasmidLength required to call "full"
  minFullFraction?: number;

  // If plasmid coordinate gaps between supporting mappings exceed this (bp)
  // we consider the plasmid mappings "discontiguous" (rearranged).
  plasmidGapThreshold?: number;

  // Minimum number of distinct plasmid coords to compute span reliably
  minPlasmidCoords?: number;
};

export type DevOptions = {
  enabled?: boolean;

  // Optional overrides
  existingPafPath?: string;
  existingBamPath?: string;
  existingCombinedReferencePath?: string;

  dumpIntermediateJson?: boolean;
  verbose?: boolean;
};
