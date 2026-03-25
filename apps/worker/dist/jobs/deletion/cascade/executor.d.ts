import { CascadeResult } from "@insertscout/core/jobs/types";
import type { CascadeNode } from "./graph";
export declare function cascadeDelete(node: CascadeNode, id: string): Promise<CascadeResult>;
