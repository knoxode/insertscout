import type { StorageProvider } from "@/lib/storage/types";
import { InsertionEvent } from "./postAlignAnalysis/types";

export interface BuildCombinedReferenceParams {
  genomeFastaPath: string;
  assemblyFastaPath: string;
  workspacePath: string;
}

export interface BuildCombinedReferenceResult {
  combinedReferencePath: string;
  combinedIndexPath: string;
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

  /** Optional: the same main region if one exists (helps GUI anchor) */
  mainRegion?: {
    chr: string;
    start: number;
    end: number;
    readCount: number;
    orientation: "LB" | "RB" | "unknown";
  };

  insertionEvents: InsertionEvent[];

  /**
   * Assembled "mini-contigs" created by local assembly around breakpoints.
   * These could be the consensus sequences spanning genome<->T-DNA junctions.
   */
  miniContigs: MiniContig[];

  /**
   * Optional detailed graph used for structural inference.
   * Keep it optional because it can get large; UI/tools can request it for deeper inspection.
   */
  graph?: AssemblyGraph;

  /**
   * Aggregated assembly metrics and QC (N50, average coverage, number of nodes/edges, time spent, etc.)
   */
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

  /** General-purpose numeric metrics that both modes might use */
  metrics?: Record<string, number>;

  /** Optional warnings or notes produced by the advanced pipeline (e.g., low coverage) */
  warnings?: string[];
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
