export type JBrowseData = {
    genomeAssemblyId: string;
    genomeAssemblyName: string;
    genomeAssemblyVersion: string;
    plasmidAssemblyId: string | null;
    bamPath: string;
    baiPath: string;
    annoGzRelPath: string;
    annoTbiRelPath: string;
    lociPath: string;
};
export declare function getJBrowseDBData(userId: string, jobId: string): Promise<JBrowseData>;
