import type { AlignmentSegment } from "./types";
import type { ExtractOpts, PlasmidStructure } from "../types";
import type { ClassifiedRead } from "./types";
export declare function classifyReads(readMap: Map<string, AlignmentSegment[]>, opts: Required<ExtractOpts>, plasmidStructure: PlasmidStructure): ClassifiedRead[];
