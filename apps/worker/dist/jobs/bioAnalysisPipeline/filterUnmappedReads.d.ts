export default function filterUnmappedReads({ inputBam, outputPath, threads }: {
    inputBam: string;
    outputPath: string;
    threads: number;
}): Promise<{
    bamPath: string;
}>;
