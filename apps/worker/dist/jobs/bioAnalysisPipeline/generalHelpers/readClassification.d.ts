import { AlignmentSegment } from "../postAlignAnalysis/types";
import { ExtractOpts } from "../types";
/**
:* Structural summary of how a read aligns.
 * This is alignment topology only — not biological classification.
 */
export type AlignmentTopology = {
    cleaned: AlignmentSegment[];
    segmentCount: number;
    hasReferenceSwitch: boolean;
    hasReadGap: boolean;
    hasLargeSoftClip: boolean;
};
/**
 * Sort segments by readStart and remove overlapping segments.
 * Assumes segments belong to the same read.
 */
export declare function cleanAndSortSegments(segments: AlignmentSegment[]): AlignmentSegment[];
/**
 * Analyze alignment topology for a read.
 *
 * Computes structural properties only.
 * Does NOT assign biological meaning.
 */
export declare function analyzeAlignmentTopology(segments: AlignmentSegment[], opts: Required<ExtractOpts>): AlignmentTopology | null;
