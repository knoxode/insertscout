import { resolveFastaUrls } from "./getFasta";
import { getJBrowseDBData } from "@insertscout/db/queries/domain";
import { storageProvider } from "@insertscout/storage";
import type { InsertionLocus } from "../analysis/insertion";
import fs from "fs/promises"

export type JBrowseConfigData = {
  assemblyName: string
  bamUrl: string
  baiUrl: string
  fastaUrl: string
  faiUrl: string
  gffUrl: string
  gffIndexUrl: string
  initialLocus: string
  lociData: InsertionLocus[]

};

export default async function getJBrowseData(userId: string, projectId: string): Promise<JBrowseConfigData> {
  const dbResult = await getJBrowseDBData(userId, projectId);

  if (!dbResult) throw new Error(`getJBrowseData: DB layer has failed - see getJBrowseDBData`);

  const { fastaUrl, faiUrl } = await resolveFastaUrls({
    genomeAssemblyId: dbResult.genomeAssemblyId,
    plasmidAssemblyId: dbResult.plasmidAssemblyId
  })

  if (!fastaUrl || !faiUrl) throw new Error(`getJBrowseData: Storage layer has failed - see resolveReferenceUrls`);

  const assemblyName = `Reference Genome - ${dbResult.genomeAssemblyName} ${dbResult.genomeAssemblyVersion}`
  const bamUrl = await storageProvider.getPublicUrl(dbResult.bamPath);
  const baiUrl = await storageProvider.getPublicUrl(dbResult.baiPath);

  const gffUrl = await storageProvider.getPublicUrl(dbResult.annoGzRelPath);
  const gffIndexUrl = await storageProvider.getPublicUrl(dbResult.annoTbiRelPath);

  const lociPath = storageProvider.getLocalPath(dbResult.lociPath);

  const lociData = JSON.parse(await fs.readFile(lociPath, "utf-8"));

  const padding = 5000;
  let initialLocus: string;

  if (Array.isArray(lociData) && lociData.length > 0) {
    const first = lociData[0]
    initialLocus = `${first.chr}:${Math.max(0, first.position - padding)}-${first.position + padding}`
  } else {
    initialLocus = 'chr1:1-10000'
  };

  return {
    assemblyName,
    bamUrl,
    baiUrl,
    fastaUrl,
    faiUrl,
    gffUrl,
    gffIndexUrl,
    initialLocus,
    lociData
  };
}
