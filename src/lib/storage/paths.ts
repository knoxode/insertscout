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

    case "job_artifact":
      return "artifacts";

    case "combined_reference":
      return "combined_references";
    default:
      throw new Error("Invalid upload type");
  }
}
