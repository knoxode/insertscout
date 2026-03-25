import type { AlignmentSegment, ClassifiedRead, CollapsedBreakpoint } from "./types";
export declare function identInsertLoc(readMap: Map<string, AlignmentSegment[]>, classifiedReads: ClassifiedRead[], maxMergeDistance?: number): CollapsedBreakpoint[];
