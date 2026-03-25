import type { Breakpoint, CollapsedBreakpoint } from "./types";
/**
 * Collapse raw breakpoints into loci by chr+strand, merging positions that are within
 * maxMergeDistance (inclusive). Representative position is the median of member positions.
 */
export declare function collapseBreakpoints(raw: Breakpoint[], maxMergeDistance?: number): CollapsedBreakpoint[];
