'use server'

import { db } from '@/lib/db'
import { jobs, jobRuns, artifacts, projects, genomeAnnotations, genomeAssemblies, combinedFastaCache } from '@/db/schema'
import { eq, and, desc, like } from 'drizzle-orm'
import { auth } from '@/lib/authentication/auth'
import storageProvider from '@/lib/storage'
import { headers } from 'next/headers'
import fs from "fs/promises"
import path from "path"


// --------------------------------------------------
// 🔧 Reference resolver (NEW)
// --------------------------------------------------

async function resolveReferenceUrls({
  genomeAssemblyId,
  plasmidAssemblyId
}: {
  genomeAssemblyId: string
  plasmidAssemblyId: string | null
}) {
  // ----------------------------------------
  // Combined reference case
  // ----------------------------------------
  if (plasmidAssemblyId) {
    const [combinedRef] = await db
      .select()
      .from(combinedFastaCache)
      .where(and(
        eq(combinedFastaCache.genomeAssemblyId, genomeAssemblyId),
        eq(combinedFastaCache.plasmidAssemblyId, plasmidAssemblyId)
      ))
      .limit(1)

    if (!combinedRef || combinedRef.status !== "READY") {
      throw new Error("Combined reference not ready")
    }

    return {
      fastaUrl: await storageProvider.getPublicUrl(combinedRef.fastaPath),
      faiUrl: await storageProvider.getPublicUrl(combinedRef.fastaIndexPath)
    }
  }

  // ----------------------------------------
  // Genome-only case
  // ----------------------------------------

  const [assembly] = await db
    .select()
    .from(genomeAssemblies)
    .where(eq(genomeAssemblies.id, genomeAssemblyId))
    .limit(1)

  if (!assembly) {
    throw new Error("Genome assembly not found")
  }

  if (!assembly.indexPath) {
    throw new Error("Genome assembly index missing")
  }

  return {
    fastaUrl: await storageProvider.getPublicUrl(assembly.fastaPath),
    faiUrl: await storageProvider.getPublicUrl(assembly.indexPath)
  }
}

// --------------------------------------------------
// Main function
// --------------------------------------------------

export async function buildJBrowseConfig(jobId: string) {
  const session = await auth.api.getSession({
    headers: await headers(),
  })
  if (!session?.user) return null

  // --------------------------------------------------
  // Job + ownership
  // --------------------------------------------------

  const [jobResult] = await db
    .select({
      jobId: jobs.id,
      projectOwnerId: projects.userId,
      genomeAssemblyId: jobs.genomeAssemblyId,
      genomeAssemblyName: genomeAssemblies.name,
      genomeAssemblyVersion: genomeAssemblies.version,
      plasmidAssemblyId: jobs.tdnaAssemblyId,
    })
    .from(jobs)
    .innerJoin(projects, eq(jobs.projectId, projects.id))
    .innerJoin(genomeAssemblies, eq(jobs.genomeAssemblyId, genomeAssemblies.id))
    .where(eq(jobs.id, jobId))
    .limit(1)

  if (!jobResult || jobResult.projectOwnerId !== session.user.id) return null

  // --------------------------------------------------
  // Latest completed run
  // --------------------------------------------------

  const [jobRun] = await db
    .select()
    .from(jobRuns)
    .where(and(eq(jobRuns.jobId, jobResult.jobId), eq(jobRuns.status, 'COMPLETED')))
    .orderBy(desc(jobRuns.finishedAt))
    .limit(1)

  if (!jobRun) return null

  // --------------------------------------------------
  // BAM / BAI
  // --------------------------------------------------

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

  // --------------------------------------------------
  // Reference (NEW abstraction)
  // --------------------------------------------------

  const { fastaUrl, faiUrl } = await resolveReferenceUrls({
    genomeAssemblyId: jobResult.genomeAssemblyId,
    plasmidAssemblyId: jobResult.plasmidAssemblyId
  })

  const bamUrl = await storageProvider.getPublicUrl(bam.path)
  const baiUrl = await storageProvider.getPublicUrl(bai.path)
  // --------------------------------------------------
  // Loci
  // --------------------------------------------------

  const [lociArtifact] = await db
    .select()
    .from(artifacts)
    .where(and(eq(artifacts.jobRunId, jobRun.id), like(artifacts.path, '%/insertionLoci.json')))
    .limit(1)

  if (!lociArtifact) throw new Error('Missing InsertionLoci.json artifact')

  const lociPath = await storageProvider.materializeToLocalPath(lociArtifact.path)
  const lociData = JSON.parse(await fs.readFile(lociPath, 'utf-8'))

  // --------------------------------------------------
  // Annotation
  // --------------------------------------------------

  const [annotation] = await db
    .select()
    .from(genomeAnnotations)
    .where(eq(genomeAnnotations.assemblyId, jobResult.genomeAssemblyId))
    .limit(1)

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

  // --------------------------------------------------
  // Initial locus
  // --------------------------------------------------

  const padding = 5000

  let initialLocus: string

  if (Array.isArray(lociData) && lociData.length > 0) {
    const first = lociData[0]
    initialLocus = `${first.chr}:${Math.max(0, first.position - padding)}-${first.position + padding}`
  } else {
    initialLocus = 'chr1:1-10000'
  }

  // --------------------------------------------------
  // JBrowse config
  // --------------------------------------------------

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

            // gene body color
            color1: '#facc15',

            // 🔑 THIS is the key fix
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

  return {
    cfg: { assemblies, tracks },
    initialLocus,
    lociData
  }
}
