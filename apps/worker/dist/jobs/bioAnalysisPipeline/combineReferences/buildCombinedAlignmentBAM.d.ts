export interface RunAlignmentBAMParams {
    fastqPath: string;
    referencePath: string;
    outputPath: string;
    threads: number;
}
export interface RunAlignmentBAMResult {
    bamPath: string;
}
export declare function runAlignmentBAM({ fastqPath, referencePath, outputPath, threads }: RunAlignmentBAMParams): Promise<RunAlignmentBAMResult>;
