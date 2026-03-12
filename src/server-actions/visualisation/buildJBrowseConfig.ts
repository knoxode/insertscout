'use server'

import { db } from '@/lib/db'
import { jobs, jobRuns, artifacts, projects } from '@/db/schema'
import { eq, and, desc, like } from 'drizzle-orm'
import { auth } from '@/lib/authentication/auth'
import storageProvider from '@/lib/storage'
import { headers } from 'next/headers'
import fs from "fs/promises"

export async function buildJBrowseConfig(jobId: string) {
  const session = await auth.api.getSession({
    headers: await headers(),
  })
  if (!session?.user) return null

  const [jobResult] = await db
    .select({
      jobId: jobs.id,
      projectOwnerId: projects.userId,
    })
    .from(jobs)
    .innerJoin(projects, eq(jobs.projectId, projects.id))
    .where(eq(jobs.id, jobId))
    .limit(1)

  if (!jobResult) return null
  if (jobResult.projectOwnerId !== session.user.id) return null

  const [jobRun] = await db
    .select()
    .from(jobRuns)
    .where(
      and(
        eq(jobRuns.jobId, jobResult.jobId),
        eq(jobRuns.status, 'COMPLETED')
      )
    )
    .orderBy(desc(jobRuns.finishedAt))
    .limit(1)

  if (!jobRun) return null

  const [bam] = await db
    .select()
    .from(artifacts)
    .where(
      and(
        eq(artifacts.jobRunId, jobRun.id),
        eq(artifacts.type, 'BAM')
      )
    )
    .limit(1)

  const [bai] = await db
    .select()
    .from(artifacts)
    .where(
      and(
        eq(artifacts.jobRunId, jobRun.id),
        eq(artifacts.type, 'BAI')
      )
    )
    .limit(1)

  if (!bam || !bai) {
    throw new Error('Missing BAM or BAI artifact')
  }

  const [fastaArtifact] = await db
    .select()
    .from(artifacts)
    .where(
      and(
        eq(artifacts.jobRunId, jobRun.id),
        like(artifacts.path, '%/combinedReference.fasta')
      )
    )
    .limit(1)

  const [faiArtifact] = await db
    .select()
    .from(artifacts)
    .where(
      and(
        eq(artifacts.jobRunId, jobRun.id),
        like(artifacts.path, '%/combinedReference.fasta.fai')
      )
    )
    .limit(1)


  const [lociArtifact] = await db
    .select()
    .from(artifacts)
    .where(
      and(
        eq(artifacts.jobRunId, jobRun.id),
        like(artifacts.path, '%/insertionLoci.json')
      )
    )
    .limit(1)

  if (!fastaArtifact || !faiArtifact) {
    throw new Error('Missing combined reference FASTA or FAI artifact')
  }

  if (!lociArtifact) {
    throw new Error('Missing InsertionLoci.json artifact')
  }

  const bamUrl = await storageProvider.getPublicUrl(bam.path)
  const baiUrl = await storageProvider.getPublicUrl(bai.path)
  const fastaUrl = await storageProvider.getPublicUrl(fastaArtifact.path)
  const faiUrl = await storageProvider.getPublicUrl(faiArtifact.path)

  const assemblyName = `job-${jobRun.id}`

  const lociPath = await storageProvider.materializeToLocalPath(lociArtifact.path)

  const fileContents = await fs.readFile(lociPath, 'utf-8')

  const lociData = JSON.parse(fileContents)

  if (!Array.isArray(lociData) || lociData.length === 0) {
    throw new Error('insertionLoci.json contains no loci')
  }

  const firstLocusEntry = lociData[0]

  const padding = 500

  const start = Math.max(0, firstLocusEntry.position - padding)
  const end = firstLocusEntry.position + padding

  const initialLocus = `${firstLocusEntry.chr}:${start}-${end}`

  console.log(initialLocus)

  const cfg = {
    assemblies: [
      {
        name: assemblyName,
        sequence: {
          type: 'ReferenceSequenceTrack',
          trackId: `${assemblyName}-reference`,
          adapter: {
            type: 'IndexedFastaAdapter',
            fastaLocation: { uri: fastaUrl },
            faiLocation: { uri: faiUrl },
          },
        },
      },
    ],

    tracks: [
      {
        type: 'AlignmentsTrack',
        trackId: 'alignment',
        name: 'Alignment',
        assemblyNames: [assemblyName],
        adapter: {
          type: 'BamAdapter',
          bamLocation: { uri: bamUrl },
          index: { location: { uri: baiUrl } },
        },
        maxRegionSizeForCoverageRendering: 1,
      },
    ],

    defaultSession: {
      name: 'Insertion session',
      view: {
        id: 'linearGenomeView',
        type: 'LinearGenomeView',
        initialLocation: initialLocus,
        tracks: [
          {
            id: 'alignment-display',
            type: 'AlignmentsTrack',
            configuration: 'alignment',
            displays: [
              {
                type: 'LinearAlignmentsDisplay',
                displayId: 'alignment-display',
                showCoveragePlot: false,
                showPileup: true,
                showSoftClipping: true,
              },
            ],
          },
        ],
      },
    },
  }

  return {
    cfg,
    initialLocus
  }
}
