import { resolveFastaUrls } from "./getFasta";
import { getJBrowseDBData } from "@insertscout/db/queries/domain";
import { storageProvider } from "@insertscout/storage";
import {
  resolveInsertionConfidence,
  type InsertionLocus,
} from "../analysis/insertion";
import { parseInsertionLoci } from "../analysis/runArtifacts";
import fs from "fs/promises"

export type JBrowseConfigData = {
  assemblyName: string
  bamUrl: string
  baiUrl: string
  fastaUrl: string
  faiUrl: string
  gffUrl: string | null
  gffIndexUrl: string | null
  initialLocus: string
  lociData: InsertionLocus[]

};

export type GetJBrowseDataOptions = {
  /**
   * Build admin-proxy URLs instead of owner-scoped storage URLs. The admin
   * storage route still verifies that each path belongs to this owner.
   */
  admin?: boolean;
};

export default async function getJBrowseData(
  userId: string,
  jobId: string,
  options: GetJBrowseDataOptions = {},
): Promise<JBrowseConfigData> {
  const dbResult = await getJBrowseDBData(userId, jobId);

  if (!dbResult) throw new Error(`getJBrowseData: DB layer has failed - see getJBrowseDBData`);

  const publicBase = process.env.PUBLIC_API_BASE || "http://localhost:3000";
  const toUrl = async (key: string) => {
    if (!options.admin) return storageProvider.getPublicUrl(key);

    const encoded = key.split("/").map(encodeURIComponent).join("/");
    return `${publicBase}/api/admin/storage/${encoded}?owner=${encodeURIComponent(userId)}`;
  };

  const { fastaUrl, faiUrl, faiPath } = await resolveFastaUrls({
    genomeAssemblyId: dbResult.genomeAssemblyId,
    plasmidAssemblyId: dbResult.plasmidAssemblyId,
    urlFor: toUrl,
  })

  if (!fastaUrl || !faiUrl) throw new Error(`getJBrowseData: Storage layer has failed - see resolveReferenceUrls`);

  const assemblyName = `Reference Genome - ${dbResult.genomeAssemblyName} ${dbResult.genomeAssemblyVersion}`
  const bamUrl = await toUrl(dbResult.bamPath);
  const baiUrl = await toUrl(dbResult.baiPath);

  const gffUrl = dbResult.annoGzRelPath
    ? await toUrl(dbResult.annoGzRelPath)
    : null;
  const gffIndexUrl = dbResult.annoTbiRelPath
    ? await toUrl(dbResult.annoTbiRelPath)
    : null;

  const lociPath = storageProvider.getLocalPath(dbResult.lociPath);

  const lociData = parseInsertionLoci(
    JSON.parse(await fs.readFile(lociPath, "utf-8")),
  );

  const padding = 5000;
  let initialLocus: string;

  // Prefer a supported cassette junction over backbone/low-confidence calls
  // when choosing where to open the viewer.
  const preferred =
    lociData.find(
      (l) =>
        (l.kind ?? "cassette") === "cassette" &&
        resolveInsertionConfidence(l) === "high",
    ) ??
    lociData.find((l) => (l.kind ?? "cassette") === "cassette") ??
    lociData[0];

  if (preferred) {
    initialLocus = `${preferred.chr}:${Math.max(0, preferred.position - padding)}-${preferred.position + padding}`;
  } else {
    const firstContig = await readFirstContigName(faiPath);
    initialLocus = `${firstContig}:1-10000`;
  }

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

async function readFirstContigName(faiPath: string): Promise<string> {
  try {
    const text = await fs.readFile(storageProvider.getLocalPath(faiPath), "utf8");
    const firstLine = text.split(/\r?\n/).find((line) => line.trim().length > 0);
    const contig = firstLine?.split("\t")[0]?.trim();
    if (contig) return contig;
  } catch {
    // The FAI should exist; fall through to a best-effort default.
  }

  return "1";
}
