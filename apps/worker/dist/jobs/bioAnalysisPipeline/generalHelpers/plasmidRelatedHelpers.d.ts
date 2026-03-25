import { AlignmentSegment } from "../postAlignAnalysis/types";
import { BorderHit, BorderMotif } from "../generalHelpers/plasmidRelatedTypes";
import type { PlasmidStructure } from "../types";
export declare const BORDER_LIBRARY: BorderMotif[];
export declare function hamming(a: string, b: string): number;
export declare function circularDiff(a: number, b: number, L: number): number;
export declare function extractArc(seq: string, start: number, length: number): string;
export declare function findBorderHits(seq: string, maxMismatches: number): BorderHit[];
export declare function containsBorderSeed(seq: string, k?: number): boolean;
/**
 * Merge/normalize intervals [start,end)
 */
export declare function mergeIntervals(intervals: [number, number][]): [number, number][];
/**
 * Clip intervals to cassette range [0, cassetteLength)
 */
export declare function clipToCassette(intervals: [number, number][], cassetteLength: number): [number, number][];
/**
 * Build coverage intervals on cassette from plasmid segments.
 * Segments may extend into backbone (we clip).
 */
export declare function coverageOnCassette(segs: {
    start: number;
    end: number;
}[], cassetteLength: number): [number, number][];
/**
 * Turn merged intervals into deletion gaps relative to full cassette
 */
export declare function gapsFromCoverage(merged: [number, number][], cassetteLength: number): {
    start: number;
    end: number;
    length: number;
}[];
/**
 * Extract inserted sequence (concatenate fragments in read-order)
 * spits back the concatenation (with reverse complement applied for '-' strand fragments)
 */
export declare function extractInsertedSequence(segs: {
    start: number;
    end: number;
    strand?: "+" | "-";
}[], plasmidSeq: string): string;
export declare function classifyPlasmidSegment(seg: AlignmentSegment, structure: PlasmidStructure): "cassette" | "backbone" | null;
