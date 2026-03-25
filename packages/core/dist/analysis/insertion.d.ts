export type InsertionLocus = {
    chr: string;
    strand: "+" | "-";
    position: number;
    positions: number[];
    supportingReads: string[];
    support: number;
};
