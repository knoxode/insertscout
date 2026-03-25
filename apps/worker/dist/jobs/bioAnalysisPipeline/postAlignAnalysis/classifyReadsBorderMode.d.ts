import type { AlignmentSegment } from "./types";
import type { ExtractOpts } from "../types";
import type { ClassifiedRead } from "./types";
export declare function classifyReadsBorderMode(readMap: Map<string, AlignmentSegment[]>, opts: Required<ExtractOpts>): ClassifiedRead[];
