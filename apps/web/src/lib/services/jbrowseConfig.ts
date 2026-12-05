import type { JBrowseConfigData } from "@insertscout/core/visualise/getJBrowseData";

export function buildJBrowseConfigFromData(configData: JBrowseConfigData) {
  const assemblies = [
    {
      name: configData.assemblyName,
      sequence: {
        type: "ReferenceSequenceTrack",
        trackId: `${configData.assemblyName}-reference`,
        adapter: {
          type: "IndexedFastaAdapter",
          fastaLocation: { uri: configData.fastaUrl },
          faiLocation: { uri: configData.faiUrl },
        },
      },
    },
  ];

  const tracks: any[] = [];

  if (configData.gffUrl && configData.gffIndexUrl) {
    tracks.push({
      type: "FeatureTrack",
      trackId: "annotation",
      name: "Genome annotation",
      assemblyNames: [configData.assemblyName],

      adapter: {
        type: "Gff3TabixAdapter",
        gffGzLocation: { uri: configData.gffUrl },
        index: { location: { uri: configData.gffIndexUrl } },
      },

      displays: [
        {
          type: "LinearBasicDisplay",

          renderer: {
            type: "CanvasFeatureRenderer",

            // gene body color
            color1: "#facc15",

            labels: {
              nameColor: "white",
            },
          },
        },
      ],
    });
  }

  tracks.push({
    type: "AlignmentsTrack",
    trackId: "alignment",
    name: "Alignment",
    assemblyNames: [configData.assemblyName],
    adapter: {
      type: "BamAdapter",
      bamLocation: { uri: configData.bamUrl },
      index: { location: { uri: configData.baiUrl } },
    },
  });

  return {
    cfg: { assemblies, tracks },
    initialLocus: configData.initialLocus,
    lociData: configData.lociData,
  };
}
