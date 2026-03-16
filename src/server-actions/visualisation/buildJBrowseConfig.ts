'use server'

import { db } from '@/lib/db'
import { jobs, jobRuns, artifacts, projects, genomeAnnotations, genomeAssemblies } from '@/db/schema'
import { eq, and, desc, like } from 'drizzle-orm'
import { auth } from '@/lib/authentication/auth'
import storageProvider from '@/lib/storage'
import { headers } from 'next/headers'
import fs from "fs/promises"
import path from "path"

export async function buildJBrowseConfig(jobId: string) {
  const session = await auth.api.getSession({
    headers: await headers(),
  })
  if (!session?.user) return null

  const [jobResult] = await db
    .select({
      jobId: jobs.id,
      projectOwnerId: projects.userId,
      genomeAssemblyId: jobs.genomeAssemblyId,
      genomeAssemblyName: genomeAssemblies.name,
      genomeAssemblyVersion: genomeAssemblies.version,
    })
    .from(jobs)
    .innerJoin(projects, eq(jobs.projectId, projects.id))
    .innerJoin(genomeAssemblies, eq(jobs.genomeAssemblyId, genomeAssemblies.id))
    .where(eq(jobs.id, jobId))
    .limit(1)

  if (!jobResult || jobResult.projectOwnerId !== session.user.id) return null

  const [jobRun] = await db
    .select()
    .from(jobRuns)
    .where(and(eq(jobRuns.jobId, jobResult.jobId), eq(jobRuns.status, 'COMPLETED')))
    .orderBy(desc(jobRuns.finishedAt))
    .limit(1)

  if (!jobRun) return null

  const [bam] = await db
    .select()
    .from(artifacts)
    .where(and(eq(artifacts.jobRunId, jobRun.id), eq(artifacts.type, 'BAM')))
    .limit(1)

  const [bai] = await db
    .select()
    .from(artifacts)
    .where(and(eq(artifacts.jobRunId, jobRun.id), eq(artifacts.type, 'BAI')))
    .limit(1)

  if (!bam || !bai) throw new Error('Missing BAM or BAI artifact')

  const [fastaArtifact] = await db
    .select()
    .from(artifacts)
    .where(and(eq(artifacts.jobRunId, jobRun.id), like(artifacts.path, '%/combinedReference.fasta')))
    .limit(1)

  const [faiArtifact] = await db
    .select()
    .from(artifacts)
    .where(and(eq(artifacts.jobRunId, jobRun.id), like(artifacts.path, '%/combinedReference.fasta.fai')))
    .limit(1)

  if (!fastaArtifact || !faiArtifact) {
    throw new Error('Missing combined reference FASTA or FAI artifact')
  }

  const [lociArtifact] = await db
    .select()
    .from(artifacts)
    .where(and(eq(artifacts.jobRunId, jobRun.id), like(artifacts.path, '%/insertionLoci.json')))
    .limit(1)

  if (!lociArtifact) throw new Error('Missing InsertionLoci.json artifact')

  const [annotation] = await db
    .select()
    .from(genomeAnnotations)
    .where(eq(genomeAnnotations.assemblyId, jobResult.genomeAssemblyId))
    .limit(1)

  const bamUrl = await storageProvider.getPublicUrl(bam.path)
  const baiUrl = await storageProvider.getPublicUrl(bai.path)
  const fastaUrl = await storageProvider.getPublicUrl(fastaArtifact.path)
  const faiUrl = await storageProvider.getPublicUrl(faiArtifact.path)

  let gffUrl: string | null = null
  let gffIndexUrl: string | null = null

  if (annotation) {
    const base = path.basename(annotation.annotationPath)
    const gzPath = annotation.annotationPath.replace(base, `${base}.gz`)
    const tbiPath = `${gzPath}.tbi`

    try {
      gffUrl = await storageProvider.getPublicUrl(gzPath)
      gffIndexUrl = await storageProvider.getPublicUrl(tbiPath)
    } catch {
      gffUrl = null
      gffIndexUrl = null
    }
  }

  const lociPath = await storageProvider.materializeToLocalPath(lociArtifact.path)
  const lociData = JSON.parse(await fs.readFile(lociPath, 'utf-8'))

  const padding = 5000

  let initialLocus: string

  if (Array.isArray(lociData) && lociData.length > 0) {
    const first = lociData[0]

    initialLocus = `${first.chr}:${Math.max(0, first.position - padding)}-${first.position + padding}`
  } else {
    initialLocus = 'chr1:1-10000'
  }

  const assemblyName = `Reference Genome - ${jobResult.genomeAssemblyName} ${jobResult.genomeAssemblyVersion}`

  const assemblies = [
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
  ]

  // ORDER: annotation first
  const tracks: any[] = []

  if (gffUrl && gffIndexUrl) {
    tracks.push({
      type: 'FeatureTrack',
      trackId: 'annotation',
      name: 'Genome annotation',
      assemblyNames: [assemblyName],

      adapter: {
        type: 'Gff3TabixAdapter',
        gffGzLocation: { uri: gffUrl },
        index: { location: { uri: gffIndexUrl } },
      },

      displays: [
        {
          type: 'LinearBasicDisplay',
          renderer: {
            type: 'CanvasFeatureRenderer',
            showLabels: true,
            labels: {
              nameColor: 'white',
            },
          },
        },
      ],
    })
  }

  tracks.push({
    type: 'AlignmentsTrack',
    trackId: 'alignment',
    name: 'Alignment',
    assemblyNames: [assemblyName],
    adapter: {
      type: 'BamAdapter',
      bamLocation: { uri: bamUrl },
      index: { location: { uri: baiUrl } },
    },
  })

  const cfg = {
    assemblies,
    tracks,
  }

  return { cfg, initialLocus, lociData }
}
