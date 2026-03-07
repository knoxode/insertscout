import type { StorageProvider } from "@/lib/storage/types";

export interface PlasmidStructure {
  cassetteStart: number;   // typically 0 after rotation
  cassetteEnd: number;     // cassetteLength
  backboneStart: number;   // cassetteEnd
  plasmidLength: number;   // full rotated plasmid length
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
  combinedIndexPath: string;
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

/* --- analysis contract --- */

export type AnalysisMode = "simple" | "advanced";

export type AnalysisCoordinatorInput =
  | {
    mode: "simple";
    inputBamPath: string;
    workspacePath: string;
    referenceFastaPath: string;
    threads: number;
    options?: Record<string, any>;
  }
  | {
    mode: "advanced";
    inputBamPath: string;
    workspacePath: string;
    referenceFastaPath: string;
    assemblyFastaPath: string; // REQUIRED
    threads: number;
    options?: Record<string, any>;
  };

export type StructuralMetrics = {
  splitReads: number;
  junctions: number;
  clusters: number;
  simpleInsertions: number;
};

/**
 * The top-level JobAnalysisResult is a discriminated union.
 * Consumers switch on `mode` ("simple" | "advanced").
 */
export type JobAnalysisResult = SimpleAnalysisResult | AdvancedAnalysisResult;

/* -------------------- Simple mode (backwards-compatible) -------------------- */
export type SimpleAnalysisResult = {
  /** Core region that triggered the simple detection (same as your existing mainRegion) */
  mainRegion: {
    chr: string;
    start: number;
    end: number;
    readCount: number;
    orientation: "LB" | "RB" | "unknown";
  };

  /** Peak calls from the simple detector (kept as any[] for now; prefer to tighten later) */
  peaks: any[];

  /** Simple numeric metrics summary */
  metrics?: Record<string, number>;

  /** Optional lightweight list of supportive read starts (for quick downstream QC) */
  readStarts?: ReadStart[];
};

/* -------------------- Advanced mode (graph-based) -------------------- */
export type AdvancedAnalysisResult = {
  mainRegion?: {
    chr: string;
    start: number;
    end: number;
    readCount: number;
    orientation: "LB" | "RB" | "unknown";
  };

  insertionEvents: InsertionEvent[];
  miniContigs: MiniContig[];
  graph?: AssemblyGraph;

  assemblyMetrics?: {
    n50?: number;
    medianContigLength?: number;
    totalAssembledBases?: number;
    numContigs?: number;
    graphNodeCount?: number;
    graphEdgeCount?: number;
    runtimeSeconds?: number;
    [k: string]: number | undefined;
  };

  /** Lightweight structural diagnostics */
  metrics?: Record<string, number>;
  structuralMetrics?: StructuralMetrics;
};
/* -------------------- Supporting subtypes -------------------- */

export type Junction = {
  id: string; // unique id for UI / linking
  genome: {
    chr: string;
    pos: number; // breakpoint coordinate (1-based)
    strand: "+" | "-";
  };
  tdna: {
    contig: string; // e.g., "TI_PLASMID" or prefixed contig name
    pos?: number;   // optional coordinate inside plasmid contig (if known)
    strand?: "+" | "-";
  };
  orientation: "genome->tdna" | "tdna->genome" | "ambiguous";
  support: {
    readCount: number;
    reads?: string[]; // optional: list of read names supporting (may be truncated)
    softClipConsensusLen?: number;
    softClipIdentityPct?: number;
  };
  /**
   * If a mini-contig covers this junction, reference its id
   * (links to the miniContigs array).
   */
  assembledContigId?: string | null;
  score?: number; // composite confidence score (optional)
};

export type MiniContig = {
  id: string;
  sequence: string;
  length: number;
  coverage?: number; // mean coverage across the contig if available
  assembledFromReads?: string[]; // optional read names used (may be truncated)
  // small summary of alignment to references (genome and plasmid)
  alignments?: Array<{
    refName: string;
    refStart: number;
    refEnd: number;
    strand: "+" | "-";
    cigar?: string;
    mapq?: number;
  }>;
};

export type AssemblyGraph = {
  nodes: GraphNode[];
  edges: GraphEdge[];
};

export type GraphNode = {
  id: string; // read id or contig id
  type: "read" | "miniContig" | "referenceSegment";
  refName?: string; // if mapped
  refStart?: number;
  refEnd?: number;
  clippedSide?: "left" | "right" | null;
  seqLen?: number;
  meta?: Record<string, any>;
};

export type GraphEdge = {
  id: string;
  from: string; // node id
  to: string;   // node id
  overlapLen: number;
  identityPct?: number;
  score?: number;
  evidenceReads?: number;
  meta?: Record<string, any>;
};

/* -------------------- Publish input stays the same (uses JobAnalysisResult) -------------------- */
export type PublishJobResultsInput = {
  storageProvider: StorageProvider;
  jobId: string;
  workspacePath: string;
  analysis: JobAnalysisResult;
};
