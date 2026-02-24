'use server'

import { db } from '@/lib/db'
import {
  jobs,
  artifacts,
  genomeAssemblies,
  genomeAnnotations,
} from '@/db/schema'
import { eq, and, desc } from 'drizzle-orm'

export async function buildJBrowseConfig(sampleId: string) {
  console.log('--- buildJBrowseConfig START ---')
  console.log('sampleId:', sampleId)

  try {
    // 1️⃣ Latest completed job
    const [job] = await db
      .select()
      .from(jobs)
      .where(
        and(
          eq(jobs.sampleUploadId, sampleId),
          eq(jobs.status, 'COMPLETED')
        )
      )
      .orderBy(desc(jobs.finishedAt))
      .limit(1)

    console.log('job query result:', job)

    // 🔹 DEV FALLBACK
    if (!job) {
      console.log('❌ No completed job found for sample')

      if (process.env.NODE_ENV === 'development') {
        console.log('⚠️ Dev fallback config used')

        return {
          assemblies: [
            {
              name: 'TAIR10',
              sequence: {
                type: 'ReferenceSequenceTrack',
                trackId: 'tair10_ref',
                adapter: {
                  type: 'IndexedFastaAdapter',
                  fastaLocation: {
                    uri: '/genomes/arabidopsis/TAIR10-1.fasta',
                  },
                  faiLocation: {
                    uri: '/genomes/arabidopsis/TAIR10-1.fasta.fai',
                  },
                },
              },
            },
          ],

          tracks: [
            // 🔹 Explicit reference track
            {
              type: 'ReferenceSequenceTrack',
              trackId: 'tair10_ref',
              name: 'Reference sequence',
              assemblyNames: ['TAIR10'],
            },

            // 🔹 GFF annotation
            {
              type: 'FeatureTrack',
              trackId: 'tair10_annotation',
              name: 'TAIR10 Annotation',
              assemblyNames: ['TAIR10'],
              adapter: {
                type: 'Gff3Adapter',
                gffLocation: {
                  uri: '/genomes/arabidopsis/Araport11.gff',
                },
              },
            },
          ],

          defaultSession: {
            name: 'Dev Session',
            views: [
              {
                id: 'linearGenomeView',
                type: 'LinearGenomeView',
                assembly: 'TAIR10',
                location: 'Chr1:1..100000',
                tracks: [
                  {
                    type: 'ReferenceSequenceTrack',
                    configuration: 'tair10_ref',
                  },
                  {
                    type: 'FeatureTrack',
                    configuration: 'tair10_annotation',
                  },
                ],
              },
            ],
          },
        }
      }

      return null
    }

    // 2️⃣ Genome assembly
    const [assembly] = await db
      .select()
      .from(genomeAssemblies)
      .where(eq(genomeAssemblies.id, job.genomeAssemblyId))
      .limit(1)

    console.log('assembly query result:', assembly)

    if (!assembly) {
      console.log('❌ No genome assembly found for job')
    }

    // 3️⃣ Annotation (optional)
    let annotation = null

    if (job.annotationId) {
      const results = await db
        .select()
        .from(genomeAnnotations)
        .where(eq(genomeAnnotations.id, job.annotationId))
        .limit(1)

      annotation = results[0] ?? null
      console.log('annotation query result:', annotation)
    } else {
      console.log('ℹ️ No annotationId on job')
    }

    // 4️⃣ BAM artifact
    const [bam] = await db
      .select()
      .from(artifacts)
      .where(
        and(
          eq(artifacts.jobRunId, job.id),
          eq(artifacts.type, 'GENOME_BAM')
        )
      )
      .limit(1)

    console.log('bam artifact query result:', bam)

    if (!bam) {
      console.log('❌ No BAM artifact found for job')
    }

    if (!assembly || !bam) {
      console.log('❌ Missing required assembly or BAM — returning null')
      return null
    }

    const config = {
      assemblies: [
        {
          name: assembly.name,
          sequence: {
            type: 'IndexedFastaAdapter',
            trackId: `${assembly.id}_ref`,
            adapter: {
              type: 'IndexedFastaAdapter',
              fastaLocation: { uri: assembly.fastaPath },
              faiLocation: { uri: assembly.indexPath },
            },
          },
        },
      ],
      tracks: [
        {
          type: 'AlignmentsTrack',
          trackId: 'alignment',
          name: 'Alignment',
          assemblyNames: [assembly.name],
          adapter: {
            type: 'BamAdapter',
            bamLocation: { uri: bam.path },
          },
        },
      ],
      defaultSession: {
        name: 'Analysis View',
        views: [
          {
            type: 'LinearGenomeView',
          },
        ],
      },
    }

    console.log('✅ Config successfully built')
    console.log('--- buildJBrowseConfig END ---')

    return config

  } catch (error) {
    console.error('🔥 buildJBrowseConfig crashed:', error)
    return null
  }
}
