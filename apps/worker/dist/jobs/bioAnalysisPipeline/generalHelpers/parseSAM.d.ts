import type { AlignmentSegment } from "../postAlignAnalysis/types";
import type { ExtractOpts } from "../types";
/**
 * Stream BAM via samtools view and group segments by read ID.
 */
export declare function streamSamSegments(bamPath: string, opts: Required<ExtractOpts>): Promise<Map<string, AlignmentSegment[]>>;
