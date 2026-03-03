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

export interface Junction {
  readId: string;

  leftSegment: AlignmentSegment;
  rightSegment: AlignmentSegment;

  genomeChr: string;
  genomeCoord: number;

  type: "genome->plasmid" | "plasmid->genome";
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
  junctions: Junction[]; // member junctions (trimmed to maxReadsPerCluster)
  support: number; // number of unique reads supporting cluster
  reads: string[]; // unique readIds (optional)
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
}

export type DevOptions = {
  enabled?: boolean;

  // Optional overrides
  existingPafPath?: string;
  existingBamPath?: string;
  existingCombinedReferencePath?: string;

  dumpIntermediateJson?: boolean;
  verbose?: boolean;
};
