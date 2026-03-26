'use server'
import getJBrowseData from '@insertscout/core/visualise/getJBrowseData'
import { headers } from 'next/headers'
// --------------------------------------------------
// Main function
// --------------------------------------------------

export async function buildJBrowseConfig(jobId: string) {
  const [{ getAuth }] = await Promise.all([
    import("@/lib/authentication/auth"),
  ]);

  const auth = getAuth();

  const session = await auth.api.getSession({
    headers: await headers(),
  })
  if (!session?.user) return null


  const configData = await getJBrowseData(session.user.id, jobId);


  // --------------------------------------------------
  // JBrowse config
  // --------------------------------------------------


  const assemblies = [
    {
      name: configData.assemblyName,
      sequence: {
        type: 'ReferenceSequenceTrack',
        trackId: `${configData.assemblyName}-reference`,
        adapter: {
          type: 'IndexedFastaAdapter',
          fastaLocation: { uri: configData.fastaUrl },
          faiLocation: { uri: configData.faiUrl },
        },
      },
    },
  ]

  const tracks: any[] = []

  tracks.push({
    type: 'FeatureTrack',
    trackId: 'annotation',
    name: 'Genome annotation',
    assemblyNames: [configData.assemblyName],

    adapter: {
      type: 'Gff3TabixAdapter',
      gffGzLocation: { uri: configData.gffUrl },
      index: { location: { uri: configData.gffIndexUrl } },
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

  tracks.push({
    type: 'AlignmentsTrack',
    trackId: 'alignment',
    name: 'Alignment',
    assemblyNames: [configData.assemblyName],
    adapter: {
      type: 'BamAdapter',
      bamLocation: { uri: configData.bamUrl },
      index: { location: { uri: configData.baiUrl } },
    },
  })

  return {
    cfg: { assemblies, tracks },
    initialLocus: configData.initialLocus,
    lociData: configData.lociData
  }
}
