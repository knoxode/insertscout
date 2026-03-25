export declare function buildSamtoolsViewArgs(): string[];
export declare function buildSamtoolsReadStartArgs(bamPath: string): string[];
export declare function buildSamtoolsSortArgs({ outputPath, threads, }: {
    outputPath: string;
    threads: number;
}): string[];
export declare function buildSamtoolsIndexArgs(bamPath: string): string[];
export declare function buildSamtoolsFaidxArgs(fastaPath: string, indexPath?: string): string[];
export declare function buildsamtoolsDropUnmappedArgs(bamPath: string): string[];
