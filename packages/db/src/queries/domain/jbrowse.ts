import { db } from "../../db"
import { and, eq, sql, like } from "drizzle-orm"
import { alias } from "drizzle-orm/pg-core"
import path from "path"

import {
  jobs,
  projects,
  genomeAssemblies,
  genomeAnnotations,
  jobRuns,
  artifacts,
} from "../../schema"

const bam = alias(artifacts, "bam");
const bai = alias(artifacts, "bai");
const loci = alias(artifacts, "loci");

export type JBrowseData = {
  genomeAssemblyId: string
  genomeAssemblyName: string
  genomeAssemblyVersion: string
  plasmidAssemblyId: string | null
  bamPath: string
  baiPath: string
  annoGzRelPath: string | null
  annoTbiRelPath: string | null
  lociPath: string
}

export async function getJBrowseDBData(userId: string, jobId: string): Promise<JBrowseData> {
  const latestRuns = db.$with("latest_runs").as(
    db
      .select({
        id: jobRuns.id,
        jobId: jobRuns.jobId,
        finishedAt: jobRuns.finishedAt,
        rn: sql<number>`row_number() over (
          partition by ${jobRuns.jobId}
          order by ${jobRuns.finishedAt} desc
        )`.as("rn"),
      })
      .from(jobRuns)
      .where(eq(jobRuns.status, "COMPLETED")),
  );

  const [row] = await db
    .with(latestRuns)
    .select({
      genomeAssemblyId: jobs.genomeAssemblyId,
      genomeAssemblyName: genomeAssemblies.name,
      genomeAssemblyVersion: genomeAssemblies.version,
      plasmidAssemblyId: jobs.tdnaAssemblyId,
      annoBasePath: genomeAnnotations.annotationPath,
      bamPath: bam.path,
      baiPath: bai.path,
      lociPath: loci.path,
    })
    .from(projects)
    .innerJoin(jobs, eq(jobs.projectId, projects.id))
    .innerJoin(genomeAssemblies, eq(genomeAssemblies.id, jobs.genomeAssemblyId))
    .leftJoin(genomeAnnotations, eq(genomeAnnotations.assemblyId, jobs.genomeAssemblyId))
    .innerJoin(
      latestRuns,
      and(eq(latestRuns.jobId, jobs.id), eq(latestRuns.rn, 1))
    )
    .leftJoin(bam, and(eq(bam.jobRunId, latestRuns.id), eq(bam.type, "BAM")))
    .leftJoin(bai, and(eq(bai.jobRunId, latestRuns.id), eq(bai.type, "BAI")))
    .leftJoin(loci, and(eq(loci.jobRunId, latestRuns.id), like(loci.path, "%/insertionLoci.json")))
    .where(and(eq(projects.userId, userId), eq(jobs.id, jobId)))
    .limit(1)

  if (!row) throw new Error(`getJBrowseDBData failed. No DB row returned.`)
  if (!row.bamPath || !row.baiPath) throw new Error("getJBrowseDBData failed. Missing BAM or BAI artifact")
  if (!row.lociPath) throw new Error("getJBrowseDBData failed. Missing insertion.lson")

  const gzPath = row.annoBasePath
    ? row.annoBasePath.replace(
        path.basename(row.annoBasePath),
        `${path.basename(row.annoBasePath)}.gz`,
      )
    : null
  const tbiPath = gzPath ? `${gzPath}.tbi` : null

  return {
    genomeAssemblyId: row.genomeAssemblyId,
    genomeAssemblyName: row.genomeAssemblyName,
    genomeAssemblyVersion: row.genomeAssemblyVersion,
    plasmidAssemblyId: row.plasmidAssemblyId,
    bamPath: row.bamPath,
    baiPath: row.baiPath,
    annoGzRelPath: gzPath,
    annoTbiRelPath: tbiPath,
    lociPath: row.lociPath,
  }
}
