import { UploadType } from "@/src/lib/storage/types";

export function resolveNamespace(uploadType: UploadType): string {
  switch (uploadType) {
    case "sample":
      return "samples";

    case "reference_assembly":
      return "reference_assemblies";

    case "reference_annotation":
      return "reference_annotations";

    default:
      throw new Error("Invalid upload type");
  }
}
