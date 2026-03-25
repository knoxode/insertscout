import type { InsertionLocus } from "../analysis/insertion";
export type JBrowseConfigData = {
    assemblyName: string;
    bamUrl: string;
    baiUrl: string;
    fastaUrl: string;
    faiUrl: string;
    gffUrl: string;
    gffIndexUrl: string;
    initialLocus: string;
    lociData: InsertionLocus[];
};
export default function getJBrowseData(userId: string, projectId: string): Promise<JBrowseConfigData>;
