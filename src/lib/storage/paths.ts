import { UploadType } from "@/lib/storage/types";

export function resolveNamespace(uploadType: UploadType): string {
  switch (uploadType) {
    case "sample":
      return "samples";

    case "genome":
      return "reference_assemblies";

    case "annotation":
      return "reference_annotations";

    case "tdna":
      return "tdna_constructs";

    case "alignment_bam":
      return "alignments";

    default:
      throw new Error("Invalid upload type");
  }
}
