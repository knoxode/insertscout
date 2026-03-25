import { combinedFastaCache } from "../../schema";
export type ClaimResult = {
    kind: "claimed";
} | {
    kind: "ready";
    row: typeof combinedFastaCache.$inferSelect;
} | {
    kind: "building";
    row: typeof combinedFastaCache.$inferSelect;
};
export declare function claimCombinedReference({ id, genomeAssemblyId, plasmidAssemblyId, }: {
    id: string;
    genomeAssemblyId: string;
    plasmidAssemblyId: string;
}): Promise<ClaimResult>;
