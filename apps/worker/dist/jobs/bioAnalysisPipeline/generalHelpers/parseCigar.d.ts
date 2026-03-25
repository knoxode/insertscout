export declare function parseCigar(cigar: string): {
    readStart: number;
    readEnd: number;
    readLength: number;
    leftClip: number;
    rightClip: number;
};
