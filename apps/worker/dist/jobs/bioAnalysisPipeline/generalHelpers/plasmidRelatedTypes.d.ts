export interface BorderHit {
    position: number;
    strand: "+" | "-";
    mismatches: number;
    sequence: string;
    type: string;
    variant: string;
}
export interface BorderMotif {
    type: "RB" | "LB";
    name: string;
    sequence: string;
}
export interface RotatedPlasmidModel {
    originalLength: number;
    rotationOffset: number;
    rotatedSequence: string;
    LB: BorderHit;
    RB: BorderHit;
    cassette: {
        start: 0;
        end: number;
        length: number;
        sequence: string;
    };
    backbone: {
        start: number;
        end: number;
        length: number;
    };
}
