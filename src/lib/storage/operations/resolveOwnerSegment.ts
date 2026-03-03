import { sanitizeSegment } from "../utils";
import type { StoreFileInput } from "@/lib/storage/types";

export function resolveOwnerSegment(input: StoreFileInput): string {
  switch (input.uploadType) {
    case "sample":
      if (!input.projectId)
        throw new Error("Sample uploads require projectId");
      return sanitizeSegment(input.projectId);

    case "genome":
    case "annotation":
    case "tdna":
      if (!input.userId)
        throw new Error("Reference uploads require userId");
      return sanitizeSegment(input.userId);

    default:
      throw new Error(`Unhandled uploadType: ${input.uploadType}`);
  }
}
