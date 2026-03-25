import type { CascadeNode } from "./graph";
type CascadeChild = {
    type: CascadeNode;
    id: string;
};
type Handler = {
    getChildren: (id: string) => Promise<CascadeChild[]>;
    delete: (id: string) => Promise<void>;
};
export declare const cascadeHandlers: Record<CascadeNode, Handler>;
export {};
