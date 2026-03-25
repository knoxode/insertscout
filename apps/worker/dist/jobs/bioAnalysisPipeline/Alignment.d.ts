export declare function runAlignment({ fastqPath, referencePath, outputPath, threads, }: {
    fastqPath: string;
    referencePath: string;
    outputPath: string;
    threads: number;
}): Promise<{
    bamPath: string;
}>;
