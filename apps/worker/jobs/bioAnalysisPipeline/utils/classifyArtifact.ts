import type { ArtifactType } from "@insertscout/core/analysis/artifacts";

export function classifyArtifact(filename: string): ArtifactType {
  if (filename.endsWith(".bam")) return "BAM";
  if (filename.endsWith(".bam.bai")) return "BAI";
  if (filename === "insertionLoci.json") return "INSERTION_JSON";
  if (filename === "manifest.json") return "MANIFEST";
  if (filename.endsWith(".log")) return "LOG";
  return "OTHER";
}


